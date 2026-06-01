import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models import Group, ScheduleEntry, User, UserRole
from app.schemas import ScheduleDayResponse, ScheduleEntryResponse, ScheduleGroupResponse
from app.services.schedule_weeks import filter_entries_for_study_week
from app.services.weekdays import WEEKDAY_ORDER, normalize_weekday, weekday_short_label

router = APIRouter(prefix="/schedule", tags=["schedule"])


def _time_sort_key(slot: str) -> tuple[int, int]:
    match = re.search(r"(\d{1,2})[.:](\d{2})", slot or "")
    if match:
        return int(match.group(1)), int(match.group(2))
    return 99, 99


@router.get("/groups", response_model=list[ScheduleGroupResponse])
def schedule_groups(
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher, UserRole.student)),
    db: Session = Depends(get_db),
):
    group_ids = {gid for (gid,) in db.query(ScheduleEntry.group_id).distinct().all()}
    if not group_ids:
        return []
    groups = db.query(Group).filter(Group.id.in_(group_ids)).order_by(Group.name).all()
    return [ScheduleGroupResponse(id=g.id, name=g.name) for g in groups]


@router.get("", response_model=list[ScheduleDayResponse])
def group_schedule(
    group_id: int = Query(..., description="ID группы"),
    study_week: int = Query(1, ge=1, le=2, description="Учебная неделя (1 или 2)"),
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher, UserRole.student)),
    db: Session = Depends(get_db),
):
    group = db.query(Group).filter(Group.id == group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")

    entries = (
        db.query(ScheduleEntry)
        .filter(ScheduleEntry.group_id == group_id)
        .order_by(ScheduleEntry.id)
        .all()
    )
    if not entries:
        return []

    entries = filter_entries_for_study_week(entries, study_week)

    by_day: dict[str, list[ScheduleEntryResponse]] = {}
    for entry in entries:
        day_key = normalize_weekday(entry.weekday)
        by_day.setdefault(day_key, []).append(
            ScheduleEntryResponse(
                id=entry.id,
                time_slot=entry.time_slot,
                lesson_type=entry.lesson_type,
                subject_name=entry.subject_name,
                teacher_info=entry.teacher_info,
                room=entry.room,
            )
        )

    result = []
    for day in WEEKDAY_ORDER:
        if day not in by_day:
            continue
        lessons = sorted(by_day[day], key=lambda x: _time_sort_key(x.time_slot))
        result.append(
            ScheduleDayResponse(
                weekday=day,
                weekday_short=weekday_short_label(day),
                lessons=lessons,
            )
        )
    return result
