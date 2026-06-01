# Чек-лист переноса на другой компьютер

## Созданные и обновлённые файлы

| Файл | Назначение |
|------|------------|
| `PROJECT_ANALYSIS.md` | Анализ структуры, стека, переменных окружения |
| `requirements.txt` (корень) | Установка Python-зависимостей (`-r backend/requirements.txt`) |
| `backend/requirements.txt` | Актуальный список пакетов backend |
| `.env.example` | Шаблон переменных frontend + backend + PostgreSQL |
| `backend/.env.example` | Шаблон только для API |
| `FRONTEND_SETUP.md` | `npm install`, `npm start` |
| `DATABASE_SETUP.md` | PostgreSQL, таблицы, backup/restore |
| `create_backup.bat` | `pg_dump` → `backup.sql` |
| `restore_backup.bat` | `psql -f backup.sql` |
| `DEPLOY_TO_NOTEBOOK.md` | Полная пошаговая инструкция |
| `MIGRATION_CHECKLIST.md` | Этот файл |
| `.gitignore` | Исключения для Git (venv, .env, node_modules, backup.sql и др.) |

## Зависимости Backend (итог)

- fastapi, uvicorn, sqlalchemy, psycopg2-binary
- python-jose[cryptography], bcrypt
- pydantic, pydantic-settings, python-multipart
- reportlab, openpyxl
- alembic (в списке, схема в основном через `ensure_schema`)
- pytest, httpx (тесты)

**Недостающих импортов не выявлено.**

## Зависимости Frontend (итог)

Все пакеты из `src/` присутствуют в `package.json`: react, MUI, react-router-dom, axios, framer-motion, recharts, redux toolkit.

**Недостающих пакетов не выявлено.**

## Действия на новом ноутбуке

- [ ] Установить Git, Python 3.11+, Node.js 18+, PostgreSQL или Docker
- [ ] `git clone <repository_url>`
- [ ] Поднять PostgreSQL / `docker compose up -d db`
- [ ] (Опционально) `restore_backup.bat` если есть `backup.sql`
- [ ] `cd backend` → `python -m venv .venv` → activate → `pip install -r requirements.txt`
- [ ] `copy .env.example .env` в `backend\` и настроить `DATABASE_URL`
- [ ] Запустить `uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`
- [ ] В корне: `copy .env.example .env`, `npm install`, `npm start`
- [ ] Открыть http://localhost:3000 и войти (admin@imsit.ru / admin123)
- [ ] Проверить http://localhost:8000/health

## Действия на старом компьютере (перед переносом)

- [ ] Закоммитить и запушить код в GitHub (без `.env`, `node_modules`, `backup.sql`)
- [ ] `create_backup.bat` → сохранить `backup.sql` на флешку/облако
- [ ] (Опционально) экспорт через pgAdmin 4 → Backup → Plain → `backup.sql`

## Что не коммитить в Git

- `backend/.env`, `.env`
- `node_modules/`, `backend/.venv/`, `venv/`
- `backup.sql`
- `backend/attendance.db`, `backend/data/uploads/`
- `build/`

## Возможные проблемы и решения

| Проблема | Причина | Решение |
|----------|---------|---------|
| `pg_dump` / `psql` не найдены | PostgreSQL bin не в PATH | Добавить `...\PostgreSQL\16\bin` в PATH |
| Ошибка подключения к БД | Неверный `DATABASE_URL` | Сверить с `docker-compose.yml` или локальным пользователем |
| Порт 8000 занят | Старый процесс uvicorn | `netstat -ano \| findstr :8000`, завершить процесс |
| Порт 3000 занят | Другой CRA/React | Закрыть процесс или выбрать другой порт |
| CORS error в браузере | Нет origin frontend в API | `CORS_ORIGINS=http://localhost:3000` в `backend/.env` |
| Пустая БД без пользователей | Не запускался backend после create DB | Запустить uvicorn — сработает `seed_database()` |
| Frontend не видит API | Неверный `REACT_APP_API_URL` | `.env` → `http://localhost:8000`, перезапуск `npm start` |
| `psycopg2` ошибка на Windows | Нет PostgreSQL URL, опечатка в URL | Проверить формат `postgresql://user:pass@host:port/db` |
| Восстановление backup падает | База не создана | `CREATE DATABASE attendance_db;` затем `restore_backup.bat` |
| Импорт расписания пустой | Нет файла xlsx | Положить `backend/data/schedule_ofo_spo.xlsx` или не использовать SKIP_EXTRA_SEED |

## Примечания

- Бизнес-логика приложения **не изменялась** — только документация, `.gitignore`, `requirements.txt` и скрипты переноса.
- Для демонстрации предпочтителен **PostgreSQL**; SQLite — запасной вариант без `pg_dump`.
- Подробности по таблицам и ER — в `PROJECT_ANALYSIS.md` и `DATABASE_SETUP.md`.
