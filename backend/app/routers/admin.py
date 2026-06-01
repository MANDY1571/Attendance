from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models import Attendance, Discipline, Group, Student, Teacher, User, UserRole
from app.schemas import AdminStatsResponse

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStatsResponse)
def admin_stats(
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    return AdminStatsResponse(
        students=db.query(Student).count(),
        teachers=db.query(Teacher).count(),
        groups=db.query(Group).count(),
        disciplines=db.query(Discipline).count(),
        attendance_records=db.query(Attendance).count(),
    )
