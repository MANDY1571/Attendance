import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.database import get_db
from app.dependencies import require_roles
from app.models import User, UserRole
from app.schemas import ImportResultResponse
from app.services.import_data import (
    DEFAULT_SCHEDULE_PATH,
    import_disciplines_file,
    import_schedule_file,
    import_students_file,
)
from sqlalchemy.orm import Session

router = APIRouter(prefix="/import", tags=["import"])


@router.post("/students", response_model=ImportResultResponse)
async def import_students(
    file: UploadFile = File(...),
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    content = await file.read()
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Файл без имени")
    try:
        result = import_students_file(db, content, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return ImportResultResponse(**result)


@router.post("/disciplines", response_model=ImportResultResponse)
async def import_disciplines(
    file: UploadFile = File(...),
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    content = await file.read()
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Файл без имени")
    try:
        result = import_disciplines_file(db, content, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return ImportResultResponse(**result)


@router.post("/schedule", response_model=ImportResultResponse)
async def import_schedule(
    replace: bool = False,
    file: UploadFile | None = File(None),
    _: User = Depends(require_roles(UserRole.admin)),
    db: Session = Depends(get_db),
):
    if file and file.filename:
        content = await file.read()
        suffix = Path(file.filename).suffix or ".xlsx"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(content)
            tmp_path = Path(tmp.name)
        try:
            result = import_schedule_file(db, tmp_path, replace=replace)
        finally:
            tmp_path.unlink(missing_ok=True)
    else:
        if not DEFAULT_SCHEDULE_PATH.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Файл расписания по умолчанию не найден",
            )
        result = import_schedule_file(db, DEFAULT_SCHEDULE_PATH, replace=replace)

    return ImportResultResponse(
        created=result.get("created", 0),
        skipped=result.get("skipped", 0),
        errors=result.get("errors", []),
        extra={k: v for k, v in result.items() if k not in ("created", "skipped", "errors")},
    )
