from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Event


def main() -> None:
    """Insert the demo events whose codes are not already in the database."""
    now = datetime.now(timezone.utc).replace(microsecond=0)
    event_data = [
        (
            "DEMO-CONCERT-1",
            "Summer Sound Festival",
            "Riverside Park",
            "concert",
            30,
            25000,
            5000,
        ),
        (
            "DEMO-CONCERT-2",
            "Symphony Under Stars",
            "Civic Auditorium",
            "concert",
            45,
            60000,
            850,
        ),
        (
            "DEMO-CONFERENCE-1",
            "Future Tech Summit",
            "Convention Centre",
            "conference",
            21,
            120000,
            1200,
        ),
        (
            "DEMO-CONFERENCE-2",
            "Design Systems Forum",
            "Innovation Hub",
            "conference",
            60,
            40000,
            300,
        ),
        (
            "DEMO-SPORTS-1",
            "City United vs Rovers",
            "Central Stadium",
            "sports",
            14,
            75000,
            18000,
        ),
        (
            "DEMO-SPORTS-2",
            "Regional Athletics Meet",
            "Track and Field Arena",
            "sports",
            35,
            15000,
            0,
        ),
        (
            "DEMO-THEATRE-1",
            "The Glass Garden",
            "Old Town Playhouse",
            "theatre",
            18,
            32000,
            420,
        ),
        (
            "DEMO-THEATRE-2",
            "A Night of One Acts",
            "Studio Theatre",
            "theatre",
            50,
            20000,
            160,
        ),
    ]

    db = SessionLocal()
    try:
        codes = [item[0] for item in event_data]
        existing_codes = set(
            db.scalars(select(Event.code).where(Event.code.in_(codes)))
        )
        new_events = [
            Event(
                code=code,
                name=name,
                venue=venue,
                category=category,
                starts_at=now + timedelta(days=days),
                price_paise=price,
                seats_available=seats,
            )
            for (
                code,
                name,
                venue,
                category,
                days,
                price,
                seats,
            ) in event_data
            if code not in existing_codes
        ]
        db.add_all(new_events)
        db.commit()
    finally:
        db.close()

    print(f"Inserted {len(new_events)} demo events.")


if __name__ == "__main__":
    main()
