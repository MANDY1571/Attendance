from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Discipline, Group, Teacher, User, UserRole
from app.schemas import TeacherAssignGroupRequest, TeacherCreate, TeacherResponse, TeacherUpdate
from app.security import hash_password

router = APIRouter(prefix="/teachers", tags=["teachers"])


def _sync_group_curator(
    db: Session,
    teacher: Teacher,
    previous_group_id: int | None,
    new_group_id: int | None,
) -> None:
    if previous_group_id and previous_group_id != new_group_id:
        previous = db.query(Group).filter(Group.id == previous_group_id).first()
        if previous and previous.curator_user_id == teacher.user_id:
            previous.curator_user_id = None

    if new_group_id is not None:
        group = db.query(Group).filter(Group.id == new_group_id).first()
        if group is not None:
            group.curator_user_id = teacher.user_id


def _teacher_response(db: Session, teacher: Teacher) -> TeacherResponse:
    group_name = None
    if teacher.assigned_group_id:
        group = db.query(Group).filter(Group.id == teacher.assigned_group_id).first()
        group_name = group.name if group else None
    return TeacherResponse(
        id=teacher.id,
        user_id=teacher.user_id,
        full_name=teacher.user.full_name,
        email=teacher.user.email,
        phone=teacher.phone,
        specialization=teacher.specialization,
        assigned_group_id=teacher.assigned_group_id,
        assigned_group_name=group_name,
    )


@router.get("/me", response_model=TeacherResponse)
def my_teacher_profile(
    current_user: User = Depends(require_roles(UserRole.teacher)),
    db: Session = Depends(get_db),
):
    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher profile not found")
    return _teacher_response(db, teacher)


@router.patch("/me/group", response_model=TeacherResponse)
def assign_my_group(
    payload: TeacherAssignGroupRequest,
    current_user: User = Depends(require_roles(UserRole.teacher)),
    db: Session = Depends(get_db),
):
    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher profile not found")

    if payload.group_id is not None:
        group = db.query(Group).filter(Group.id == payload.group_id).first()
        if group is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")

    previous_group_id = teacher.assigned_group_id
    teacher.assigned_group_id = payload.group_id
    _sync_group_curator(db, teacher, previous_group_id, payload.group_id)
    db.commit()
    db.refresh(teacher)
    return _teacher_response(db, teacher)


@router.get("", response_model=list[TeacherResponse])
def list_teachers(
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    teachers = db.query(Teacher).all()
    return [_teacher_response(db, teacher) for teacher in teachers]


@router.post("", response_model=TeacherResponse, status_code=status.HTTP_201_CREATED)
def create_teacher(
    payload: TeacherCreate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.teacher,
    )
    db.add(user)
    db.flush()

    teacher = Teacher(
        user_id=user.id,
        phone=payload.phone,
        specialization=payload.specialization,
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)
    return _teacher_response(db, teacher)


@router.put("/{teacher_id}", response_model=TeacherResponse)
def update_teacher(
    teacher_id: int,
    payload: TeacherUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")

    if current_user.role == UserRole.teacher and teacher.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")
    if current_user.role not in {UserRole.admin, UserRole.teacher}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")

    if payload.full_name is not None:
        teacher.user.full_name = payload.full_name
    if payload.email is not None:
        teacher.user.email = payload.email
    if payload.phone is not None:
        teacher.phone = payload.phone
    if payload.specialization is not None:
        teacher.specialization = payload.specialization
    if payload.assigned_group_id is not None and current_user.role == UserRole.admin:
        if payload.assigned_group_id:
            group = db.query(Group).filter(Group.id == payload.assigned_group_id).first()
            if group is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
        teacher.assigned_group_id = payload.assigned_group_id

    db.commit()
    db.refresh(teacher)
    return _teacher_response(db, teacher)


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_teacher(
    teacher_id: int,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    if db.query(Discipline).filter(Discipline.teacher_id == teacher_id).count() > 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Teacher has disciplines")

    user = teacher.user
    db.delete(teacher)
    db.delete(user)
    db.commit()
