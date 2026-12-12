from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import Event, User


def make_event(**overrides):
    values = dict(
        code="CON-001",
        name="Rock Night",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=7),
        price_paise=50000,
        seats_available=100,
    )
    values.update(overrides)
    return Event(**values)


def test_user_is_saved_with_default_role(db_session):
    user = User(name="Asha", email="asha@example.com", password_hash="x")
    db_session.add(user)
    db_session.commit()

    assert user.id is not None
    assert user.role == "USER"


def test_duplicate_event_code_is_rejected(db_session):
    db_session.add(make_event())
    db_session.commit()

    db_session.add(make_event(name="Another show"))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_seats_available_cannot_be_negative(db_session):
    db_session.add(make_event(seats_available=-1))
    with pytest.raises(IntegrityError):
        db_session.commit()