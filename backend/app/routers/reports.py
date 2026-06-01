from datetime import date

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.services.reports import attendance_to_csv, attendance_to_pdf

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/attendance.csv")
def export_attendance_csv(
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = attendance_to_csv(
        db,
        current_user,
        group_id=group_id,
        discipline_id=discipline_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=attendance_report.csv"},
    )


@router.get("/attendance.pdf")
def export_attendance_pdf(
    group_id: int | None = None,
    discipline_id: int | None = None,
    student_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = attendance_to_pdf(
        db,
        current_user,
        group_id=group_id,
        discipline_id=discipline_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=attendance_report.pdf"},
    )
