from datetime import datetime, timedelta, timezone

from app.models import Booking


def test_my_bookings_returns_only_users_bookings_newest_first_with_cancel_state(
    client, db_session, make_user, auth_headers, make_event
):
    user = make_user()
    other_user = make_user()
    upcoming = make_event(code="UPCOMING")
    started = make_event(
        code="STARTED",
        starts_at=datetime.now(timezone.utc) - timedelta(minutes=1),
    )
    newest = Booking(
        user_id=user.id,
        event_id=upcoming.id,
        tickets=2,
        total_price_paise=100000,
        booked_at=datetime.now(timezone.utc),
        status="CONFIRMED",
    )
    started_booking = Booking(
        user_id=user.id,
        event_id=started.id,
        tickets=1,
        total_price_paise=50000,
        booked_at=datetime.now(timezone.utc) - timedelta(minutes=1),
        status="CONFIRMED",
    )
    other_booking = Booking(
        user_id=other_user.id,
        event_id=upcoming.id,
        tickets=1,
        total_price_paise=50000,
        booked_at=datetime.now(timezone.utc) + timedelta(minutes=1),
        status="CONFIRMED",
    )
    db_session.add_all([newest, started_booking, other_booking])
    db_session.commit()

    response = client.get(
        "/api/bookings/me",
        headers=auth_headers(user),
    )

    assert response.status_code == 200
    bookings = response.json()
    assert [booking["id"] for booking in bookings] == [
        newest.id,
        started_booking.id,
    ]
    assert bookings[0]["event"] == {
        "id": upcoming.id,
        "code": upcoming.code,
        "name": upcoming.name,
        "venue": upcoming.venue,
        "starts_at": upcoming.starts_at.isoformat(),
    }
    assert bookings[0]["can_cancel"] is True
    assert bookings[1]["can_cancel"] is False


def test_my_bookings_returns_empty_list_when_user_has_none(
    client, make_user, auth_headers
):
    response = client.get(
        "/api/bookings/me",
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 200
    assert response.json() == []


def test_my_bookings_requires_login(client):
    response = client.get("/api/bookings/me")

    assert response.status_code == 401
