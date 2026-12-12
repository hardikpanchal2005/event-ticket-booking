from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Event, User
from app.schemas import (
    AddSeatsRequest,
    BookRequest,
    BookingOut,
    EventCreate,
    EventOut,
    EventUpdate,
)
from app.services import event_service
from app.services.booking_service import add_seats as add_event_seats
from app.services.booking_service import create_booking

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("/search", response_model=list[EventOut])
def search_events(
    _user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
) -> list[Event]:
    """Search upcoming events using optional combined filters."""
    return event_service.search_upcoming_events(
        db,
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
    )


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreate,
    db: Annotated[Session, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> Event:
    """Create an event as an administrator."""
    return event_service.create_event(db, payload)


@router.get("", response_model=list[EventOut])
def list_events(
    _user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[Event]:
    """List upcoming events in start-time order."""
    return event_service.list_upcoming_events(db)


@router.post("/{event_id}/add-seats", response_model=EventOut)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Annotated[Session, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> EventOut:
    """Add available seats to an event as an administrator."""
    return add_event_seats(db, event_id, payload.seats)


@router.post(
    "/{event_id}/book",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: int,
    payload: BookRequest,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> BookingOut:
    """Book event tickets for the authenticated user."""
    return create_booking(db, event_id, user.id, payload.tickets)


@router.put("/{event_id}", response_model=EventOut)
def replace_event(
    event_id: int,
    payload: EventUpdate,
    db: Annotated[Session, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> Event:
    """Replace an event as an administrator."""
    return event_service.update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_event(
    event_id: int,
    db: Annotated[Session, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> Response:
    """Delete an event without bookings."""
    event_service.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
