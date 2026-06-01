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
    return False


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


@router.get("/specialties", response_model=list[str])
def list_specialties(
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher, UserRole.student)),
):
    return GROUP_SPECIALTIES


@router.get("/curated", response_model=list[GroupResponse])
def list_curated_groups(
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    query = db.query(Group)
    if current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        filters = [Group.curator_user_id == current_user.id]
        if teacher and teacher.assigned_group_id:
            filters.append(Group.id == teacher.assigned_group_id)
        query = query.filter(or_(*filters))
    groups = query.order_by(Group.name).all()
    return [_group_response(db, group) for group in groups]


@router.get("", response_model=list[GroupResponse])
def list_groups(
    _: User = Depends(require_roles(UserRole.admin, UserRole.teacher, UserRole.student)),
    db: Session = Depends(get_db),
):
    groups = db.query(Group).order_by(Group.name).all()
    return [_group_response(db, group) for group in groups]


@router.get("/{group_id}/detail", response_model=GroupDetailResponse)
def group_detail(
    group_id: int,
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.teacher)),
    db: Session = Depends(get_db),
):
    group = db.query(Group).filter(Group.id == group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if not _can_view_group(current_user, group, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа к группе")

    base = _group_response(db, group)
    students = (
        db.query(Student)
        .options(joinedload(Student.user))
        .filter(Student.group_id == group_id)
        .order_by(Student.user_id)
        .all()
    )
    student_ids = [s.id for s in students]
    attendance_total = 0
    attendance_present = 0
    if student_ids:
        records = db.query(Attendance).filter(Attendance.student_id.in_(student_ids)).all()
        attendance_total = len(records)
        attendance_present = sum(
            1 for r in records if r.status in (AttendanceStatus.present, AttendanceStatus.late)
        )

    return GroupDetailResponse(
        **base.model_dump(),
        students=[_student_response(s) for s in students],
        attendance_total=attendance_total,
        attendance_present=attendance_present,
    )


@router.post("", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: GroupCreate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    _validate_group_fields(payload.name, payload.specialty)

    if payload.curator_user_id is not None:
        curator = db.query(User).filter(User.id == payload.curator_user_id).first()
        if curator is None or curator.role != UserRole.teacher:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Curator must be a teacher")

    group = Group(**payload.model_dump())
    db.add(group)
    db.commit()
    db.refresh(group)
    return _group_response(db, group)


@router.put("/{group_id}", response_model=GroupResponse)
def update_group(
    group_id: int,
    payload: GroupUpdate,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    group = db.query(Group).filter(Group.id == group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")

    data = payload.model_dump(exclude_unset=True)
    name = data.get("name", group.name)
    specialty = data.get("specialty", group.specialty)
    if "name" in data or "specialty" in data:
        _validate_group_fields(name, specialty)

    if "curator_user_id" in data and data["curator_user_id"] is not None:
        curator = db.query(User).filter(User.id == data["curator_user_id"]).first()
        if curator is None or curator.role != UserRole.teacher:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Curator must be a teacher")

    for key, value in data.items():
        setattr(group, key, value)
    db.commit()
    db.refresh(group)
    return _group_response(db, group)


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(
    group_id: int,
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    group = db.query(Group).filter(Group.id == group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if db.query(Student).filter(Student.group_id == group_id).count() > 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Group has students")
    db.delete(group)
    db.commit()
