from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import func, select

from app.models import Booking


def test_booking_decreases_seats_and_stores_booking_time_price(
    client, db_session, make_user, auth_headers, make_event
):
    user = make_user()
    event = make_event(price_paise=42000, seats_available=9)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=auth_headers(user),
    )

    assert response.status_code == 201
    booking_data = response.json()
    assert booking_data["tickets"] == 3
    assert booking_data["total_price_paise"] == 126000
    assert booking_data["status"] == "CONFIRMED"
    assert booking_data["can_cancel"] is True
    assert booking_data["event"]["id"] == event.id
    db_session.refresh(event)
    assert event.seats_available == 6

    event.price_paise = 99000
    db_session.commit()
    booking = db_session.get(Booking, booking_data["id"])
    assert booking.total_price_paise == 126000


def test_booking_exactly_remaining_seats_succeeds(
    client, db_session, make_user, auth_headers, make_event
):
    event = make_event(seats_available=2)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 201
    db_session.refresh(event)
    assert event.seats_available == 0


@pytest.mark.parametrize(
    "available,tickets,expected_detail",
    [
        (0, 1, "sold out"),
        (1, 2, "available"),
    ],
)
def test_failed_booking_does_not_change_seats_or_create_booking(
    client,
    db_session,
    make_user,
    auth_headers,
    make_event,
    available,
    tickets,
    expected_detail,
):
    event = make_event(seats_available=available)
    user = make_user()

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": tickets},
        headers=auth_headers(user),
    )

    assert response.status_code == 400
    assert expected_detail in response.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == available
    assert db_session.scalar(select(func.count()).select_from(Booking)) == 0


@pytest.mark.parametrize("tickets", [0, -1, 1.5, "2", True])
def test_invalid_booking_count_does_not_change_database(
    client, db_session, make_user, auth_headers, make_event, tickets
):
    event = make_event(seats_available=7)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": tickets},
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.seats_available == 7
    assert db_session.scalar(select(func.count()).select_from(Booking)) == 0


def test_cannot_book_started_event_without_changing_database(
    client, db_session, make_user, auth_headers, make_event
):
    event = make_event(
        seats_available=5,
        starts_at=datetime.now(timezone.utc) - timedelta(minutes=1),
    )

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Event has already started"
    db_session.refresh(event)
    assert event.seats_available == 5
    assert db_session.scalar(select(func.count()).select_from(Booking)) == 0


def test_booking_unknown_event_returns_404_without_creating_booking(
    client, db_session, make_user, auth_headers
):
    response = client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 404
    assert db_session.scalar(select(func.count()).select_from(Booking)) == 0


def test_booking_requires_login(client, make_event):
    event = make_event()

    response = client.post(f"/api/events/{event.id}/book", json={"tickets": 1})

    assert response.status_code == 401
