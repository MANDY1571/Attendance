from datetime import date, datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, EmailStr, Field

from app.models import AttendanceStatus, UserRole

T = TypeVar("T")


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class ForgotPasswordRequest(BaseModel):
    student_ticket: str = Field(min_length=3, max_length=50)
    new_password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    group_id: int
    student_ticket: str = Field(min_length=3, max_length=50)


class UpdateProfileRequest(BaseModel):
    email: EmailStr | None = None
    current_password: str | None = None
    new_password: str | None = Field(default=None, min_length=6, max_length=128)


class GroupOptionResponse(BaseModel):
    id: int
    name: str

    model_config = {"from_attributes": True}


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    avatar_url: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class GroupBase(BaseModel):
    name: str
    year: int
    specialty: str
    curator_user_id: int | None = None


class GroupCreate(GroupBase):
    pass


class GroupUpdate(BaseModel):
    name: str | None = None
    year: int | None = None
    specialty: str | None = None
    curator_user_id: int | None = None


class GroupResponse(GroupBase):
    id: int
    curator_name: str | None = None
    students_count: int = 0

    model_config = {"from_attributes": True}


class GroupDetailResponse(GroupResponse):
    students: list["StudentResponse"] = Field(default_factory=list)
    attendance_total: int = 0
    attendance_present: int = 0


class StudentBase(BaseModel):
    student_ticket: str
    phone: str | None = None
    group_id: int


class StudentCreate(StudentBase):
    full_name: str
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class StudentUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    student_ticket: str | None = None
    phone: str | None = None
    group_id: int | None = None


class StudentResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: EmailStr
    student_ticket: str
    phone: str | None
    group_id: int

    model_config = {"from_attributes": True}


class TeacherBase(BaseModel):
    phone: str | None = None
    specialization: str | None = None


class TeacherCreate(TeacherBase):
    full_name: str
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class TeacherUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    specialization: str | None = None
    assigned_group_id: int | None = None


class TeacherAssignGroupRequest(BaseModel):
    group_id: int | None = None


class TeacherResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: EmailStr
    phone: str | None
    specialization: str | None
    assigned_group_id: int | None = None
    assigned_group_name: str | None = None

    model_config = {"from_attributes": True}


class DisciplineBase(BaseModel):
    name: str
    code: str
    hours: int
    teacher_id: int


class DisciplineCreate(DisciplineBase):
    pass


class DisciplineUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    hours: int | None = None
    teacher_id: int | None = None


class DisciplineResponse(DisciplineBase):
    id: int

    model_config = {"from_attributes": True}


class AttendanceMarkItem(BaseModel):
    student_id: int
    status: AttendanceStatus
    reason: str | None = None
    grade: int | None = Field(default=None, ge=2, le=5)
    grade_note: str | None = Field(default=None, max_length=500)


class AttendanceBulkRequest(BaseModel):
    group_id: int
    discipline_id: int
    class_date: date
    records: list[AttendanceMarkItem]


class AttendanceResponse(BaseModel):
    id: int
    student_id: int
    student_name: str
    group_id: int
    group_name: str
    discipline_id: int
    discipline_name: str
    class_date: date
    status: AttendanceStatus
    reason: str | None
    marked_by: int
    updated_at: datetime


class AttendanceStatsResponse(BaseModel):
    total: int
    present: int
    late: int
    excused_absence: int
    unexcused_absence: int
    attendance_rate: float = 0.0


class GradeResponse(BaseModel):
    id: int
    student_id: int
    student_name: str
    discipline_id: int
    discipline_name: str
    grade: int
    note: str | None = None
    updated_at: datetime


class GradeUpsertRequest(BaseModel):
    student_id: int
    discipline_id: int
    grade: int = Field(ge=2, le=5)
    note: str | None = Field(default=None, max_length=500)


class StudentGroupInfo(BaseModel):
    id: int
    name: str
    year: int
    specialty: str
    curator_name: str | None = None


class StudentOverviewResponse(BaseModel):
    full_name: str
    email: EmailStr
    student_ticket: str
    phone: str | None
    group: StudentGroupInfo | None
    stats: AttendanceStatsResponse
    recent_attendance: list[AttendanceResponse]
    grades: list[GradeResponse]


class AdminStatsResponse(BaseModel):
    students: int
    teachers: int
    groups: int
    disciplines: int
    attendance_records: int


class ImportResultResponse(BaseModel):
    created: int
    skipped: int
    errors: list[str]
    extra: dict = Field(default_factory=dict)


class ScheduleEntryResponse(BaseModel):
    id: int
    time_slot: str
    lesson_type: str | None
    subject_name: str
    teacher_info: str | None
    room: str | None


class ScheduleDayResponse(BaseModel):
    weekday: str
    weekday_short: str = ""
    lessons: list[ScheduleEntryResponse]


class ScheduleGroupResponse(BaseModel):
    id: int
    name: str


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
