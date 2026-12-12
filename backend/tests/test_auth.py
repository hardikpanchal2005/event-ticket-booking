from datetime import timedelta

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.models import User


def test_register_returns_user_without_password_and_normalizes_email(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": "  USER@Example.COM  ", "password": "password123"},
    )

    assert response.status_code == 201
    assert response.json()["email"] == "user@example.com"
    assert set(response.json()) == {"id", "name", "email", "role"}
    assert response.json()["role"] == "USER"


def test_register_ignores_role_in_request(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "user@example.com",
            "password": "password123",
            "role": "ADMIN",
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "USER"


def test_register_rejects_duplicate_email_case_insensitively(client):
    payload = {"name": "Test User", "email": "user@example.com", "password": "password123"}
    assert client.post("/api/auth/register", json=payload).status_code == 201

    payload["email"] = "USER@EXAMPLE.COM"
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"


def test_register_handles_duplicate_email_race(
    client, db_session, monkeypatch
):
    rollback = db_session.rollback
    rollback_called = False

    def fail_commit_with_unique_violation():
        raise IntegrityError(
            "INSERT INTO users",
            {},
            Exception("simulated concurrent duplicate"),
        )

    def track_rollback():
        nonlocal rollback_called
        rollback_called = True
        rollback()

    monkeypatch.setattr(db_session, "commit", fail_commit_with_unique_violation)
    monkeypatch.setattr(db_session, "rollback", track_rollback)

    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "race@example.com",
            "password": "password123",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"
    assert rollback_called is True
    assert db_session.scalar(select(func.count()).select_from(User)) == 0


@pytest.mark.parametrize(
    "email,password",
    [
        ("not-an-email", "password123"),
        ("user@example.com", "short"),
        ("user@example.com", "é" * 37),
    ],
)
def test_register_rejects_invalid_email_or_password(client, email, password):
    response = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": email, "password": password},
    )

    assert response.status_code == 422


def test_login_returns_bearer_token_that_authenticates_me(client):
    registration = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": "user@example.com", "password": "password123"},
    )
    assert registration.status_code == 201

    response = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "password123"},
    )

    assert response.status_code == 200
    token_data = response.json()
    assert token_data["token_type"] == "bearer"
    assert token_data["access_token"]
    assert token_data["user"]["email"] == "user@example.com"
    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token_data['access_token']}"},
    )
    assert me_response.status_code == 200
    assert me_response.json() == token_data["user"]


def test_login_uses_same_error_for_wrong_password_and_unknown_email(client):
    client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": "user@example.com", "password": "password123"},
    )
    wrong_password = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "wrongpass"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "unknown@example.com", "password": "password123"},
    )

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json()["detail"] == unknown_email.json()["detail"]
    assert wrong_password.json()["detail"] == "Invalid email or password"


@pytest.mark.parametrize(
    "token_type",
    ["missing", "garbage", "expired", "deleted_user"],
)
def test_me_rejects_invalid_or_unavailable_user_tokens(
    client, db_session, make_user, auth_headers, token_type
):
    if token_type == "missing":
        headers = {}
    elif token_type == "garbage":
        headers = {"Authorization": "Bearer not-a-valid-token"}
    else:
        user = make_user()
        if token_type == "expired":
            from app.services.auth_service import create_access_token

            token = create_access_token(user, expires_delta=timedelta(seconds=-1))
            headers = {"Authorization": f"Bearer {token}"}
        else:
            headers = auth_headers(user)
            db_session.delete(user)
            db_session.commit()

    response = client.get("/api/auth/me", headers=headers)

    assert response.status_code == 401

