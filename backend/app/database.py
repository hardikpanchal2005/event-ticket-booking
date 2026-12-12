from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    """Parent class of every database model."""


def get_db():
    """Open a database session for one request and always close it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()