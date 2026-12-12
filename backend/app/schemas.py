from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class _EmailRequest(BaseModel):
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class RegisterRequest(_EmailRequest):
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def enforce_bcrypt_byte_limit(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 bytes")
        return value


class LoginRequest(_EmailRequest):
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str


class TokenOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"]
    user: UserOut


class EventInput(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    starts_at: datetime
    price_paise: int = Field(strict=True, ge=0)
    seats_available: int = Field(strict=True, ge=0)

    @field_validator("code", "category", mode="before")
    @classmethod
    def strip_event_identifiers(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("starts_at")
    @classmethod
    def require_timezone_aware_datetime(cls, value: datetime) -> datetime:
        if value.utcoffset() is None:
            raise ValueError("starts_at must include a timezone")
        return value


class EventCreate(EventInput):
    pass


class EventUpdate(EventInput):
    pass


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    price_paise: int
    seats_available: int


class BookRequest(BaseModel):
    tickets: int = Field(strict=True, ge=1)


class AddSeatsRequest(BaseModel):
    seats: int = Field(strict=True, ge=1)


class BookingEventOut(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    starts_at: datetime


class BookingOut(BaseModel):
    id: int
    tickets: int
    total_price_paise: int
    booked_at: datetime
    status: str
    event: BookingEventOut
    can_cancel: bool
