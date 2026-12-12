import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from itertools import count

from app import models  # noqa: F401  (registers the tables)
from app.config import settings
from app.database import Base, get_db
from app.main import app


@pytest.fixture
def db_session():
    """Give each test a clean, empty test database."""
    engine = create_engine(settings.test_database_url)
    # Safety check: never wipe anything except the test database.
    assert engine.url.database.endswith("_test")

    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    yield session
    session.close()
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def client(db_session):
    """Provide an API client backed by the isolated test database."""
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.pop(get_db, None)


@pytest.fixture
def make_user(db_session):
    """Create and persist a user for authentication tests."""
    user_ids = count()

    def create_user(role="USER"):
        user = models.User(
            name="Test User",
            email=f"{role.lower()}-{next(user_ids)}@example.com",
            password_hash="not-used",
            role=role,
        )
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)
        return user

    return create_user


@pytest.fixture
def auth_headers():
    """Build a signed bearer token for a persisted test user."""
    from datetime import datetime, timedelta, timezone

    import jwt

    def create_headers(user):
        token = jwt.encode(
            {
                "sub": str(user.id),
                "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
            },
            settings.jwt_secret,
            algorithm="HS256",
        )
        return {"Authorization": f"Bearer {token}"}

    return create_headers