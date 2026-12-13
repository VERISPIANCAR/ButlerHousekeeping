
from datetime import date, timedelta

from sqlalchemy import select

from app.database.connection import SessionLocal
from app.models import Room, Cleaner, Task


ROOM_DATA = [
    {
        "room_number": "101",
        "status": "occupied",
        "guest_name": "Olivia Martin",
    },
    {
        "room_number": "102",
        "status": "occupied",
        "guest_name": "James Wilson",
    },
    {
        "room_number": "103",
        "status": "ready",
        "guest_name": None,
        "next_arrival_date": date.today(),
    },
    {
        "room_number": "104",
        "status": "dirty",
        "guest_name": None,
        "next_arrival_date": date.today(),
    },
    {
        "room_number": "105",
        "status": "ready",
        "guest_name": None,
        "next_arrival_date": date.today() + timedelta(days=1),
    },
    {
        "room_number": "106",
        "status": "occupied",
        "guest_name": "Sophia Davis",
    },
    {
        "room_number": "107",
        "status": "occupied",
        "guest_name": "Ethan Brown",
    },
    {
        "room_number": "108",
        "status": "dirty",
        "guest_name": None,
        "next_arrival_date": date.today() + timedelta(days=1),
    },
    {
        "room_number": "109",
        "status": "ready",
        "guest_name": None,
    },
    {
        "room_number": "110",
        "status": "occupied",
        "guest_name": "Isabella Taylor",
    },
]

CLEANER_DATA = [
    "Alex Morgan",
    "Daniel Reed",
    "Priya Sharma",
]


def seed_database():
    with SessionLocal() as db:
        try:
            # Create rooms only if they do not already exist.
            for room_data in ROOM_DATA:
                existing_room = db.scalar(
                    select(Room).where(
                        Room.room_number == room_data["room_number"]
                    )
                )

                if existing_room is None:
                    db.add(Room(**room_data))

            # Create cleaners only if their names do not already exist.
            for cleaner_name in CLEANER_DATA:
                existing_cleaner = db.scalar(
                    select(Cleaner).where(
                        Cleaner.name == cleaner_name
                    )
                )

                if existing_cleaner is None:
                    db.add(Cleaner(name=cleaner_name))

            db.flush()

            # Create initial cleaning tasks for dirty rooms.
            dirty_rooms = db.scalars(
                select(Room).where(Room.status == "dirty")
            ).all()

            for room in dirty_rooms:
                existing_task = db.scalar(
                    select(Task).where(
                        Task.room_id == room.id,
                        Task.task_type == "cleaning",
                        Task.status.in_(["pending", "in_progress"]),
                    )
                )

                if existing_task is None:
                    db.add(
                        Task(
                            room_id=room.id,
                            task_type="cleaning",
                            description=(
                                f"Clean and prepare Room {room.room_number}"
                            ),
                            status="pending",
                        )
                    )

            db.commit()
            print("Database seeding completed successfully.")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    seed_database()
