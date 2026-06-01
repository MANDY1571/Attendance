from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Group, Student, User, UserRole
from app.schemas import ForgotPasswordRequest, GroupOptionResponse, LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.security import create_access_token, create_refresh_token, decode_token, hash_password, verify_password
from app.utils.validation import normalize_full_name

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/register-options", response_model=list[GroupOptionResponse])
def register_options(db: Session = Depends(get_db)):
    return db.query(Group).order_by(Group.name).all()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    full_name = normalize_full_name(payload.full_name)

    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Пользователь с таким email уже существует")

    group = db.query(Group).filter(Group.id == payload.group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Учебная группа не найдена")

    if db.query(Student).filter(Student.student_ticket == payload.student_ticket).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Номер студенческого билета уже занят")

    user = User(
        full_name=full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.student,
    )
    db.add(user)
    db.flush()

    student = Student(
        user_id=user.id,
        student_ticket=payload.student_ticket,
        group_id=payload.group_id,
    )
    db.add(student)
    db.commit()
    db.refresh(user)
    return user


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.student_ticket == payload.student_ticket.strip()).first()
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Студент с таким номером билета не найден",
        )

    user = db.query(User).filter(User.id == student.user_id, User.role == UserRole.student).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Учётная запись не найдена")

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Пароль успешно изменён"}


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email, User.is_active.is_(True)).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный email или пароль")

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(refresh_token: str, db: Session = Depends(get_db)):
    try:
        user_id = int(decode_token(refresh_token, "refresh"))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token") from exc

    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.post("/logout")
def logout(_: User = Depends(get_current_user)):
    return {"detail": "Logged out"}
