"""Parse college schedule from the standard OFO SPO xlsx layout."""
from __future__ import annotations

import re
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

import openpyxl

from app.services.room_assignment import assign_standard_room, normalize_lesson_type, strip_room_from_teacher_info

from app.services.weekdays import normalize_weekday

LESSON_TYPE_PREFIXES = ("м.", "пр.", "л.", "п.", 'пр."', "м ", "пр ", "л ")


@dataclass
class ParsedScheduleCell:
    group_name: str
    weekday: str
    time_slot: str
    lesson_type: str | None
    subject_name: str
    teacher_info: str | None
    room: str | None
    cell_text: str
    week_number: int = 1


def _parse_cell_text(text: str) -> tuple[str | None, str, str | None, str | None]:
    lines = [ln.strip() for ln in str(text).splitlines() if ln.strip()]
    if not lines:
        return None, "", None, None

    first = lines[0]
    lesson_type = None
    subject = first
    lower = first.lower()
    for prefix in LESSON_TYPE_PREFIXES:
        if lower.startswith(prefix):
            lesson_type = prefix.rstrip(".").upper().replace('"', "")
            subject = first[len(prefix) :].strip()
            break

    teacher_info = None
    room = None
    if len(lines) > 1:
        detail = lines[1]
        teacher_info = detail
        room_match = re.search(r"\s{2,}(\S[\s\S]*)$", detail)
        if room_match:
            room = room_match.group(1).strip()
    return lesson_type, subject, teacher_info, room


def _group_specialty(name: str) -> str:
    upper = name.upper()
    if "ИСИП" in upper:
        return "Информационные системы и программирование"
    if "СИСА" in upper:
        return "Сетевые и системные администраторы"
    if "ОТЗИС" in upper or "ОТЗ" in upper:
        return "Организация таможенного контроля"
    if "ПНК" in upper:
        return "Право и организация социального обеспечения"
    if "ТВИ" in upper:
        return "Технология художественной обработки материалов"
    if "ГД" in upper:
        return "Гостиничный сервис"
    if "ДЭ" in upper or "ДН" in upper:
        return "Документационное обеспечение / делопроизводство"
    if "Р" in upper and "-Р-" in upper:
        return "Реклама"
    return "Среднее профессиональное образование"


def _group_year(name: str) -> int:
    match = re.match(r"(\d{2})-", name)
    if match:
        return 2000 + int(match.group(1))
    return 2022


def parse_schedule_workbook(path: Path) -> tuple[list[str], list[ParsedScheduleCell]]:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    wb.close()

    if len(rows) < 7:
        return [], []

    header = rows[5]
    group_names: list[str] = []
    group_col_indexes: list[int] = []
    for col_idx, value in enumerate(header):
        if col_idx < 2:
            continue
        if value and str(value).strip():
            group_names.append(str(value).strip())
            group_col_indexes.append(col_idx)

    cells: list[ParsedScheduleCell] = []
    current_weekday = "Понедельник"
    current_time = ""
    slot_week_counter: dict[tuple[str, str, str], int] = defaultdict(int)

    for row in rows[6:]:
        if not row:
            continue
        day_cell = row[0] if len(row) > 0 else None
        time_cell = row[1] if len(row) > 1 else None

        if day_cell and str(day_cell).strip():
            current_weekday = normalize_weekday(str(day_cell))
        if time_cell and str(time_cell).strip():
            current_time = str(time_cell).strip()

        if not current_time:
            continue

        for group_name, col_idx in zip(group_names, group_col_indexes):
            if col_idx >= len(row):
                continue
            raw = row[col_idx]
            if raw is None or not str(raw).strip():
                continue
            cell_text = str(raw).strip()
            lesson_type, subject_name, teacher_info, _room_from_file = _parse_cell_text(cell_text)
            if not subject_name:
                continue
            lesson_type = normalize_lesson_type(lesson_type, subject_name)
            teacher_info = strip_room_from_teacher_info(teacher_info)
            room = assign_standard_room(
                lesson_type, subject_name, group_name, current_weekday, current_time
            )
            slot_key = (group_name, current_weekday, current_time)
            slot_week_counter[slot_key] += 1
            week_number = min(slot_week_counter[slot_key], 2)
            cells.append(
                ParsedScheduleCell(
                    group_name=group_name,
                    weekday=current_weekday,
                    time_slot=current_time,
                    lesson_type=lesson_type,
                    subject_name=subject_name,
                    teacher_info=teacher_info,
                    room=room,
                    cell_text=cell_text,
                    week_number=week_number,
                )
            )

    return group_names, cells


def normalize_subject_name(name: str) -> str:
    """Strip lesson-type prefix, trailing punctuation and extra whitespace."""
    lesson_type, subject, _, _ = _parse_cell_text(name if "\n" not in name else name.split("\n")[0])
    _ = lesson_type
    subject = re.sub(r"\s+", " ", subject).strip()
    subject = re.sub(r"[.;,:]+$", "", subject).strip()
    return subject


def group_meta(name: str) -> tuple[int, str]:
    return _group_year(name), _group_specialty(name)
