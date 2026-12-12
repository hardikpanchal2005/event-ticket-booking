from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import BookingOut
from app.services.booking_service import cancel_booking, list_user_bookings

router = APIRouter(prefix="/api", tags=["bookings"])


@router.get("/bookings/me", response_model=list[BookingOut])
def get_my_bookings(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> list[BookingOut]:
    """Return bookings for the authenticated user."""
    return list_user_bookings(db, user.id)


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingOut,
)
def cancel_my_booking(
    booking_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> BookingOut:
    """Cancel an owned booking before its event starts."""
    return cancel_booking(db, booking_id, user.id)
