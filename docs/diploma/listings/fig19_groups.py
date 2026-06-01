from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.constants import GROUP_SPECIALTIES
from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Attendance, AttendanceStatus, Group, Student, Teacher, User, UserRole
from app.schemas import GroupCreate, GroupDetailResponse, GroupResponse, GroupUpdate, StudentResponse

router = APIRouter(prefix="/groups", tags=["groups"])


def _validate_group_fields(name: str | None, specialty: str | None) -> None:
    if not name or not str(name).strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Укажите название группы")
    if not specialty or specialty not in GROUP_SPECIALTIES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Выберите специальность из списка")


def _group_response(db: Session, group: Group) -> GroupResponse:
    curator_name = None
    if group.curator_user_id:
        curator = db.query(User).filter(User.id == group.curator_user_id).first()
        curator_name = curator.full_name if curator else None
    students_count = db.query(Student).filter(Student.group_id == group.id).count()
    return GroupResponse(
        id=group.id,
        name=group.name,
        year=group.year,
        specialty=group.specialty,
        curator_user_id=group.curator_user_id,
        curator_name=curator_name,
        students_count=students_count,
    )


def _can_view_group(current_user: User, group: Group, db: Session) -> bool:
    if current_user.role == UserRole.admin:
        return True
    if current_user.role == UserRole.teacher:
        if group.curator_user_id == current_user.id:
            return True
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        return teacher is not None and teacher.assigned_group_id == group.id