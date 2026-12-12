from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt

from app.config import settings
from app.models import User


def hash_password(password: str) -> str:
    """Return a bcrypt hash of a password."""
    return bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    """Check a password against its bcrypt hash."""
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def create_access_token(
    user: User, expires_delta: timedelta | None = None
) -> str:
    """Create a signed access token for a user."""
    expires_at = datetime.now(timezone.utc) + (
        expires_delta if expires_delta is not None else timedelta(minutes=60)
    )
    return jwt.encode(
        {"sub": str(user.id), "exp": expires_at},
        settings.jwt_secret,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a signed access token."""
    return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
