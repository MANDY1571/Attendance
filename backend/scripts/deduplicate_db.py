"""CLI: удаление дубликатов в БД. Запуск из backend/: python scripts/deduplicate_db.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import SessionLocal
from app.services.deduplicate import run_deduplication


def main() -> None:
    db = SessionLocal()
    try:
        report = run_deduplication(db)
        print("=== Дедупликация завершена ===")
        print(f"Групп объединено: {report.groups_merged}, удалено записей групп: {report.groups_deleted}")
        print(f"Дисциплин объединено: {report.disciplines_merged}, удалено: {report.disciplines_deleted}")
        print(f"Строк расписания удалено: {report.schedule_deleted}")
        print(f"Дубликатов посещаемости удалено: {report.attendance_deleted}")
        if report.details:
            print("\nДетали:")
            for line in report.details:
                print(" -", line)
    finally:
        db.close()


if __name__ == "__main__":
    main()
