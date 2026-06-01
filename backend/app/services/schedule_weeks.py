"""Чередование занятий по неделям (1/2) в одном временном слоте."""
from __future__ import annotations

from collections import defaultdict

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.models import ScheduleEntry
from app.services.weekdays import normalize_weekday


def ensure_schedule_week_column(engine: Engine) -> None:
    insp = inspect(engine)
    if "schedule_entries" not in insp.get_table_names():
        return
    columns = {column["name"] for column in insp.get_columns("schedule_entries")}
    if "week_number" in columns:
        return
    with engine.begin() as conn:
        conn.execute(
            text(
                "ALTER TABLE schedule_entries "
                "ADD COLUMN week_number INTEGER NOT NULL DEFAULT 1"
            )
        )


def ensure_schedule_weeks(db: Session) -> int:
    ensure_schedule_week_column(db.get_bind())
    return assign_week_numbers_to_entries(db)


def assign_week_numbers_to_entries(db: Session) -> int:
    """Пронумеровать занятия в одном слоте: 1-я строка — неделя 1, 2-я — неделя 2."""
    entries = db.query(ScheduleEntry).order_by(ScheduleEntry.id).all()
    updated = 0
    buckets: dict[tuple[int, str, str], list[ScheduleEntry]] = defaultdict(list)

    for entry in entries:
        day = normalize_weekday(entry.weekday)
        key = (entry.group_id, day, entry.time_slot.strip())
        buckets[key].append(entry)

    for bucket in buckets.values():
        bucket.sort(key=lambda e: e.id)
        for index, entry in enumerate(bucket, start=1):
            week = min(index, 2)
            if entry.week_number != week:
                entry.week_number = week
                entry.weekday = normalize_weekday(entry.weekday)
                updated += 1

    if updated:
        db.commit()
    return updated


def filter_entries_for_study_week(entries: list[ScheduleEntry], study_week: int) -> list[ScheduleEntry]:
    """Неделя 1/2: чередующиеся пары; одиночные занятия — на обе недели."""
    if study_week not in (1, 2):
        study_week = 1

    by_slot: dict[tuple[str, str], list[ScheduleEntry]] = defaultdict(list)
    for entry in entries:
        day = normalize_weekday(entry.weekday)
        by_slot[(day, entry.time_slot.strip())].append(entry)

    result: list[ScheduleEntry] = []
    for slot_entries in by_slot.values():
        slot_entries.sort(key=lambda e: (e.week_number, e.id))
        weeks = {e.week_number for e in slot_entries}

        if len(weeks) == 1:
            result.append(slot_entries[0])
            continue

        match = next((e for e in slot_entries if e.week_number == study_week), None)
        if match:
            result.append(match)

    return result
