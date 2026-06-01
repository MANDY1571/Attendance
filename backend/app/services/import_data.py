"""Import students, disciplines, and schedule from files."""
from __future__ import annotations

import csv
import hashlib
import io
import re
from pathlib import Path

import openpyxl
from sqlalchemy.orm import Session

from app.models import Discipline, Group, ScheduleEntry, Student, Teacher, User, UserRole
from app.security import hash_password
from app.services.room_assignment import assign_standard_room, normalize_lesson_type, strip_room_from_teacher_info
from app.services.weekdays import normalize_weekday
from app.services.schedule_parser import (
    group_meta,
    normalize_subject_name,
    parse_schedule_workbook,
)
from app.constants import DEFAULT_DISCIPLINES

DEFAULT_STUDENT_PASSWORD = "student123"
DEFAULT_SCHEDULE_PATH = Path(__file__).resolve().parents[2] / "data" / "schedule_ofo_spo.xlsx"

SUBJECT_CODE_ALIASES = {
    "поддержка и тестирование программных модулей": "PMOT-01",
    "системное программирование": "SYSPROG-01",
    "разработка программных модулей": "DEVMOD-01",
    "иностранный язык в профессиональной деятельности": "ENGPROF-01",
    "правовое обеспечение профессиональной деятельности": "LAWPROF-01",
    "физическая культура": "PE-01",
    "индивидуальные средства разработки программного обеспечения": "ISRPO-01",
    "индивидуальные средства разработки программного обеспечения (исрпо)": "ISRPO-01",
}

ISIP_07_STUDENTS = [
    "Атамас Максим Дмитриевич",
    "Васильченко Никита Вячеславович",
    "Волков Иван Максимович",
    "Гафуров Амир Азизович",
    "Гафуров Тимур Азизович",
    "Градов Родион Артурович",
    "Грозь Руслан Евгеньевич",
    "Десятник Никита Юрьевич",
    "Кокоева Виктория Георгиевна",
    "Кочесок Аскер Аркадьевич",
    "Кулагин Александр Максимович",
    "Логвинов Станислав Аркадьевич",
    "Максименко Анатолий Эдуардович",
    "Павлишина Эвелина Витальевна",
    "Полубоярских Артем Николаевич",
    "Прокофьев Даниил Викторович",
    "Салтысек Мария Сергеевна",
    "Сераева Елизавета Олеговна",
    "Сокирко Артём Викторович",
    "Сологубов Игорь Денисович",
    "Стешенко Даниил Анатольевич",
    "Таран Иван Андреевич",
    "Фисенко Михаил Евгеньевич",
    "Шпаков Владислав Олегович",
    "Якименко Кирилл Сергеевич",
]

GROUP_ISIP_07 = "22-СПО-ИСИП-07"


class ImportStats:
    def __init__(self) -> None:
        self.created = 0
        self.skipped = 0
        self.errors: list[str] = []

    def to_dict(self) -> dict:
        return {"created": self.created, "skipped": self.skipped, "errors": self.errors}


def _get_or_create_group(db: Session, name: str) -> Group:
    group = db.query(Group).filter(Group.name == name).first()
    if group:
        return group
    year, specialty = group_meta(name)
    group = Group(name=name, year=year, specialty=specialty)
    db.add(group)
    db.flush()
    return group


def _default_teacher_id(db: Session) -> int:
    teacher = db.query(Teacher).first()
    if teacher is None:
        raise ValueError("В системе нет преподавателя для привязки дисциплин")
    return teacher.id


def _discipline_code_for_name(name: str, existing_codes: set[str]) -> str:
    norm = normalize_subject_name(name).lower()
    if norm in SUBJECT_CODE_ALIASES:
        code = SUBJECT_CODE_ALIASES[norm]
        if code not in existing_codes:
            return code
    digest = hashlib.md5(norm.encode("utf-8")).hexdigest()[:8].upper()
    code = f"SCH-{digest}"
    n = 1
    base = code
    while code in existing_codes:
        code = f"{base}-{n}"
        n += 1
    return code


def ensure_discipline_from_schedule_name(db: Session, subject_name: str) -> tuple[Discipline | None, bool]:
    norm = normalize_subject_name(subject_name)
    if not norm:
        return None, False

    existing = db.query(Discipline).all()
    for d in existing:
        if normalize_subject_name(d.name).lower() == norm.lower():
            return d, False
        if d.name.lower() == norm.lower():
            return d, False

    for code, name, _hours in DEFAULT_DISCIPLINES:
        if name.lower() == norm.lower() or norm.lower() in name.lower():
            found = db.query(Discipline).filter(Discipline.code == code).first()
            if found:
                return found, False

    codes = {c for (c,) in db.query(Discipline.code).all()}
    teacher_id = _default_teacher_id(db)
    discipline = Discipline(
        name=norm,
        code=_discipline_code_for_name(norm, codes),
        hours=72,
        teacher_id=teacher_id,
    )
    db.add(discipline)
    db.flush()
    return discipline, True


def ensure_disciplines_from_schedule(db: Session, subject_names: set[str]) -> int:
    created = 0
    for name in sorted(subject_names):
        _discipline, is_new = ensure_discipline_from_schedule_name(db, name)
        if is_new:
            created += 1
    db.commit()
    return created


def _rows_from_upload(content: bytes, filename: str) -> list[dict[str, str]]:
    lower = filename.lower()
    if lower.endswith(".csv"):
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        return [{k.strip(): (v or "").strip() for k, v in row.items() if k} for row in reader]

    if lower.endswith((".xlsx", ".xls")):
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
        ws = wb.active
        rows = list(ws.iter_rows(values_only=True))
        wb.close()
        if not rows:
            return []
        headers = [str(h).strip().lower() if h else "" for h in rows[0]]
        result = []
        for row in rows[1:]:
            if not any(row):
                continue
            item = {}
            for i, h in enumerate(headers):
                if not h:
                    continue
                val = row[i] if i < len(row) else None
                item[h] = str(val).strip() if val is not None else ""
            result.append(item)
        return result

    raise ValueError("Поддерживаются файлы .csv и .xlsx")


def _student_full_name(row: dict[str, str]) -> str:
    if row.get("full_name") or row.get("фио"):
        return row.get("full_name") or row.get("фио") or ""
    parts = [
        row.get("surname") or row.get("фамилия") or "",
        row.get("name") or row.get("имя") or "",
        row.get("patronymic") or row.get("отчество") or "",
    ]
    return " ".join(p for p in parts if p).strip()


def import_students_file(db: Session, content: bytes, filename: str) -> dict:
    stats = ImportStats()
    rows = _rows_from_upload(content, filename)

    for idx, row in enumerate(rows, start=2):
        full_name = _student_full_name(row)
        group_name = row.get("group_name") or row.get("группа") or row.get("group") or ""
        ticket = row.get("student_ticket") or row.get("билет") or row.get("ticket") or ""
        email = row.get("email") or row.get("почта") or ""
        phone = row.get("phone") or row.get("телефон") or None
        password = row.get("password") or row.get("пароль") or DEFAULT_STUDENT_PASSWORD

        if not full_name or not group_name or not ticket:
            stats.errors.append(f"Строка {idx}: нужны ФИО, группа и номер билета")
            continue

        if db.query(Student).filter(Student.student_ticket == ticket).first():
            stats.skipped += 1
            continue

        if not email:
            safe = re.sub(r"[^a-z0-9]", "", ticket.lower())[:40] or f"row{idx}"
            email = f"{safe}@student.imsit.ru"

        if db.query(User).filter(User.email == email).first():
            stats.errors.append(f"Строка {idx}: email {email} уже занят")
            continue

        group = _get_or_create_group(db, group_name)
        user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.student,
        )
        db.add(user)
        db.flush()
        db.add(
            Student(
                user_id=user.id,
                student_ticket=ticket,
                phone=phone or None,
                group_id=group.id,
            )
        )
        stats.created += 1

    db.commit()
    return stats.to_dict()


def import_disciplines_file(db: Session, content: bytes, filename: str) -> dict:
    stats = ImportStats()
    rows = _rows_from_upload(content, filename)
    teacher_id = _default_teacher_id(db)

    for idx, row in enumerate(rows, start=2):
        name = row.get("name") or row.get("название") or row.get("дисциплина") or ""
        code = row.get("code") or row.get("код") or ""
        hours_raw = row.get("hours") or row.get("часы") or "72"
        if not name:
            stats.errors.append(f"Строка {idx}: не указано название")
            continue
        try:
            hours = int(hours_raw)
        except ValueError:
            stats.errors.append(f"Строка {idx}: неверное число часов")
            continue

        if not code:
            codes = {c for (c,) in db.query(Discipline.code).all()}
            code = _discipline_code_for_name(name, codes)

        if db.query(Discipline).filter(Discipline.code == code).first():
            stats.skipped += 1
            continue

        db.add(Discipline(name=name, code=code, hours=hours, teacher_id=teacher_id))
        stats.created += 1

    db.commit()
    return stats.to_dict()


def import_schedule_file(db: Session, path: Path, *, replace: bool = False) -> dict:
    stats = ImportStats()
    if not path.exists():
        stats.errors.append(f"Файл не найден: {path}")
        return stats.to_dict()

    group_names, cells = parse_schedule_workbook(path)
    if not cells:
        stats.errors.append("Расписание не распознано")
        return stats.to_dict()

    group_map: dict[str, Group] = {}
    groups_created = 0
    for name in group_names:
        existed = db.query(Group).filter(Group.name == name).first()
        group_map[name] = _get_or_create_group(db, name)
        if not existed:
            groups_created += 1

    if replace:
        db.query(ScheduleEntry).delete()
    elif db.query(ScheduleEntry).first():
        stats.skipped = len(cells)
        stats.errors.append("Расписание уже загружено. Используйте replace=true для перезаписи")
        db.commit()
        return stats.to_dict()

    subjects: set[str] = set()
    for cell in cells:
        group = group_map[cell.group_name]
        db.add(
            ScheduleEntry(
                group_id=group.id,
                weekday=cell.weekday,
                time_slot=cell.time_slot,
                week_number=cell.week_number,
                lesson_type=cell.lesson_type,
                subject_name=cell.subject_name,
                teacher_info=cell.teacher_info,
                room=cell.room,
                cell_text=cell.cell_text,
            )
        )
        subjects.add(cell.subject_name)

    db.commit()
    new_disc = ensure_disciplines_from_schedule(db, subjects)
    from app.services.deduplicate import DedupeReport, deduplicate_schedule, merge_duplicate_groups

    dedupe_report = DedupeReport()
    merge_duplicate_groups(db, dedupe_report)
    deduplicate_schedule(db, dedupe_report)
    db.commit()
    return {
        "created": len(cells),
        "skipped": 0,
        "errors": stats.errors,
        "groups_total": len(group_names),
        "groups_created": groups_created,
        "disciplines_added": new_disc,
    }


def ensure_isip_07_students(db: Session) -> dict:
    stats = ImportStats()
    group = _get_or_create_group(db, GROUP_ISIP_07)

    for index, full_name in enumerate(ISIP_07_STUDENTS, start=1):
        ticket = f"22-ISIP07-{index:03d}"
        if db.query(Student).filter(Student.student_ticket == ticket).first():
            stats.skipped += 1
            continue

        email = f"isip07-{index:03d}@student.imsit.ru"
        if db.query(User).filter(User.email == email).first():
            stats.skipped += 1
            continue

        user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(DEFAULT_STUDENT_PASSWORD),
            role=UserRole.student,
        )
        db.add(user)
        db.flush()
        db.add(
            Student(
                user_id=user.id,
                student_ticket=ticket,
                phone=None,
                group_id=group.id,
            )
        )
        stats.created += 1

    db.commit()
    return stats.to_dict()


def ensure_default_schedule(db: Session) -> dict | None:
    from app.services.schedule_weeks import ensure_schedule_weeks

    if db.query(ScheduleEntry).first():
        ensure_schedule_weeks(db)
        ensure_schedule_rooms(db)
        return None
    if not DEFAULT_SCHEDULE_PATH.exists():
        return None
    result = import_schedule_file(db, DEFAULT_SCHEDULE_PATH, replace=False)
    ensure_schedule_weeks(db)
    ensure_schedule_rooms(db)
    return result


def ensure_schedule_rooms(db: Session) -> int:
    """Reassign rooms: lectures 303–309, practice 110–131."""
    entries = db.query(ScheduleEntry).all()
    if not entries:
        return 0
    group_names = {g.id: g.name for g in db.query(Group).all()}
    for entry in entries:
        group_name = group_names.get(entry.group_id, "")
        entry.weekday = normalize_weekday(entry.weekday)
        lt = normalize_lesson_type(entry.lesson_type, entry.subject_name)
        entry.lesson_type = lt
        entry.room = assign_standard_room(
            lt, entry.subject_name, group_name, entry.weekday, entry.time_slot
        )
        if entry.teacher_info:
            entry.teacher_info = strip_room_from_teacher_info(entry.teacher_info)
    db.commit()
    return len(entries)
