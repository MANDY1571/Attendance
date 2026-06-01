from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models import Discipline, DisciplineGrade, Student, Teacher, User, UserRole
from app.schemas import GradeResponse, GradeUpsertRequest


def _to_grade_response(record: DisciplineGrade) -> GradeResponse:
    return GradeResponse(
        id=record.id,
        student_id=record.student_id,
        student_name=record.student.user.full_name,
        discipline_id=record.discipline_id,
        discipline_name=record.discipline.name,
        grade=record.grade,
        note=record.note,
        updated_at=record.updated_at,
    )


def upsert_grade_internal(
    db: Session,
    *,
    student_id: int,
    discipline_id: int,
    grade: int,
    note: str | None,
    updated_by: int,
) -> DisciplineGrade:
    existing = (
        db.query(DisciplineGrade)
        .filter(
            DisciplineGrade.student_id == student_id,
            DisciplineGrade.discipline_id == discipline_id,
        )
        .first()
    )

    if existing:
        existing.grade = grade
        existing.note = note
        existing.updated_by = updated_by
        existing.updated_at = datetime.utcnow()
        return existing

    record = DisciplineGrade(
        student_id=student_id,
        discipline_id=discipline_id,
        grade=grade,
        note=note,
        updated_by=updated_by,
    )
    db.add(record)
    db.flush()
    return record


def query_grades(
    db: Session,
    current_user: User,
    *,
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
) -> list[GradeResponse]:
    query = db.query(DisciplineGrade).options(
        joinedload(DisciplineGrade.student).joinedload(Student.user),
        joinedload(DisciplineGrade.discipline),
    )

    if current_user.role == UserRole.student:
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if student is None:
            return []
        query = query.filter(DisciplineGrade.student_id == student.id)
    elif current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        if teacher is None:
            return []
        discipline_ids = [d.id for d in db.query(Discipline).filter(Discipline.teacher_id == teacher.id).all()]
        if not discipline_ids:
            return []
        query = query.filter(DisciplineGrade.discipline_id.in_(discipline_ids))

    if student_id is not None:
        if current_user.role == UserRole.student:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot filter by other students")
        query = query.filter(DisciplineGrade.student_id == student_id)
    if discipline_id is not None:
        query = query.filter(DisciplineGrade.discipline_id == discipline_id)
    if group_id is not None:
        student_ids = [s.id for s in db.query(Student).filter(Student.group_id == group_id).all()]
        query = query.filter(DisciplineGrade.student_id.in_(student_ids))

    records = query.order_by(DisciplineGrade.discipline_id, DisciplineGrade.student_id).all()
    return [_to_grade_response(record) for record in records]


def upsert_grade(db: Session, payload: GradeUpsertRequest, current_user: User) -> GradeResponse:
    if current_user.role not in {UserRole.admin, UserRole.teacher}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed")

    student = db.query(Student).filter(Student.id == payload.student_id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    discipline = db.query(Discipline).filter(Discipline.id == payload.discipline_id).first()
    if discipline is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discipline not found")

    if current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        if teacher is None or discipline.teacher_id != teacher.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot set grade for this discipline")

    record = upsert_grade_internal(
        db,
        student_id=payload.student_id,
        discipline_id=payload.discipline_id,
        grade=payload.grade,
        note=payload.note,
        updated_by=current_user.id,
    )

    db.commit()
    record = (
        db.query(DisciplineGrade)
        .options(
            joinedload(DisciplineGrade.student).joinedload(Student.user),
            joinedload(DisciplineGrade.discipline),
        )
        .filter(DisciplineGrade.id == record.id)
        .one()
    )
    return _to_grade_response(record)
