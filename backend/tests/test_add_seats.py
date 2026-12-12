import pytest


def test_admin_can_add_seats(client, db_session, make_user, auth_headers, make_event):
    admin = make_user(role="ADMIN")
    event = make_event(seats_available=8)

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 5},
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 13
    db_session.refresh(event)
    assert event.seats_available == 13


def test_add_seats_requires_admin_and_login(
    client, make_user, auth_headers, make_event
):
    event = make_event()
    user = make_user()

    non_admin = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 5},
        headers=auth_headers(user),
    )
    anonymous = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 5},
    )

    assert non_admin.status_code == 403
    assert anonymous.status_code == 401


@pytest.mark.parametrize("seats", [0, -1, 1.5, "5", True])
def test_add_seats_requires_a_positive_strict_integer(
    client, make_user, auth_headers, make_event, seats
):
    response = client.post(
        f"/api/events/{make_event().id}/add-seats",
        json={"seats": seats},
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 422


def test_add_seats_returns_404_for_unknown_event(client, make_user, auth_headers):
    response = client.post(
        "/api/events/999999/add-seats",
        json={"seats": 5},
        headers=auth_headers(make_user(role="ADMIN")),
    )

    assert response.status_code == 404
