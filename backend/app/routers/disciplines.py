from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models import Attendance, Discipline, Teacher, User, UserRole
from app.schemas import DisciplineCreate, DisciplineResponse, DisciplineUpdate

router = APIRouter(prefix="/disciplines", tags=["disciplines"])


@router.get("", response_model=list[DisciplineResponse])
def list_disciplines(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.teacher, UserRole.student)),
):
    query = db.query(Discipline)
    if current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        if teacher is None:
            return []
        query = query.filter(Discipline.teacher_id == teacher.id)
    return query.order_by(Discipline.name).all()


@router.post("", response_model=DisciplineResponse, status_code=status.HTTP_201_CREATED)
def create_discipline(
    payload: DisciplineCreate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    discipline = Discipline(**payload.model_dump())
    db.add(discipline)
    db.commit()
    db.refresh(discipline)
    return discipline


@router.put("/{discipline_id}", response_model=DisciplineResponse)
def update_discipline(
    discipline_id: int,
    payload: DisciplineUpdate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    discipline = db.query(Discipline).filter(Discipline.id == discipline_id).first()
    if discipline is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discipline not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(discipline, key, value)
    db.commit()
    db.refresh(discipline)
    return discipline


@router.delete("/{discipline_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_discipline(
    discipline_id: int,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    discipline = db.query(Discipline).filter(Discipline.id == discipline_id).first()
    if discipline is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discipline not found")
    db.query(Attendance).filter(Attendance.discipline_id == discipline_id).delete()
    db.delete(discipline)
    db.commit()
