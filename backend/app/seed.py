import os
from datetime import date

from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app.models import (
    Attendance,
    AttendanceStatus,
    Discipline,
    Group,
    Student,
    Teacher,
    User,
    UserRole,
)
from app.constants import DEFAULT_DISCIPLINES
from app.security import hash_password
from app.services.deduplicate import run_deduplication
from app.services.import_data import ensure_default_schedule, ensure_isip_07_students, ensure_schedule_rooms
from app.services.db_migrate import ensure_schema
from app.services.schedule_weeks import ensure_schedule_week_column


def ensure_disciplines(db: Session) -> None:
    teacher = db.query(Teacher).first()
    if teacher is None:
        return

    existing_codes = {code for (code,) in db.query(Discipline.code).all()}
    to_add = []
    for code, name, hours in DEFAULT_DISCIPLINES:
        if code not in existing_codes:
            to_add.append(Discipline(name=name, code=code, hours=hours, teacher_id=teacher.id))
    if to_add:
        db.add_all(to_add)
        db.commit()


def seed_database() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_schema(engine)
    db: Session = SessionLocal()
    try:
        if db.query(User).first():
            ensure_disciplines(db)
            if os.getenv("SKIP_EXTRA_SEED") != "1":
                ensure_isip_07_students(db)
                ensure_default_schedule(db)
            else:
                from app.services.schedule_weeks import ensure_schedule_weeks

                ensure_schedule_weeks(db)
                ensure_schedule_rooms(db)
            if os.getenv("SKIP_DEDUPE") != "1":
                run_deduplication(db)
            return

        admin = User(
            full_name="Администратор Системы",
            email="admin@imsit.ru",
            password_hash=hash_password("admin123"),
            role=UserRole.admin,
        )
        teacher_user = User(
            full_name="Иванов Иван Иванович",
            email="teacher@imsit.ru",
            password_hash=hash_password("teacher123"),
            role=UserRole.teacher,
        )
        student_user = User(
            full_name="Петров Петр Петрович",
            email="student@imsit.ru",
            password_hash=hash_password("student123"),
            role=UserRole.student,
        )
        db.add_all([admin, teacher_user, student_user])
        db.flush()

        group1 = Group(name="ИС-21", year=2021, specialty="Информационные системы")
        group2 = Group(name="ИС-22", year=2022, specialty="Информационные системы")
        db.add_all([group1, group2])
        db.flush()

        teacher = Teacher(user_id=teacher_user.id, phone="+79001234567", specialization="Программирование")
        db.add(teacher)
        db.flush()

        student = Student(
            user_id=student_user.id,
            student_ticket="ST-0001",
            phone="+79007654321",
            group_id=group1.id,
        )
        db.add(student)
        db.flush()

        disciplines = [
            Discipline(name=name, code=code, hours=hours, teacher_id=teacher.id)
            for code, name, hours in DEFAULT_DISCIPLINES
        ]
        db.add_all(disciplines)
        db.flush()

        records = [
            Attendance(
                student_id=student.id,
                group_id=group1.id,
                discipline_id=disciplines[0].id,
                class_date=date(2026, 5, 10),
                status=AttendanceStatus.present,
                marked_by=teacher_user.id,
            ),
            Attendance(
                student_id=student.id,
                group_id=group1.id,
                discipline_id=disciplines[0].id,
                class_date=date(2026, 5, 12),
                status=AttendanceStatus.late,
                reason="Опоздание на 10 минут",
                marked_by=teacher_user.id,
            ),
            Attendance(
                student_id=student.id,
                group_id=group1.id,
                discipline_id=disciplines[2].id,
                class_date=date(2026, 5, 14),
                status=AttendanceStatus.excused_absence,
                reason="Справка",
                marked_by=teacher_user.id,
            ),
        ]
        db.add_all(records)
        db.commit()
        if os.getenv("SKIP_EXTRA_SEED") != "1":
            ensure_isip_07_students(db)
            ensure_default_schedule(db)
    finally:
        db.close()
