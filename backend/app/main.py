from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.services.avatars import UPLOAD_ROOT, ensure_avatar_dir
from app.routers import (
    admin,
    attendance,
    auth,
    disciplines,
    grades,
    groups,
    import_data,
    reports,
    schedule,
    students,
    teachers,
    users,
)
from app.seed import seed_database

app = FastAPI(title="ИМСИТ Учёт посещаемости", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(admin.router)
app.include_router(groups.router)
app.include_router(students.router)
app.include_router(teachers.router)
app.include_router(disciplines.router)
app.include_router(grades.router)
app.include_router(attendance.router)
app.include_router(reports.router)
app.include_router(schedule.router)
app.include_router(import_data.router)

ensure_avatar_dir()
app.mount("/media", StaticFiles(directory=str(UPLOAD_ROOT)), name="media")


@app.on_event("startup")
def on_startup():
    seed_database()


@app.get("/health")
def health():
    return {"status": "ok"}
