"""Find and remove duplicate rows across main tables."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field

from sqlalchemy.orm import Session

from app.models import Attendance, AttendanceAudit, Discipline, DisciplineGrade, Group, ScheduleEntry, Student
from app.services.schedule_parser import normalize_subject_name
from app.services.weekdays import normalize_weekday


@dataclass
class DedupeReport:
    groups_merged: int = 0
    groups_deleted: int = 0
    schedule_deleted: int = 0
    disciplines_merged: int = 0
    disciplines_deleted: int = 0
    attendance_deleted: int = 0
    details: list[str] = field(default_factory=list)


def _schedule_key(entry: ScheduleEntry) -> tuple:
    return (
        entry.group_id,
        normalize_weekday(entry.weekday),
        entry.time_slot.strip(),
        getattr(entry, "week_number", 1) or 1,
        (entry.subject_name or "").strip().lower(),
    )


def merge_duplicate_groups(db: Session, report: DedupeReport) -> None:
    groups = db.query(Group).order_by(Group.id).all()
    by_name: dict[str, list[Group]] = defaultdict(list)
    for group in groups:
        by_name[group.name.strip().lower()].append(group)

    for name, items in by_name.items():
        if len(items) < 2:
            continue

        items.sort(key=lambda g: (-db.query(Student).filter(Student.group_id == g.id).count(), g.id))
        keeper, *duplicates = items
        report.groups_merged += len(duplicates)

        for dup in duplicates:
            student_count = db.query(Student).filter(Student.group_id == dup.id).count()
            db.query(Student).filter(Student.group_id == dup.id).update(
                {Student.group_id: keeper.id}, synchronize_session=False
            )
            db.query(Attendance).filter(Attendance.group_id == dup.id).update(
                {Attendance.group_id: keeper.id}, synchronize_session=False
            )
            db.query(ScheduleEntry).filter(ScheduleEntry.group_id == dup.id).update(
                {ScheduleEntry.group_id: keeper.id}, synchronize_session=False
            )
            db.delete(dup)
            report.groups_deleted += 1
            report.details.append(
                f"Группа «{keeper.name}»: объединена id={dup.id} → {keeper.id} (студентов перенесено: {student_count})"
            )

    db.flush()


def deduplicate_schedule(db: Session, report: DedupeReport) -> None:
    entries = db.query(ScheduleEntry).order_by(ScheduleEntry.id).all()
    buckets: dict[tuple, list[ScheduleEntry]] = defaultdict(list)

    for entry in entries:
        entry.weekday = normalize_weekday(entry.weekday)
        buckets[_schedule_key(entry)].append(entry)

    for key, bucket in buckets.items():
        if len(bucket) < 2:
            continue
        bucket.sort(key=lambda e: e.id)
        for duplicate in bucket[1:]:
            db.delete(duplicate)
            report.schedule_deleted += 1

    db.flush()


def merge_duplicate_disciplines(db: Session, report: DedupeReport) -> None:
    disciplines = db.query(Discipline).order_by(Discipline.id).all()
    by_name: dict[str, list[Discipline]] = defaultdict(list)
    for discipline in disciplines:
        by_name[normalize_subject_name(discipline.name).lower()].append(discipline)

    for _name, items in by_name.items():
        if len(items) < 2:
            continue

        items.sort(key=lambda d: (d.code.startswith("SCH-"), d.id))
        keeper, *duplicates = items
        keeper.name = normalize_subject_name(keeper.name)
        report.disciplines_merged += len(duplicates)

        for dup in duplicates:
            db.query(Attendance).filter(Attendance.discipline_id == dup.id).update(
                {Attendance.discipline_id: keeper.id}, synchronize_session=False
            )
            dup_grades = db.query(DisciplineGrade).filter(DisciplineGrade.discipline_id == dup.id).all()
            for grade in dup_grades:
                exists = (
                    db.query(DisciplineGrade)
                    .filter(
                        DisciplineGrade.student_id == grade.student_id,
                        DisciplineGrade.discipline_id == keeper.id,
                    )
                    .first()
                )
                if exists:
                    db.delete(grade)
                else:
                    grade.discipline_id = keeper.id
            db.delete(dup)
            report.disciplines_deleted += 1
            report.details.append(f"Дисциплина: {dup.code} → {keeper.code} ({keeper.name[:60]})")

    db.flush()


def deduplicate_attendance(db: Session, report: DedupeReport) -> None:
    records = db.query(Attendance).order_by(Attendance.id).all()
    buckets: dict[tuple, list[Attendance]] = defaultdict(list)

    for record in records:
        key = (record.student_id, record.discipline_id, record.class_date)
        buckets[key].append(record)

    for bucket in buckets.values():
        if len(bucket) < 2:
            continue
        bucket.sort(key=lambda r: r.id)
        for duplicate in bucket[1:]:
            db.query(AttendanceAudit).filter(AttendanceAudit.attendance_id == duplicate.id).delete(
                synchronize_session=False
            )
            db.delete(duplicate)
            report.attendance_deleted += 1

    db.flush()


def run_deduplication(db: Session) -> DedupeReport:
    report = DedupeReport()
    merge_duplicate_groups(db, report)
    merge_duplicate_disciplines(db, report)
    deduplicate_schedule(db, report)
    deduplicate_attendance(db, report)
    db.commit()
    return report
