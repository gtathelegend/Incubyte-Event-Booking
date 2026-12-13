from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


def seed_database(db: Session) -> None:
    """Idempotently populate sample users, events, and bookings for local testing."""
    users_data = [
        {
            "full_name": "Alex Rivera",
            "email": "user@example.com",
            "password": "UserPass123!",
            "role": UserRole.USER.value,
        },
        {
            "full_name": "Maya Chen",
            "email": "admin@example.com",
            "password": "AdminPass123!",
            "role": UserRole.ADMIN.value,
        },
    ]

    users_by_email: dict[str, User] = {}
    for item in users_data:
        existing = db.scalar(select(User).where(User.email == item["email"]))
        if existing is None:
            existing = User(
                full_name=item["full_name"],
                email=item["email"],
                hashed_password=hash_password(item["password"]),
                role=item["role"],
            )
            db.add(existing)
            db.flush()
        users_by_email[item["email"]] = existing

    now = datetime.now(UTC)
    events_data = [
        {
            "event_code": "EVT-TECH-01",
            "name": "PyCon India 2027",
            "venue": "Bengaluru Convention Center",
            "category": "Technology",
            "event_datetime": now + timedelta(days=14),
            "ticket_price": Decimal("79.00"),
            "total_seats": 150,
            "description": "Two days of Python talks, workshops, and community sprints.",
        },
        {
            "event_code": "EVT-MUS-02",
            "name": "Midnight Jazz Quartet",
            "venue": "Blue Note Lounge, Mumbai",
            "category": "Music",
            "event_datetime": now + timedelta(days=7),
            "ticket_price": Decimal("45.00"),
            "total_seats": 60,
            "description": "An intimate evening of acoustic jazz and improvisation.",
        },
        {
            "event_code": "EVT-DES-03",
            "name": "Design Systems Summit",
            "venue": "Hyderabad Design Hub",
            "category": "Design",
            "event_datetime": now + timedelta(days=21),
            "ticket_price": Decimal("120.00"),
            "total_seats": 90,
            "description": "Practical sessions on accessibility, tokens, and component APIs.",
        },
        {
            "event_code": "EVT-COM-04",
            "name": "Stand-Up Comedy Live",
            "venue": "Canvas Laugh Club, Delhi",
            "category": "Comedy",
            "event_datetime": now + timedelta(days=5),
            "ticket_price": Decimal("25.00"),
            "total_seats": 80,
            "description": "Weekend showcase featuring five touring comedians.",
        },
        {
            "event_code": "EVT-WRK-05",
            "name": "PostgreSQL Performance Workshop",
            "venue": "Pune Tech Park",
            "category": "Workshop",
            "event_datetime": now + timedelta(days=30),
            "ticket_price": Decimal("95.00"),
            "total_seats": 40,
            "description": "Hands-on indexing, locking, and query tuning lab.",
        },
        {
            "event_code": "EVT-SPT-06",
            "name": "City Night Half Marathon",
            "venue": "Marine Drive, Mumbai",
            "category": "Sports",
            "event_datetime": now + timedelta(days=45),
            "ticket_price": Decimal("35.00"),
            "total_seats": 300,
            "description": "21K floodlit coastal run with hydration stations and timing chips.",
        },
    ]

    events_by_code: dict[str, Event] = {}
    for item in events_data:
        existing_ev = db.scalar(select(Event).where(Event.event_code == item["event_code"]))
        if existing_ev is None:
            existing_ev = Event(
                event_code=item["event_code"],
                name=item["name"],
                venue=item["venue"],
                category=item["category"],
                event_datetime=item["event_datetime"],
                ticket_price=item["ticket_price"],
                total_seats=item["total_seats"],
                available_seats=item["total_seats"],
                description=item["description"],
            )
            db.add(existing_ev)
            db.flush()
        events_by_code[item["event_code"]] = existing_ev

    sample_user = users_by_email["user@example.com"]
    existing_user_bookings = db.scalar(
        select(Booking.id).where(Booking.user_id == sample_user.id).limit(1)
    )
    if existing_user_bookings is None:
        tech_event = events_by_code["EVT-TECH-01"]
        jazz_event = events_by_code["EVT-MUS-02"]

        if tech_event.available_seats >= 2:
            tech_event.available_seats -= 2
            db.add(
                Booking(
                    user_id=sample_user.id,
                    event_id=tech_event.id,
                    tickets=2,
                    total_price=(tech_event.ticket_price * Decimal(2)).quantize(Decimal("0.01")),
                    booked_at=now - timedelta(hours=3),
                    status=BookingStatus.CONFIRMED.value,
                )
            )

        db.add(
            Booking(
                user_id=sample_user.id,
                event_id=jazz_event.id,
                tickets=1,
                total_price=jazz_event.ticket_price.quantize(Decimal("0.01")),
                booked_at=now - timedelta(days=1),
                status=BookingStatus.CANCELLED.value,
                cancelled_at=now - timedelta(hours=12),
            )
        )

    db.commit()


def main() -> None:
    """CLI entrypoint for seeding local development data."""
    with SessionLocal() as db:
        seed_database(db)
    print("Seeded sample users, events, and bookings successfully.")


if __name__ == "__main__":
    main()
