
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database.connection import Base
from app.database.session import get_db
from app.models import Room, Cleaner, Task
from app.schemas.ai_interpretation import (
    GuestRequestInterpretation,
    InterpretedTask,
)


TEST_ENGINE = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(
    bind=TEST_ENGINE,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


@pytest.fixture
def client():
    Base.metadata.create_all(bind=TEST_ENGINE)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=TEST_ENGINE)


@pytest.fixture
def seeded_data():
    db = TestingSessionLocal()

    room = Room(
        room_number="901",
        status="occupied",
        guest_name="Test Guest",
        next_arrival_date=date.today(),
    )

    cleaner = Cleaner(
        name="Test Cleaner",
        is_available=True,
    )

    db.add_all([room, cleaner])
    db.commit()

    db.refresh(room)
    db.refresh(cleaner)

    result = {
        "room_id": room.id,
        "cleaner_id": cleaner.id,
    }

    db.close()
    return result


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_checkout_changes_room_and_creates_cleaning_task(
    client, seeded_data
):
    room_id = seeded_data["room_id"]

    response = client.patch(
        f"/api/rooms/{room_id}/checkout"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["room"]["status"] == "dirty"
    assert data["room"]["guest_name"] is None

    assert data["cleaning_task"]["task_type"] == "cleaning"
    assert data["cleaning_task"]["status"] == "pending"
    assert data["cleaning_task"]["room_id"] == room_id


def test_room_cannot_be_checked_out_twice(client, seeded_data):
    room_id = seeded_data["room_id"]

    first_response = client.patch(
        f"/api/rooms/{room_id}/checkout"
    )

    second_response = client.patch(
        f"/api/rooms/{room_id}/checkout"
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 409


def test_cleaning_task_completion_makes_room_ready(
    client, seeded_data
):
    room_id = seeded_data["room_id"]
    cleaner_id = seeded_data["cleaner_id"]

    checkout_response = client.patch(
        f"/api/rooms/{room_id}/checkout"
    )

    task_id = checkout_response.json()["cleaning_task"]["id"]

    assign_response = client.patch(
        f"/api/tasks/{task_id}/assign",
        json={"cleaner_id": cleaner_id},
    )

    assert assign_response.status_code == 200

    start_response = client.patch(
        f"/api/tasks/{task_id}/start"
    )

    assert start_response.status_code == 200
    assert start_response.json()["status"] == "in_progress"

    complete_response = client.patch(
        f"/api/tasks/{task_id}/complete"
    )

    assert complete_response.status_code == 200
    assert complete_response.json()["status"] == "completed"

    room_response = client.get(
        f"/api/rooms/{room_id}"
    )

    assert room_response.status_code == 200
    assert room_response.json()["status"] == "ready"


def test_arrival_priority_is_reported_correctly(client, seeded_data):
    room_id = seeded_data["room_id"]

    db = TestingSessionLocal()

    tomorrow_room = Room(
        room_number="902",
        status="dirty",
        next_arrival_date=date.today() + timedelta(days=1),
    )

    db.add(tomorrow_room)
    db.flush()

    db.add_all([
        Task(
            room_id=room_id,
            task_type="cleaning",
            description="Prepare room for today's arrival",
            status="pending",
        ),
        Task(
            room_id=room_id,
            task_type="guest_request",
            description="Deliver extra pillows",
            status="pending",
        ),
        Task(
            room_id=tomorrow_room.id,
            task_type="cleaning",
            description="Prepare room for tomorrow",
            status="pending",
        ),
    ])

    db.commit()
    db.close()

    response = client.get("/api/tasks/")

    assert response.status_code == 200

    tasks = response.json()
    task_lookup = {task["description"]: task for task in tasks}

    assert task_lookup[
        "Prepare room for today's arrival"
    ]["is_arrival_priority"] is True

    assert task_lookup[
        "Deliver extra pillows"
    ]["is_arrival_priority"] is False

    assert task_lookup[
        "Prepare room for tomorrow"
    ]["is_arrival_priority"] is False


def create_guest_request(client, room_id, message):
    response = client.post(
        "/api/guest-requests/",
        json={
            "room_id": room_id,
            "original_message": message,
        },
    )

    assert response.status_code == 201
    return response.json()["id"]


def test_clear_guest_request_creates_tasks(
    client, seeded_data, monkeypatch
):
    request_id = create_guest_request(
        client,
        seeded_data["room_id"],
        "Please bring two extra pillows to Room 901.",
    )

    def mock_interpret(message):
        return GuestRequestInterpretation(
            room_number="901",
            tasks=[
                InterpretedTask(
                    description="Deliver two extra pillows"
                )
            ],
            notes=[],
            needs_review=False,
        )

    monkeypatch.setattr(
        "app.services.guest_request_processor.interpret_guest_request",
        mock_interpret,
    )

    response = client.post(
        f"/api/guest-requests/{request_id}/process"
    )

    assert response.status_code == 200
    assert response.json()["status"] == "processed"

    db = TestingSessionLocal()

    tasks = db.query(Task).filter(
        Task.guest_request_id == request_id
    ).all()

    assert len(tasks) == 1
    assert tasks[0].description == "Deliver two extra pillows"
    assert tasks[0].task_type == "guest_request"

    db.close()


def test_ambiguous_guest_request_goes_to_review(
    client, seeded_data, monkeypatch
):
    request_id = create_guest_request(
        client,
        seeded_data["room_id"],
        "I might need something later.",
    )

    def mock_interpret(message):
        return GuestRequestInterpretation(
            room_number=None,
            tasks=[],
            notes=[],
            needs_review=True,
            review_reason="The request is not actionable.",
        )

    monkeypatch.setattr(
        "app.services.guest_request_processor.interpret_guest_request",
        mock_interpret,
    )

    response = client.post(
        f"/api/guest-requests/{request_id}/process"
    )

    assert response.status_code == 200
    assert response.json()["status"] == "needs_review"
    assert response.json()["review_reason"] is not None

    db = TestingSessionLocal()

    tasks = db.query(Task).filter(
        Task.guest_request_id == request_id
    ).all()

    assert len(tasks) == 0

    db.close()


def test_room_mismatch_goes_to_review(
    client, seeded_data, monkeypatch
):
    request_id = create_guest_request(
        client,
        seeded_data["room_id"],
        "Please bring towels to Room 902.",
    )

    def mock_interpret(message):
        return GuestRequestInterpretation(
            room_number="902",
            tasks=[
                InterpretedTask(
                    description="Deliver towels"
                )
            ],
            notes=[],
            needs_review=False,
        )

    monkeypatch.setattr(
        "app.services.guest_request_processor.interpret_guest_request",
        mock_interpret,
    )

    response = client.post(
        f"/api/guest-requests/{request_id}/process"
    )

    assert response.status_code == 200
    assert response.json()["status"] == "needs_review"

    db = TestingSessionLocal()

    tasks = db.query(Task).filter(
        Task.guest_request_id == request_id
    ).all()

    assert len(tasks) == 0

    db.close()


def test_gemini_failure_marks_request_failed(
    client, seeded_data, monkeypatch
):
    original_message = "Please bring fresh towels to Room 901."

    request_id = create_guest_request(
        client,
        seeded_data["room_id"],
        original_message,
    )

    def mock_interpret(message):
        raise RuntimeError("Simulated Gemini failure")

    monkeypatch.setattr(
        "app.services.guest_request_processor.interpret_guest_request",
        mock_interpret,
    )

    response = client.post(
        f"/api/guest-requests/{request_id}/process"
    )

    assert response.status_code == 502

    db = TestingSessionLocal()

    from app.models import GuestRequest

    guest_request = db.get(GuestRequest, request_id)

    assert guest_request.status == "failed"
    assert guest_request.original_message == original_message
    assert guest_request.review_reason is not None

    tasks = db.query(Task).filter(
        Task.guest_request_id == request_id
    ).all()

    assert len(tasks) == 0

    db.close()

def create_booking_event(
    client,
    event_id,
    event_type,
    room_number="901",
    occurred_at="2026-12-14T10:00:00Z",
    guest_name="Test Guest",
):
    return client.post(
        "/api/events/",
        json={
            "event_id": event_id,
            "event_type": event_type,
            "room_number": room_number,
            "occurred_at": occurred_at,
            "guest_name": guest_name,
        },
    )


def test_duplicate_event_is_ignored_without_duplicate_task(
    client, seeded_data
):
    first = create_booking_event(
        client,
        "event-001",
        "checkout",
    )

    second = create_booking_event(
        client,
        "event-001",
        "checkout",
    )

    assert first.status_code == 200
    assert first.json()["duplicate"] is False

    assert second.status_code == 200
    assert second.json()["duplicate"] is True

    db = TestingSessionLocal()

    cleaning_tasks = db.query(Task).filter(
        Task.room_id == seeded_data["room_id"],
        Task.task_type == "cleaning",
    ).all()

    assert len(cleaning_tasks) == 1

    db.close()


def test_stale_event_does_not_overwrite_newer_room_state(
    client, seeded_data
):
    newer_event = create_booking_event(
        client,
        "event-newer",
        "checkin",
        occurred_at="2026-12-14T12:00:00Z",
        guest_name="New Guest",
    )

    older_event = create_booking_event(
        client,
        "event-older",
        "checkout",
        occurred_at="2026-12-14T11:00:00Z",
    )

    assert newer_event.status_code == 200
    assert newer_event.json()["event"]["processing_status"] == "accepted"

    assert older_event.status_code == 200
    assert older_event.json()["event"]["processing_status"] == "stale"

    room_response = client.get(
        f"/api/rooms/{seeded_data['room_id']}"
    )

    assert room_response.status_code == 200
    assert room_response.json()["status"] == "occupied"
    assert room_response.json()["guest_name"] == "New Guest"


def test_valid_checkout_event_creates_cleaning_task(
    client, seeded_data
):
    response = create_booking_event(
        client,
        "event-checkout",
        "checkout",
    )

    assert response.status_code == 200
    assert response.json()["event"]["processing_status"] == "accepted"

    room_response = client.get(
        f"/api/rooms/{seeded_data['room_id']}"
    )

    assert room_response.status_code == 200
    assert room_response.json()["status"] == "dirty"
    assert room_response.json()["guest_name"] is None

    db = TestingSessionLocal()

    cleaning_tasks = db.query(Task).filter(
        Task.room_id == seeded_data["room_id"],
        Task.task_type == "cleaning",
    ).all()

    assert len(cleaning_tasks) == 1

    db.close()


def test_unknown_room_event_is_rejected(
    client, seeded_data
):
    response = create_booking_event(
        client,
        "event-unknown-room",
        "checkin",
        room_number="999",
        guest_name="Unknown Guest",
    )

    assert response.status_code == 200
    assert response.json()["event"]["processing_status"] == "rejected"
    assert response.json()["event"]["room_id"] is None

    room_response = client.get(
        f"/api/rooms/{seeded_data['room_id']}"
    )

    assert room_response.status_code == 200
    assert room_response.json()["status"] == "occupied"
    assert room_response.json()["guest_name"] == "Test Guest"

def test_checkout_nonexistent_room_returns_404(client):
    response = client.patch("/api/rooms/99999/checkout")

    assert response.status_code == 404


def test_assign_unavailable_cleaner_returns_409(
    client, seeded_data
):
    db = TestingSessionLocal()

    cleaner = db.get(Cleaner, seeded_data["cleaner_id"])
    cleaner.is_available = False

    task = Task(
        room_id=seeded_data["room_id"],
        task_type="cleaning",
        description="Test cleaning task",
        status="pending",
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    task_id = task.id
    db.close()

    response = client.patch(
        f"/api/tasks/{task_id}/assign",
        json={"cleaner_id": seeded_data["cleaner_id"]},
    )

    assert response.status_code == 409


def test_assign_completed_task_returns_409(
    client, seeded_data
):
    db = TestingSessionLocal()

    task = Task(
        room_id=seeded_data["room_id"],
        task_type="cleaning",
        description="Already completed task",
        status="completed",
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    task_id = task.id
    db.close()

    response = client.patch(
        f"/api/tasks/{task_id}/assign",
        json={"cleaner_id": seeded_data["cleaner_id"]},
    )

    assert response.status_code == 409


def test_start_task_without_cleaner_returns_409(
    client, seeded_data
):
    db = TestingSessionLocal()

    task = Task(
        room_id=seeded_data["room_id"],
        task_type="cleaning",
        description="Unassigned cleaning task",
        status="pending",
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    task_id = task.id
    db.close()

    response = client.patch(
        f"/api/tasks/{task_id}/start"
    )

    assert response.status_code == 409


def test_complete_pending_task_returns_409(
    client, seeded_data
):
    db = TestingSessionLocal()

    task = Task(
        room_id=seeded_data["room_id"],
        task_type="cleaning",
        description="Pending cleaning task",
        status="pending",
        cleaner_id=seeded_data["cleaner_id"],
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    task_id = task.id
    db.close()

    response = client.patch(
        f"/api/tasks/{task_id}/complete"
    )

    assert response.status_code == 409


def test_invalid_guest_request_status_filter_returns_400(client):
    response = client.get(
        "/api/guest-requests/?status=invalid_status"
    )

    assert response.status_code == 400


def test_event_without_timezone_returns_422(client):
    response = client.post(
        "/api/events/",
        json={
            "event_id": "invalid-time-event",
            "event_type": "checkin",
            "room_number": "901",
            "occurred_at": "2026-12-14T10:00:00",
            "guest_name": "Test Guest",
        },
    )

    assert response.status_code == 422
