from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import User
from app.services.auth_service import hash_password


def ensure_admin(db: Session, name: str, email: str, password: str) -> User:
    """Create an admin account or promote the account with the given email."""
    normalized_email = email.strip().lower()
    user = db.scalar(
        select(User).where(func.lower(User.email) == normalized_email)
    )

    if user is None:
        user = User(
            name=name,
            email=normalized_email,
            password_hash=hash_password(password),
            role="ADMIN",
        )
        db.add(user)
    else:
        user.email = normalized_email
        user.role = "ADMIN"

    db.commit()
    db.refresh(user)
    return user
