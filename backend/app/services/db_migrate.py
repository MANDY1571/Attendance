"""Lightweight schema updates for existing databases."""
from __future__ import annotations

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def _column_names(engine: Engine, table: str) -> set[str]:
    insp = inspect(engine)
    if table not in insp.get_table_names():
        return set()
    return {column["name"] for column in insp.get_columns(table)}


def ensure_teacher_assigned_group_column(engine: Engine) -> None:
    if "assigned_group_id" in _column_names(engine, "teachers"):
        return
    with engine.begin() as conn:
        conn.execute(
            text(
                "ALTER TABLE teachers "
                "ADD COLUMN assigned_group_id INTEGER REFERENCES groups(id)"
            )
        )


def ensure_user_avatar_column(engine: Engine) -> None:
    if "avatar_url" in _column_names(engine, "users"):
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500)"))


def ensure_grade_note_column(engine: Engine) -> None:
    if "discipline_grades" not in inspect(engine).get_table_names():
        return
    if "note" in _column_names(engine, "discipline_grades"):
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE discipline_grades ADD COLUMN note TEXT"))


def sync_curators_from_teacher_assignments(engine: Engine) -> None:
    """Backfill group.curator_user_id from teachers.assigned_group_id."""
    if "curator_user_id" not in _column_names(engine, "groups"):
        return
    if "assigned_group_id" not in _column_names(engine, "teachers"):
        return
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                UPDATE groups
                SET curator_user_id = (
                    SELECT t.user_id
                    FROM teachers t
                    WHERE t.assigned_group_id = groups.id
                    LIMIT 1
                )
                WHERE curator_user_id IS NULL
                  AND EXISTS (
                    SELECT 1 FROM teachers t WHERE t.assigned_group_id = groups.id
                  )
                """
            )
        )


def ensure_schema(engine: Engine) -> None:
    from app.services.schedule_weeks import ensure_schedule_week_column

    ensure_schedule_week_column(engine)
    ensure_teacher_assigned_group_column(engine)
    ensure_user_avatar_column(engine)
    ensure_grade_note_column(engine)
    sync_curators_from_teacher_assignments(engine)
