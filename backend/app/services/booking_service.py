from datetime import datetime, timezone
from typing import NoReturn

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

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
                Event.starts_at > func.now(),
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


def list_user_bookings(db: Session, user_id: int) -> list[BookingOut]:
    """Return a user's bookings, newest first, with cancellation state."""
    statement = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    now = datetime.now(timezone.utc)
    return [
        _booking_out(booking, booking.event, now=now)
        for booking in db.scalars(statement)
    ]


def cancel_booking(db: Session, booking_id: int, user_id: int) -> BookingOut:
    """Cancel an owned booking and atomically restore its seats."""
    try:
        booking = db.scalar(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
            .execution_options(populate_existing=True)
        )
        if booking is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Booking not found",
            )
        if booking.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only cancel your own bookings",
            )
        if booking.status == "CANCELLED":
            raise _already_cancelled_error()
        if booking.event.starts_at <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Event has already started",
            )

        updated_booking_id = db.execute(
            update(Booking)
            .where(
                Booking.id == booking_id,
                Booking.status == "CONFIRMED",
            )
            .values(status="CANCELLED")
            .returning(Booking.id)
        ).scalar_one_or_none()
        if updated_booking_id is None:
            raise _already_cancelled_error()

        updated_event_id = db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
            .returning(Event.id)
        ).scalar_one_or_none()
        if updated_event_id is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        result = _booking_out(
            booking,
            booking.event,
            status_value="CANCELLED",
        )
        db.commit()
        return result
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError:
        db.rollback()
        raise


def _raise_booking_failure(db: Session, event_id: int) -> NoReturn:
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


def _booking_out(
    booking: Booking,
    event: Event,
    *,
    status_value: str | None = None,
    now: datetime | None = None,
) -> BookingOut:
    current_time = now or datetime.now(timezone.utc)
    current_status = (
        status_value if status_value is not None else booking.status
    )
    can_cancel = (
        current_status == "CONFIRMED" and event.starts_at > current_time
    )
    return BookingOut(
        id=booking.id,
        tickets=booking.tickets,
        total_price_paise=booking.total_price_paise,
        booked_at=booking.booked_at,
        status=current_status,
        event=BookingEventOut(
            id=event.id,
            code=event.code,
            name=event.name,
            venue=event.venue,
            starts_at=event.starts_at,
        ),
        can_cancel=can_cancel,
    )


def _already_cancelled_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="Booking is already cancelled",
    )
