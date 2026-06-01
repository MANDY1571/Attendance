"""Standard room pools for lecture and practice classes."""
from __future__ import annotations

import hashlib
import re

LECTURE_ROOMS = [f"1-{n}" for n in range(303, 310)]  # 303–309
PRACTICE_ROOMS = [f"1-{n}" for n in range(110, 132)]  # 110–131


def _is_lecture(lesson_type: str | None, subject_name: str) -> bool:
    lt = (lesson_type or "").upper().replace('"', "").strip()
    # В файле расписания: м./л. — лекции, пр./п. — практики
    if lt in ("М", "M", "Л", "ЛЕК", "ЛЕКЦИЯ"):
        return True
    if lt in ("ПР", "PR", "П", "ПРАКТИКА", "ЛАБ"):
        return False

    lower = subject_name.strip().lower()
    if lower.startswith(("м.", "м ", "л.", "л ", "лек.", "лек ")):
        return True
    if lower.startswith(("пр.", "пр ", 'пр."', "п.", "п ")):
        return False
    return False


def assign_standard_room(
    lesson_type: str | None,
    subject_name: str,
    group_name: str,
    weekday: str,
    time_slot: str,
) -> str:
    lecture = _is_lecture(lesson_type, subject_name)
    pool = LECTURE_ROOMS if lecture else PRACTICE_ROOMS
    key = f"{group_name}|{weekday}|{time_slot}|{subject_name}|{lesson_type or ''}"
    digest = int(hashlib.md5(key.encode("utf-8")).hexdigest(), 16)
    return pool[digest % len(pool)]


def normalize_lesson_type(lesson_type: str | None, subject_name: str) -> str | None:
    if lesson_type:
        lt = lesson_type.upper().replace('"', "").strip()
        if lt in ("М", "M"):
            return "М"
        if lt.startswith("ПР") or lt == "П":
            return "ПР"
        if lt == "Л":
            return "Л"
        return lt

    lower = subject_name.strip().lower()
    if lower.startswith(("м.", "м ")):
        return "М"
    if lower.startswith(("л.", "л ")):
        return "Л"
    if lower.startswith(("пр.", "пр ", 'пр."')):
        return "ПР"
    return None


def strip_room_from_teacher_info(teacher_info: str | None) -> str | None:
    if not teacher_info:
        return None
    cleaned = re.sub(r"\s{2,}[\d\-/а-яА-Яa-zA-Z]+$", "", teacher_info).strip()
    return cleaned or teacher_info
