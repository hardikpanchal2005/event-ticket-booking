from datetime import date, datetime, time, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Booking, Event
from app.schemas import EventCreate, EventUpdate


def create_event(db: Session, event_data: EventCreate) -> Event:
    """Create an event, rejecting duplicate event codes."""
    event = Event(**event_data.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise _duplicate_code_error() from None
    db.refresh(event)
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    """Return upcoming events ordered by start time."""
    statement = (
        select(Event)
        .where(Event.starts_at > datetime.now(timezone.utc))
        .order_by(Event.starts_at.asc())
    )
    return list(db.scalars(statement))


def search_upcoming_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
) -> list[Event]:
    """Filter upcoming events using all provided criteria."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price cannot be greater than max_price",
        )
    if date_from is not None and date_to is not None and date_from > date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="date_from cannot be after date_to",
        )

    statement = select(Event).where(
        Event.starts_at > datetime.now(timezone.utc)
    )
    if name:
        statement = statement.where(
            func.lower(Event.name).contains(name.lower(), autoescape=True)
        )
    if venue:
        statement = statement.where(
            func.lower(Event.venue).contains(venue.lower(), autoescape=True)
        )
    if category:
        statement = statement.where(func.lower(Event.category) == category.lower())
    if date_from is not None:
        start = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        statement = statement.where(Event.starts_at >= start)
    if date_to is not None:
        end = datetime.combine(
            date_to + timedelta(days=1), time.min, tzinfo=timezone.utc
        )
        statement = statement.where(Event.starts_at < end)
    if min_price is not None:
        statement = statement.where(Event.price_paise >= min_price)
    if max_price is not None:
        statement = statement.where(Event.price_paise <= max_price)

    statement = statement.order_by(Event.starts_at.asc())
    return list(db.scalars(statement))


def update_event(db: Session, event_id: int, event_data: EventUpdate) -> Event:
    """Replace an existing event's editable fields."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    for field, value in event_data.model_dump().items():
        setattr(event, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise _duplicate_code_error() from None
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an event only when it has no bookings."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    booking_id = db.scalar(
        select(Booking.id).where(Booking.event_id == event_id).limit(1)
    )
    if booking_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event has bookings and cannot be deleted",
        )

    db.delete(event)
    db.commit()


def _duplicate_code_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="Event code already exists",
    )
