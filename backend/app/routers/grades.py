from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import User, UserRole
from app.schemas import GradeResponse, GradeUpsertRequest
from app.services.grades import query_grades, upsert_grade

router = APIRouter(prefix="/grades", tags=["grades"])


@router.get("", response_model=list[GradeResponse])
def list_grades(
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return query_grades(
        db,
        current_user,
        group_id=group_id,
        discipline_id=discipline_id,
        student_id=student_id,
    )


@router.put("", response_model=GradeResponse)
def set_grade(
    payload: GradeUpsertRequest,
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    return upsert_grade(db, payload, current_user)
