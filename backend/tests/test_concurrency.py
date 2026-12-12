from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import get_db
from app.main import app
from app.models import Booking, Event, User


def run_parallel_requests(session_factory, requests):
    """Run requests concurrently, each with a client and a fresh DB session."""
    previous_override = app.dependency_overrides.get(get_db)
    had_override = get_db in app.dependency_overrides
    barrier = Barrier(len(requests))

    def override_get_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    def send(request):
        method, url, headers, *body = request
        with TestClient(app) as client:
            barrier.wait(timeout=20)
            response = client.request(
                method,
                url,
                headers=headers,
                json=body[0] if body else None,
            )
            return response.status_code

    try:
        with ThreadPoolExecutor(max_workers=len(requests)) as executor:
            return list(executor.map(send, requests))
    finally:
        if had_override:
            app.dependency_overrides[get_db] = previous_override
        else:
            app.dependency_overrides.pop(get_db, None)


def setup_session_factory():
    engine = create_engine(settings.test_database_url, pool_size=10)
    return engine, sessionmaker(bind=engine, autoflush=False)


def create_user_and_event(session_factory, *, seats):
    setup_db = session_factory()
    try:
        user = User(
            name="Concurrency User",
            email="concurrency@example.com",
            password_hash="not-used",
            role="USER",
        )
        event = Event(
            code="CONCURRENT-EVENT",
            name="Concurrency Event",
            venue="Concurrency Hall",
            category="concert",
            starts_at=datetime.now(timezone.utc) + timedelta(days=7),
            price_paise=50000,
            seats_available=seats,
        )
        setup_db.add_all([user, event])
        setup_db.commit()
        return user.id, event.id
    finally:
        setup_db.close()


def create_auth_header(user_id):
    import jwt

    from app.config import settings as app_settings

    token = jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        app_settings.jwt_secret,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


def test_concurrent_bookings_never_reserve_more_seats_than_available(db_session):
    engine, session_factory = setup_session_factory()
    try:
        user_id, event_id = create_user_and_event(session_factory, seats=5)
        headers = create_auth_header(user_id)
        requests = [
            ("POST", f"/api/events/{event_id}/book", headers, {"tickets": 1})
            for _ in range(10)
        ]

        statuses = run_parallel_requests(session_factory, requests)

        assert statuses.count(201) == 5
        assert statuses.count(400) == 5
        inspect_db = session_factory()
        try:
            event = inspect_db.get(Event, event_id)
            assert event.seats_available == 0
            assert (
                inspect_db.scalar(
                    select(func.count()).select_from(Booking)
                )
                == 5
            )
        finally:
            inspect_db.close()
    finally:
        engine.dispose()


def test_concurrent_cancellation_returns_seats_only_once(db_session):
    engine, session_factory = setup_session_factory()
    try:
        user_id, event_id = create_user_and_event(session_factory, seats=0)
        setup_db = session_factory()
        try:
            booking = Booking(
                user_id=user_id,
                event_id=event_id,
                tickets=2,
                total_price_paise=100000,
                status="CONFIRMED",
            )
            setup_db.add(booking)
            setup_db.commit()
            booking_id = booking.id
        finally:
            setup_db.close()

        headers = create_auth_header(user_id)
        requests = [
            ("POST", f"/api/bookings/{booking_id}/cancel", headers, None)
            for _ in range(5)
        ]

        statuses = run_parallel_requests(session_factory, requests)

        assert statuses.count(200) == 1
        assert statuses.count(409) == 4
        inspect_db = session_factory()
        try:
            event = inspect_db.get(Event, event_id)
            booking = inspect_db.get(Booking, booking_id)
            assert event.seats_available == 2
            assert booking.status == "CANCELLED"
        finally:
            inspect_db.close()
    finally:
        engine.dispose()
