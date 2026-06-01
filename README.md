# Система учета посещаемости студентов

Веб-приложение (React SPA + FastAPI + PostgreSQL) для учета посещаемости с ролями: администратор, преподаватель, студент.

## Стек

- **Frontend:** React, Material UI, React Router, Axios
- **Backend:** FastAPI, SQLAlchemy, JWT, PostgreSQL
- **Инфраструктура:** Docker Compose

## Быстрый старт

### 1. Backend (локально, SQLite)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 2. Backend + PostgreSQL (Docker)

```bash
docker compose up --build
```

API: http://localhost:8000  
Swagger: http://localhost:8000/docs

### 3. Frontend

```bash
npm install
npm start
```

Приложение: http://localhost:3000

## Демо-учетные записи

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | admin@imsit.ru | admin123 |
| Преподаватель | teacher@imsit.ru | teacher123 |
| Студент | student@imsit.ru | student123 |

## Функциональность

- Регистрация и авторизация (JWT)
- Фиксация посещаемости преподавателем (явка, опоздание, пропуски)
- Личный кабинет студента со статистикой
- Отчеты с фильтрами, экспорт CSV/PDF
- Админ-панель: CRUD групп, студентов, преподавателей, дисциплин (редактирование групп и студентов)
- Импорт студентов, дисциплин и расписания из Excel/CSV (вкладка «Импорт»)
- Расписание по группам (раздел «Расписание» в меню)
- RBAC и аудит изменений посещаемости

### Группа 22-СПО-ИСИП-07

При первом запуске backend добавляются 25 студентов из списка группы. Вход: `isip07-001@student.imsit.ru` … `isip07-025@student.imsit.ru`, пароль `student123`, билеты `22-ISIP07-001` … `025`.

Расписание загружается из `backend/data/schedule_ofo_spo.xlsx` (копия файла «Расписание 4 курс ОФО СПО»).

## Тестирование (допуск в работу)

```powershell
# Полный прогон: unit + API + E2E
.\scripts\run-qa.ps1

# Или по шагам
npm run test:unit
npm run test:api
npm install
npx playwright install chromium
npm run test:e2e
```

Чек-лист ручной проверки: [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md)

### Только backend (pytest)

```bash
cd backend
pip install -r requirements.txt
pytest tests -q
```

## Структура проекта

```
backend/          # FastAPI API
src/              # React SPA
docker-compose.yml
```

## Перенос на другой компьютер (GitHub)

Пошаговая инструкция для ноутбука: [DEPLOY_TO_NOTEBOOK.md](DEPLOY_TO_NOTEBOOK.md)

Дополнительно:

- [PROJECT_ANALYSIS.md](PROJECT_ANALYSIS.md) — стек и структура
- [DATABASE_SETUP.md](DATABASE_SETUP.md) — PostgreSQL и backup
- [FRONTEND_SETUP.md](FRONTEND_SETUP.md) — `npm install` / `npm start`
- [MIGRATION_CHECKLIST.md](MIGRATION_CHECKLIST.md) — чек-лист и типичные ошибки
- `create_backup.bat` / `restore_backup.bat` — резервная копия БД
