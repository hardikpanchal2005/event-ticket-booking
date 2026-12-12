import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import models  # noqa: F401  (registers the tables)
from app.config import settings
from app.database import Base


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