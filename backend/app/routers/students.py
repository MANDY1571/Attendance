from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Attendance, DisciplineGrade, Student, User, UserRole
from app.schemas import StudentCreate, StudentOverviewResponse, StudentResponse, StudentUpdate
from app.security import hash_password
from app.services.student_overview import build_student_overview

router = APIRouter(prefix="/students", tags=["students"])


def _student_response(student: Student) -> StudentResponse:
    return StudentResponse(
        id=student.id,
        user_id=student.user_id,
        full_name=student.user.full_name,
        email=student.user.email,
        student_ticket=student.student_ticket,
        phone=student.phone,
        group_id=student.group_id,
    )


@router.get("/me/overview", response_model=StudentOverviewResponse)
def student_overview(
    current_user: User = Depends(require_roles(UserRole.student)),
    db: Session = Depends(get_db),
):
    student = (
        db.query(Student)
        .options(joinedload(Student.user), joinedload(Student.group))
        .filter(Student.user_id == current_user.id)
        .first()
    )
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found")
    return build_student_overview(db, student, current_user)


@router.get("", response_model=list[StudentResponse])
def list_students(
    group_id: int | None = None,
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    query = db.query(Student)
    if group_id is not None:
        query = query.filter(Student.group_id == group_id)
    students = query.all()
    return [_student_response(student) for student in students]


@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.student,
    )
    db.add(user)
    db.flush()

    student = Student(
        user_id=user.id,
        student_ticket=payload.student_ticket,
        phone=payload.phone,
        group_id=payload.group_id,
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return _student_response(student)


@router.put("/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    if payload.full_name is not None:
        student.user.full_name = payload.full_name
    if payload.email is not None:
        student.user.email = payload.email
    if payload.student_ticket is not None:
        student.student_ticket = payload.student_ticket
    if payload.phone is not None:
        student.phone = payload.phone
    if payload.group_id is not None:
        student.group_id = payload.group_id

    db.commit()
    db.refresh(student)
    return _student_response(student)


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    db.query(Attendance).filter(Attendance.student_id == student_id).delete()
    db.query(DisciplineGrade).filter(DisciplineGrade.student_id == student_id).delete()
    user = student.user
    db.delete(student)
    db.delete(user)
    db.commit()
