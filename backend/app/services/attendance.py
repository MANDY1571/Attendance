from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models import Attendance, AttendanceAudit, AttendanceStatus, Discipline, Student, Teacher, User, UserRole
from app.schemas import AttendanceBulkRequest, AttendanceResponse, AttendanceStatsResponse
from app.services.grades import upsert_grade_internal


def _validate_absence_reason(status_value: AttendanceStatus, reason: str | None) -> None:
    if status_value == AttendanceStatus.excused_absence and not reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reason is required for excused absence",
        )


def mark_attendance_bulk(db: Session, payload: AttendanceBulkRequest, current_user: User) -> list[AttendanceResponse]:
    if current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        if teacher is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher profile not found")
        discipline = db.query(Discipline).filter(Discipline.id == payload.discipline_id).first()
        if discipline is None or discipline.teacher_id != teacher.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot mark attendance for this discipline")

    students = db.query(Student).filter(Student.group_id == payload.group_id).all()
    student_ids = {student.id for student in students}
    if not student_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Group has no students")

    responses: list[AttendanceResponse] = []
    for item in payload.records:
        if item.student_id not in student_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Student {item.student_id} does not belong to group {payload.group_id}",
            )
        _validate_absence_reason(item.status, item.reason)

        existing = (
            db.query(Attendance)
            .filter(
                Attendance.student_id == item.student_id,
                Attendance.discipline_id == payload.discipline_id,
                Attendance.class_date == payload.class_date,
            )
            .first()
        )

        if existing:
            audit = AttendanceAudit(
                attendance_id=existing.id,
                changed_by=current_user.id,
                old_status=existing.status,
                new_status=item.status,
                old_reason=existing.reason,
                new_reason=item.reason,
            )
            existing.status = item.status
            existing.reason = item.reason
            existing.marked_by = current_user.id
            db.add(audit)
            record = existing
        else:
            record = Attendance(
                student_id=item.student_id,
                group_id=payload.group_id,
                discipline_id=payload.discipline_id,
                class_date=payload.class_date,
                status=item.status,
                reason=item.reason,
                marked_by=current_user.id,
            )
            db.add(record)
            db.flush()

        record = (
            db.query(Attendance)
            .options(
                joinedload(Attendance.student).joinedload(Student.user),
                joinedload(Attendance.group),
                joinedload(Attendance.discipline),
            )
            .filter(Attendance.id == record.id)
            .one()
        )
        responses.append(_to_attendance_response(record))

        if item.grade is not None:
            upsert_grade_internal(
                db,
                student_id=item.student_id,
                discipline_id=payload.discipline_id,
                grade=item.grade,
                note=item.grade_note,
                updated_by=current_user.id,
            )

    db.commit()
    return responses


def query_attendance(
    db: Session,
    current_user: User,
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[AttendanceResponse]:
    query = db.query(Attendance).options(
        joinedload(Attendance.student).joinedload(Student.user),
        joinedload(Attendance.group),
        joinedload(Attendance.discipline),
    )

    if current_user.role == UserRole.student:
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if student is None:
            return []
        query = query.filter(Attendance.student_id == student.id)
    elif current_user.role == UserRole.teacher:
        teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
        if teacher is None:
            return []
        discipline_ids = [d.id for d in db.query(Discipline).filter(Discipline.teacher_id == teacher.id).all()]
        query = query.filter(Attendance.discipline_id.in_(discipline_ids))

    if group_id is not None:
        query = query.filter(Attendance.group_id == group_id)
    if discipline_id is not None:
        query = query.filter(Attendance.discipline_id == discipline_id)
    if student_id is not None:
        if current_user.role == UserRole.student:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot filter by other students")
        query = query.filter(Attendance.student_id == student_id)
    if date_from is not None:
        query = query.filter(Attendance.class_date >= date_from)
    if date_to is not None:
        query = query.filter(Attendance.class_date <= date_to)

    records = query.order_by(Attendance.class_date.desc()).all()
    return [_to_attendance_response(record) for record in records]


def get_attendance_stats(db: Session, current_user: User) -> AttendanceStatsResponse:
    records = query_attendance(db, current_user)
    present = sum(1 for r in records if r.status == AttendanceStatus.present)
    late = sum(1 for r in records if r.status == AttendanceStatus.late)
    excused = sum(1 for r in records if r.status == AttendanceStatus.excused_absence)
    unexcused = sum(1 for r in records if r.status == AttendanceStatus.unexcused_absence)
    total = len(records)
    attended = present + late
    rate = round((attended / total) * 100, 1) if total else 0.0
    return AttendanceStatsResponse(
        total=total,
        present=present,
        late=late,
        excused_absence=excused,
        unexcused_absence=unexcused,
        attendance_rate=rate,
    )


def _to_attendance_response(record: Attendance) -> AttendanceResponse:
    return AttendanceResponse(
        id=record.id,
        student_id=record.student_id,
        student_name=record.student.user.full_name,
        group_id=record.group_id,
        group_name=record.group.name,
        discipline_id=record.discipline_id,
        discipline_name=record.discipline.name,
        class_date=record.class_date,
        status=record.status,
        reason=record.reason,
        marked_by=record.marked_by,
        updated_at=record.updated_at,
    )
