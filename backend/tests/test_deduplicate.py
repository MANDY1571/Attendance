"""Тесты дедупликации данных."""
from app.models import Group, ScheduleEntry, Student
from app.services.deduplicate import run_deduplication
from tests.utils import login


def test_merge_duplicate_groups(api_client):
    from app.database import SessionLocal

    token = login(api_client, "admin@imsit.ru", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    first = api_client.post(
        "/groups",
        json={"name": "DEDUP-TEST", "year": 2026, "specialty": "Test"},
        headers=headers,
    )
    second = api_client.post(
        "/groups",
        json={"name": "dedup-test", "year": 2026, "specialty": "Test"},
        headers=headers,
    )
    assert first.status_code == 201
    assert second.status_code == 201

    db = SessionLocal()
    try:
        report = run_deduplication(db)
        assert report.groups_deleted >= 1
        remaining = db.query(Group).filter(Group.name.ilike("dedup-test")).count()
        assert remaining == 1
    finally:
        db.close()


def test_deduplicate_schedule_entries(api_client):
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        group = db.query(Group).first()
        assert group is not None
        db.add_all(
            [
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Понедельник",
                    time_slot="08.00-09.30",
                    subject_name="Тестовая дисциплина",
                    lesson_type="М",
                ),
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Понедельник",
                    time_slot="08.00-09.30",
                    subject_name="Тестовая дисциплина",
                    lesson_type="М",
                ),
            ]
        )
        db.commit()
        before = (
            db.query(ScheduleEntry)
            .filter(
                ScheduleEntry.group_id == group.id,
                ScheduleEntry.subject_name == "Тестовая дисциплина",
            )
            .count()
        )
        assert before == 2

        report = run_deduplication(db)
        assert report.schedule_deleted >= 1
        after = (
            db.query(ScheduleEntry)
            .filter(
                ScheduleEntry.group_id == group.id,
                ScheduleEntry.subject_name == "Тестовая дисциплина",
            )
            .count()
        )
        assert after == 1
    finally:
        db.close()
