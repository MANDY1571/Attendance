"""Weekday names and ordering (Monday → Sunday)."""
from __future__ import annotations

WEEKDAY_ORDER = [
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
    "Воскресенье",
]

WEEKDAY_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]

_ALIASES: dict[str, str] = {
    "пн": "Понедельник",
    "пон": "Понедельник",
    "понедельник": "Понедельник",
    "вт": "Вторник",
    "вторник": "Вторник",
    "ср": "Среда",
    "среда": "Среда",
    "чт": "Четверг",
    "четверг": "Четверг",
    "пт": "Пятница",
    "пятница": "Пятница",
    "сб": "Суббота",
    "суббота": "Суббота",
    "вс": "Воскресенье",
    "вск": "Воскресенье",
    "вскр": "Воскресенье",
    "воскресенье": "Воскресенье",
    "воскр": "Воскресенье",
}


def normalize_weekday(raw: str) -> str:
    if not raw or not str(raw).strip():
        return WEEKDAY_ORDER[0]
    cleaned = str(raw).strip().lower().replace(".", "").replace(" ", "")
    if cleaned in _ALIASES:
        return _ALIASES[cleaned]
    if len(cleaned) >= 2 and cleaned[:2] in _ALIASES:
        return _ALIASES[cleaned[:2]]
    if len(cleaned) >= 3 and cleaned[:3] in _ALIASES:
        return _ALIASES[cleaned[:3]]
    for canonical in WEEKDAY_ORDER:
        if cleaned == canonical.lower():
            return canonical
    return str(raw).strip()


def weekday_sort_key(day: str) -> int:
    normalized = normalize_weekday(day)
    try:
        return WEEKDAY_ORDER.index(normalized)
    except ValueError:
        return 99


def weekday_short_label(day: str) -> str:
    normalized = normalize_weekday(day)
    try:
        return WEEKDAY_SHORT[WEEKDAY_ORDER.index(normalized)]
    except ValueError:
        return day[:2] if day else "—"
