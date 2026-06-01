from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import User, UserRole
from app.schemas import AttendanceBulkRequest, AttendanceResponse, AttendanceStatsResponse
from app.services.attendance import get_attendance_stats, mark_attendance_bulk, query_attendance

router = APIRouter(prefix="/attendance", tags=["attendance"])


@router.get("", response_model=list[AttendanceResponse])
def list_attendance(
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return query_attendance(
        db,
        current_user,
        group_id=group_id,
        discipline_id=discipline_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )


@router.get("/stats", response_model=AttendanceStatsResponse)
def attendance_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_attendance_stats(db, current_user)


@router.post("/mark-bulk", response_model=list[AttendanceResponse])
def mark_bulk(
    payload: AttendanceBulkRequest,
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    return mark_attendance_bulk(db, payload, current_user)
