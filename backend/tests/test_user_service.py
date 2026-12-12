from sqlalchemy import func, select

from app.models import User
from app.services.auth_service import verify_password
from app.services.user_service import ensure_admin


def test_ensure_admin_creates_admin_with_hashed_password(db_session):
    admin = ensure_admin(
        db_session,
        name="Site Admin",
        email="ADMIN@EXAMPLE.COM",
        password="strong-password",
    )

    assert admin.email == "admin@example.com"
    assert admin.role == "ADMIN"
    assert admin.password_hash != "strong-password"
    assert verify_password("strong-password", admin.password_hash)
    assert db_session.scalar(select(func.count()).select_from(User)) == 1


def test_ensure_admin_promotes_existing_user_without_duplicate(db_session):
    user = User(
        name="Existing User",
        email="admin@example.com",
        password_hash="existing-hash",
        role="USER",
    )
    db_session.add(user)
    db_session.commit()
    existing_id = user.id

    admin = ensure_admin(
        db_session,
        name="Site Admin",
        email="ADMIN@EXAMPLE.COM",
        password="strong-password",
    )

    assert admin.id == existing_id
    assert admin.email == "admin@example.com"
    assert admin.role == "ADMIN"
    assert db_session.scalar(select(func.count()).select_from(User)) == 1


def test_ensure_admin_is_safe_to_call_twice(db_session):
    first = ensure_admin(
        db_session,
        name="Site Admin",
        email="ADMIN@EXAMPLE.COM",
        password="strong-password",
    )
    second = ensure_admin(
        db_session,
        name="Site Admin",
        email="admin@example.com",
        password="strong-password",
    )

    assert second.id == first.id
    assert second.role == "ADMIN"
    assert db_session.scalar(select(func.count()).select_from(User)) == 1
