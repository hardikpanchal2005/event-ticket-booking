from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from sqlalchemy.sql.dml import Update

from app.models import Booking


def add_booking(db_session, user, event, tickets=2):
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price_paise=event.price_paise * tickets,
        status="CONFIRMED",
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)
    return booking


def test_cancel_returns_tickets_and_marks_booking_cancelled(
    client, db_session, make_user, auth_headers, make_event
):
    user = make_user()
    event = make_event(seats_available=3)
    booking = add_booking(db_session, user, event)

    response = client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers=auth_headers(user),
    )

    assert response.status_code == 200
    assert response.json()["status"] == "CANCELLED"
    assert response.json()["can_cancel"] is False
    db_session.refresh(event)
    db_session.refresh(booking)
    assert event.seats_available == 5
    assert booking.status == "CANCELLED"


def test_cancelling_twice_does_not_return_seats_twice(
    client, db_session, make_user, auth_headers, make_event
):
    user = make_user()
    event = make_event(seats_available=3)
    booking = add_booking(db_session, user, event)
    headers = auth_headers(user)

    first = client.post(f"/api/bookings/{booking.id}/cancel", headers=headers)
    db_session.refresh(event)
    seats_after_first = event.seats_available
    second = client.post(f"/api/bookings/{booking.id}/cancel", headers=headers)

    assert first.status_code == 200
    assert second.status_code == 409
    assert second.json()["detail"] == "Booking is already cancelled"
    db_session.refresh(event)
    assert event.seats_available == seats_after_first == 5


def test_cannot_cancel_another_users_booking(
    client, db_session, make_user, auth_headers, make_event
):
    owner = make_user()
    other_user = make_user()
    event = make_event(seats_available=3)
    booking = add_booking(db_session, owner, event)

    response = client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers=auth_headers(other_user),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings"
    db_session.refresh(event)
    db_session.refresh(booking)
    assert event.seats_available == 3
    assert booking.status == "CONFIRMED"


def test_cancel_returns_conflict_if_status_changes_after_initial_read(
    client, db_session, make_user, auth_headers, make_event, monkeypatch
):
    user = make_user()
    event = make_event(seats_available=3)
    booking = add_booking(db_session, user, event)
    execute = db_session.execute

    def simulate_concurrent_cancellation(statement, *args, **kwargs):
        if isinstance(statement, Update) and statement.table.name == "bookings":
            return SimpleNamespace(scalar_one_or_none=lambda: None)
        return execute(statement, *args, **kwargs)

    monkeypatch.setattr(db_session, "execute", simulate_concurrent_cancellation)

    response = client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers=auth_headers(user),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Booking is already cancelled"
    db_session.refresh(event)
    db_session.refresh(booking)
    assert event.seats_available == 3
    assert booking.status == "CONFIRMED"


def test_cannot_cancel_after_event_starts(
    client, db_session, make_user, auth_headers, make_event
):
    user = make_user()
    event = make_event(seats_available=3)
    booking = add_booking(db_session, user, event)
    event.starts_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()

    response = client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers=auth_headers(user),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Event has already started"
    db_session.refresh(event)
    db_session.refresh(booking)
    assert event.seats_available == 3
    assert booking.status == "CONFIRMED"


@pytest.mark.parametrize(
    "booking_id,headers,status_code",
    [
        (999999, "owner", 404),
        ("existing", None, 401),
    ],
)
def test_cancel_missing_booking_or_missing_token(
    client,
    make_user,
    auth_headers,
    make_event,
    db_session,
    booking_id,
    headers,
    status_code,
):
    user = make_user()
    event = make_event()
    booking = add_booking(db_session, user, event)
    request_booking_id = booking.id if booking_id == "existing" else booking_id
    request_headers = auth_headers(user) if headers == "owner" else None

    response = client.post(
        f"/api/bookings/{request_booking_id}/cancel",
        headers=request_headers,
    )

    assert response.status_code == status_code
