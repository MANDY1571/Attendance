from sqlalchemy.orm import Session

from app.models import AttendanceStatus, Group, Student, User
from app.schemas import (
    AttendanceStatsResponse,
    GradeResponse,
    StudentGroupInfo,
    StudentOverviewResponse,
)
from app.services.attendance import query_attendance
from app.services.grades import query_grades


def build_student_overview(db: Session, student: Student, current_user: User) -> StudentOverviewResponse:
    records = query_attendance(db, current_user)
    present = sum(1 for r in records if r.status == AttendanceStatus.present)
    late = sum(1 for r in records if r.status == AttendanceStatus.late)
    excused = sum(1 for r in records if r.status == AttendanceStatus.excused_absence)
    unexcused = sum(1 for r in records if r.status == AttendanceStatus.unexcused_absence)
    total = len(records)
    attended = present + late
    rate = round((attended / total) * 100, 1) if total else 0.0

    stats = AttendanceStatsResponse(
        total=total,
        present=present,
        late=late,
        excused_absence=excused,
        unexcused_absence=unexcused,
        attendance_rate=rate,
    )

    group_info = None
    if student.group:
        curator_name = None
        if student.group.curator_user_id:
            curator = db.query(User).filter(User.id == student.group.curator_user_id).first()
            curator_name = curator.full_name if curator else None
        group_info = StudentGroupInfo(
            id=student.group.id,
            name=student.group.name,
            year=student.group.year,
            specialty=student.group.specialty,
            curator_name=curator_name,
        )

    recent = records[:5]
    grades = query_grades(db, current_user)

    return StudentOverviewResponse(
        full_name=student.user.full_name,
        email=student.user.email,
        student_ticket=student.student_ticket,
        phone=student.phone,
        group=group_info,
        stats=stats,
        recent_attendance=recent,
        grades=grades,
    )
