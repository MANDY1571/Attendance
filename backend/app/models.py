import enum
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    teacher = "teacher"
    student = "student"


class AttendanceStatus(str, enum.Enum):
    present = "present"
    late = "late"
    excused_absence = "excused_absence"
    unexcused_absence = "unexcused_absence"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    student_profile = relationship("Student", back_populates="user", uselist=False)
    teacher_profile = relationship("Teacher", back_populates="user", uselist=False)


class Group(Base):
    __tablename__ = "groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    specialty: Mapped[str] = mapped_column(String(255), nullable=False)
    curator_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)

    students = relationship("Student", back_populates="group")
    attendance_records = relationship("Attendance", back_populates="group")
    schedule_entries = relationship("ScheduleEntry", back_populates="group")


class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    student_ticket: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30))
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), nullable=False)

    user = relationship("User", back_populates="student_profile")
    group = relationship("Group", back_populates="students")
    attendance_records = relationship("Attendance", back_populates="student")
    grades = relationship("DisciplineGrade", back_populates="student")


class Teacher(Base):
    __tablename__ = "teachers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30))
    specialization: Mapped[str | None] = mapped_column(String(255))
    assigned_group_id: Mapped[int | None] = mapped_column(ForeignKey("groups.id"), nullable=True)

    user = relationship("User", back_populates="teacher_profile")
    disciplines = relationship("Discipline", back_populates="teacher")
    assigned_group = relationship("Group", foreign_keys=[assigned_group_id])


class Discipline(Base):
    __tablename__ = "disciplines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    hours: Mapped[int] = mapped_column(Integer, nullable=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("teachers.id"), nullable=False)

    teacher = relationship("Teacher", back_populates="disciplines")
    attendance_records = relationship("Attendance", back_populates="discipline")
    grades = relationship("DisciplineGrade", back_populates="discipline")


class Attendance(Base):
    __tablename__ = "attendance"
    __table_args__ = (
        UniqueConstraint("student_id", "discipline_id", "class_date", name="uq_attendance_record"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), nullable=False)
    discipline_id: Mapped[int] = mapped_column(ForeignKey("disciplines.id"), nullable=False)
    class_date: Mapped[Date] = mapped_column(Date, nullable=False)
    status: Mapped[AttendanceStatus] = mapped_column(Enum(AttendanceStatus), nullable=False)
    reason: Mapped[str | None] = mapped_column(Text)
    marked_by: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    student = relationship("Student", back_populates="attendance_records")
    group = relationship("Group", back_populates="attendance_records")
    discipline = relationship("Discipline", back_populates="attendance_records")
    marker = relationship("User", foreign_keys=[marked_by])


class ScheduleEntry(Base):
    __tablename__ = "schedule_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), nullable=False, index=True)
    weekday: Mapped[str] = mapped_column(String(20), nullable=False)
    time_slot: Mapped[str] = mapped_column(String(30), nullable=False)
    week_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    lesson_type: Mapped[str | None] = mapped_column(String(20))
    subject_name: Mapped[str] = mapped_column(String(500), nullable=False)
    teacher_info: Mapped[str | None] = mapped_column(String(255))
    room: Mapped[str | None] = mapped_column(String(100))
    cell_text: Mapped[str | None] = mapped_column(Text)

    group = relationship("Group", back_populates="schedule_entries")


class DisciplineGrade(Base):
    __tablename__ = "discipline_grades"
    __table_args__ = (
        UniqueConstraint("student_id", "discipline_id", name="uq_discipline_grade"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False)
    discipline_id: Mapped[int] = mapped_column(ForeignKey("disciplines.id"), nullable=False)
    grade: Mapped[int] = mapped_column(Integer, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    updated_by: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)

    student = relationship("Student", back_populates="grades")
    discipline = relationship("Discipline", back_populates="grades")
    updater = relationship("User", foreign_keys=[updated_by])


class AttendanceAudit(Base):
    __tablename__ = "attendance_audit"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    attendance_id: Mapped[int] = mapped_column(ForeignKey("attendance.id"), nullable=False)
    changed_by: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    old_status: Mapped[AttendanceStatus | None] = mapped_column(Enum(AttendanceStatus))
    new_status: Mapped[AttendanceStatus] = mapped_column(Enum(AttendanceStatus), nullable=False)
    old_reason: Mapped[str | None] = mapped_column(Text)
    new_reason: Mapped[str | None] = mapped_column(Text)
    changed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
