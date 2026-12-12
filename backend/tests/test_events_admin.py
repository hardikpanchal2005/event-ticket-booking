from datetime import datetime, timedelta, timezone

import pytest

from app.models import Booking


def event_payload(**overrides):
    values = {
        "code": "EVT-1",
        "name": "City Concert",
        "venue": "Main Hall",
        "category": "concert",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "price_paise": 50000,
        "seats_available": 100,
    }
    values.update(overrides)
    return values


def test_admin_can_create_event(client, make_user, auth_headers):
    admin = make_user(role="ADMIN")

    response = client.post(
        "/api/events",
        json=event_payload(),
        headers=auth_headers(admin),
    )

    assert response.status_code == 201
    assert response.json()["code"] == "EVT-1"
    assert response.json()["seats_available"] == 100


def test_event_create_requires_admin_and_login(client, make_user, auth_headers):
    user = make_user()
    payload = event_payload()

    non_admin = client.post(
        "/api/events", json=payload, headers=auth_headers(user)
    )
    anonymous = client.post("/api/events", json=payload)

    assert non_admin.status_code == 403
    assert anonymous.status_code == 401


def test_create_rejects_duplicate_event_code(client, make_user, auth_headers):
    admin = make_user(role="ADMIN")
    headers = auth_headers(admin)
    assert client.post("/api/events", json=event_payload(), headers=headers).status_code == 201

    response = client.post("/api/events", json=event_payload(), headers=headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "Event code already exists"


def test_create_strips_event_code(client, make_user, auth_headers):
    response = client.post(
        "/api/events",
        json=event_payload(code="  EVT-TRIM  "),
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 201
    assert response.json()["code"] == "EVT-TRIM"


@pytest.mark.parametrize(
    "changes",
    [
        {"price_paise": -1},
        {"seats_available": -1},
        {"code": "   "},
        {"starts_at": "2030-01-01T10:00:00"},
        {"seats_available": "10"},
    ],
)
def test_create_rejects_invalid_event_fields(
    client, make_user, auth_headers, changes
):
    response = client.post(
        "/api/events",
        json=event_payload(**changes),
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 422


def test_admin_can_replace_event(client, make_user, auth_headers, make_event):
    admin = make_user(role="ADMIN")
    event = make_event(code="EVT-OLD")

    response = client.put(
        f"/api/events/{event.id}",
        json=event_payload(code="EVT-NEW", name="Updated Concert"),
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert response.json()["code"] == "EVT-NEW"
    assert response.json()["name"] == "Updated Concert"


def test_update_rejects_code_used_by_another_event(
    client, make_user, auth_headers, make_event
):
    admin = make_user(role="ADMIN")
    first = make_event(code="EVT-FIRST")
    make_event(code="EVT-OTHER")

    response = client.put(
        f"/api/events/{first.id}",
        json=event_payload(code="EVT-OTHER"),
        headers=auth_headers(admin),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Event code already exists"


def test_update_can_keep_its_own_code(client, make_user, auth_headers, make_event):
    admin = make_user(role="ADMIN")
    event = make_event(code="EVT-SAME")

    response = client.put(
        f"/api/events/{event.id}",
        json=event_payload(code="EVT-SAME", name="Updated"),
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert response.json()["code"] == "EVT-SAME"


def test_update_missing_event_returns_404(client, make_user, auth_headers):
    response = client.put(
        "/api/events/999999",
        json=event_payload(),
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 404


def test_admin_can_delete_event(client, make_user, auth_headers, make_event):
    response = client.delete(
        f"/api/events/{make_event().id}",
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 204


def test_delete_missing_event_returns_404(client, make_user, auth_headers):
    response = client.delete(
        "/api/events/999999",
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 404


def test_cannot_delete_event_with_booking(
    client, db_session, make_user, auth_headers, make_event
):
    admin = make_user(role="ADMIN")
    user = make_user()
    event = make_event()
    db_session.add(
        Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=1,
            total_price_paise=event.price_paise,
        )
    )
    db_session.commit()

    response = client.delete(
        f"/api/events/{event.id}",
        headers=auth_headers(admin),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Event has bookings and cannot be deleted"
