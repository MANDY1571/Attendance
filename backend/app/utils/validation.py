import re

from fastapi import HTTPException, status

_FIO_PART_RE = re.compile(r"^[А-Яа-яЁё\-]{2,}$")


def normalize_full_name(full_name: str) -> str:
    parts = [p.strip() for p in full_name.strip().split() if p.strip()]
    if len(parts) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Укажите полное ФИО: фамилия, имя и отчество (три слова)",
        )
    for part in parts[:3]:
        if not _FIO_PART_RE.match(part):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="ФИО должно содержать только буквы (фамилия, имя, отчество)",
            )
    return " ".join(parts[:3])
