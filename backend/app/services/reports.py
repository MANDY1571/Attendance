import csv
import io
from datetime import date
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.models import AttendanceStatus, User
from app.services.attendance import query_attendance

STATUS_LABELS = {
    AttendanceStatus.present: "Явка",
    AttendanceStatus.late: "Опоздание",
    AttendanceStatus.excused_absence: "Пропуск (уваж.)",
    AttendanceStatus.unexcused_absence: "Пропуск (неуваж.)",
}

CSV_HEADERS = ["Дата", "Студент", "Группа", "Дисциплина", "Статус", "Причина", "Обновлено"]


def _register_pdf_font() -> str:
    if "ReportFont" in pdfmetrics.getRegisteredFontNames():
        return "ReportFont"

    candidates = [
        Path(__file__).resolve().parents[1] / "assets" / "fonts" / "DejaVuSans.ttf",
        Path("C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/Arial.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/TTF/DejaVuSans.ttf"),
        Path("/usr/share/fonts/dejavu/DejaVuSans.ttf"),
    ]
    for path in candidates:
        if path.exists():
            pdfmetrics.registerFont(TTFont("ReportFont", str(path)))
            return "ReportFont"
    return "Helvetica"


def _status_label(status: AttendanceStatus) -> str:
    return STATUS_LABELS.get(status, status.value)


def _cell_para(text: str, style: ParagraphStyle) -> Paragraph:
    safe = escape(str(text or "")).replace("\n", "<br/>")
    return Paragraph(safe or "—", style)


def attendance_to_csv(db: Session, current_user: User, **filters) -> bytes:
    records = query_attendance(db, current_user, **filters)
    output = io.StringIO()
    output.write("\ufeff")
    writer = csv.writer(output, delimiter=";")
    writer.writerow(CSV_HEADERS)
    for record in records:
        writer.writerow(
            [
                record.class_date.isoformat(),
                record.student_name,
                record.group_name,
                record.discipline_name,
                _status_label(record.status),
                record.reason or "",
                record.updated_at.isoformat(sep=" ", timespec="seconds"),
            ]
        )
    return output.getvalue().encode("utf-8")


def attendance_to_pdf(db: Session, current_user: User, **filters) -> bytes:
    records = query_attendance(db, current_user, **filters)
    font_name = _register_pdf_font()
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        leftMargin=1.0 * cm,
        rightMargin=1.0 * cm,
        topMargin=1.0 * cm,
        bottomMargin=1.0 * cm,
    )

    title_style = ParagraphStyle(
        "Title",
        fontName=font_name,
        fontSize=14,
        leading=18,
        spaceAfter=12,
    )
    header_style = ParagraphStyle(
        "Header",
        fontName=font_name,
        fontSize=8,
        leading=10,
        textColor=colors.white,
    )
    cell_style = ParagraphStyle(
        "Cell",
        fontName=font_name,
        fontSize=7,
        leading=9,
        wordWrap="CJK",
    )

    story = [
        Paragraph("Отчёт по посещаемости", title_style),
        Spacer(1, 0.2 * cm),
    ]

    if not records:
        body_style = ParagraphStyle("Body", fontName=font_name, fontSize=10)
        story.append(Paragraph("Нет записей по выбранным фильтрам", body_style))
    else:
        table_data = [[_cell_para(h, header_style) for h in CSV_HEADERS]]
        for record in records:
            table_data.append(
                [
                    _cell_para(record.class_date.strftime("%d.%m.%Y"), cell_style),
                    _cell_para(record.student_name, cell_style),
                    _cell_para(record.group_name, cell_style),
                    _cell_para(record.discipline_name, cell_style),
                    _cell_para(_status_label(record.status), cell_style),
                    _cell_para(record.reason or "—", cell_style),
                    _cell_para(record.updated_at.strftime("%d.%m.%Y %H:%M"), cell_style),
                ]
            )

        col_widths = [2.0 * cm, 4.2 * cm, 2.8 * cm, 6.5 * cm, 2.6 * cm, 3.5 * cm, 2.8 * cm]
        table = Table(table_data, colWidths=col_widths, repeatRows=1, splitByRow=1)
        table.setStyle(
            TableStyle(
                [
                    ("FONT", (0, 0), (-1, -1), font_name, 7),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1565C0")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 4),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F4F7FB")]),
                ]
            )
        )
        story.append(table)

    doc.build(story)
    return buffer.getvalue()
