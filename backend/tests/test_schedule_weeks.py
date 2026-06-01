"""Тесты чередования занятий по учебным неделям."""
from app.database import SessionLocal
from app.models import Group, ScheduleEntry
from app.services.schedule_weeks import assign_week_numbers_to_entries, filter_entries_for_study_week


def test_filter_alternating_weeks():
    db = SessionLocal()
    try:
        group = Group(name="Тест-недели", year=2022, specialty="Тест")
        db.add(group)
        db.flush()

        db.add_all(
            [
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Среда",
                    time_slot="14.50-16.20",
                    week_number=1,
                    subject_name="Иностранный язык",
                ),
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Среда",
                    time_slot="14.50-16.20",
                    week_number=2,
                    subject_name="Предпринимательская деятельность",
                ),
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Среда",
                    time_slot="08.00-09.30",
                    week_number=1,
                    subject_name="Математика",
                ),
            ]
        )
        db.commit()

        entries = db.query(ScheduleEntry).filter(ScheduleEntry.group_id == group.id).all()

        week1 = filter_entries_for_study_week(entries, 1)
        subjects1 = {e.subject_name for e in week1}
        assert "Иностранный язык" in subjects1
        assert "Предпринимательская деятельность" not in subjects1
        assert "Математика" in subjects1

        week2 = filter_entries_for_study_week(entries, 2)
        subjects2 = {e.subject_name for e in week2}
        assert "Предпринимательская деятельность" in subjects2
        assert "Иностранный язык" not in subjects2
        assert "Математика" in subjects2
    finally:
        db.close()


def test_assign_week_numbers_by_insert_order():
    db = SessionLocal()
    try:
        group = Group(name="Тест-порядок", year=2022, specialty="Тест")
        db.add(group)
        db.flush()

        db.add_all(
            [
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Понедельник",
                    time_slot="10.00-11.30",
                    week_number=1,
                    subject_name="Первое",
                ),
                ScheduleEntry(
                    group_id=group.id,
                    weekday="Понедельник",
                    time_slot="10.00-11.30",
                    week_number=1,
                    subject_name="Второе",
                ),
            ]
        )
        db.commit()

        updated = assign_week_numbers_to_entries(db)
        assert updated >= 1

        entries = (
            db.query(ScheduleEntry)
            .filter(ScheduleEntry.group_id == group.id)
            .order_by(ScheduleEntry.id)
            .all()
        )
        assert entries[0].week_number == 1
        assert entries[1].week_number == 2
    finally:
        db.close()
