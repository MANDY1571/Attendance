"""User avatar file storage."""
from __future__ import annotations

from pathlib import Path

from fastapi import HTTPException, UploadFile, status

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_BYTES = 2 * 1024 * 1024

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "data" / "uploads"
AVATAR_DIR = UPLOAD_ROOT / "avatars"


def ensure_avatar_dir() -> None:
    AVATAR_DIR.mkdir(parents=True, exist_ok=True)


def _extension(content_type: str) -> str:
    return {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
    }.get(content_type, ".jpg")


def _delete_user_avatar_files(user_id: int) -> None:
    for path in AVATAR_DIR.glob(f"user_{user_id}.*"):
        path.unlink(missing_ok=True)


async def save_user_avatar(user_id: int, file: UploadFile) -> str:
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Допустимы изображения JPEG, PNG, WebP или GIF",
        )

    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Размер файла не более 2 МБ",
        )

    ensure_avatar_dir()
    _delete_user_avatar_files(user_id)

    ext = _extension(file.content_type or "")
    filename = f"user_{user_id}{ext}"
    target = AVATAR_DIR / filename
    target.write_bytes(data)
    return f"/media/avatars/{filename}"


def delete_user_avatar(avatar_url: str | None, user_id: int | None = None) -> None:
    if user_id is not None:
        _delete_user_avatar_files(user_id)
        return
    if not avatar_url or not avatar_url.startswith("/media/avatars/"):
        return
    path = AVATAR_DIR / avatar_url.removeprefix("/media/avatars/")
    if path.exists():
        path.unlink()
