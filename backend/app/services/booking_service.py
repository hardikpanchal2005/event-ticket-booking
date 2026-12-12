from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models import Booking, Event
from app.schemas import BookingEventOut, BookingOut, EventOut


def add_seats(db: Session, event_id: int, seats: int) -> EventOut:
    """Atomically increase the available seats for an event."""
    try:
        statement = (
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + seats)
            .returning(Event)
        )
        event = db.execute(statement).scalar_one_or_none()
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        result = EventOut.model_validate(event)
        db.commit()
        return result
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError:
        db.rollback()
        raise


def create_booking(
    db: Session, event_id: int, user_id: int, tickets: int
) -> BookingOut:
    """Book tickets while atomically reserving the required seats."""
    try:
        statement = (
            update(Event)
            .where(
                Event.id == event_id,
                Event.seats_available >= tickets,
                Event.starts_at > datetime.now(timezone.utc),
            )
            .values(seats_available=Event.seats_available - tickets)
            .returning(Event.price_paise)
        )
        price_paise = db.execute(statement).scalar_one_or_none()
        if price_paise is None:
            _raise_booking_failure(db, event_id)

        event = db.scalar(
            select(Event)
            .where(Event.id == event_id)
            .execution_options(populate_existing=True)
        )
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price_paise=price_paise * tickets,
            status="CONFIRMED",
        )
        db.add(booking)
        db.flush()
        result = _booking_out(booking, event)
        db.commit()
        return result
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError:
        db.rollback()
        raise


def _raise_booking_failure(db: Session, event_id: int) -> None:
    event = db.scalar(
        select(Event)
        .where(Event.id == event_id)
        .execution_options(populate_existing=True)
    )
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    if event.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event has already started",
        )

    available = event.seats_available
    if available == 0:
        detail = "Event is sold out"
    else:
        detail = f"Only {available} seats are available"
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)


def _booking_out(booking: Booking, event: Event) -> BookingOut:
    can_cancel = (
        booking.status == "CONFIRMED"
        and event.starts_at > datetime.now(timezone.utc)
    )
    return BookingOut(
        id=booking.id,
        tickets=booking.tickets,
        total_price_paise=booking.total_price_paise,
        booked_at=booking.booked_at,
        status=booking.status,
        event=BookingEventOut(
            id=event.id,
            code=event.code,
            name=event.name,
            venue=event.venue,
            starts_at=event.starts_at,
        ),
        can_cancel=can_cancel,
    )
