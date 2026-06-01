# Анализ проекта «ИМСИТ — Учёт посещаемости»

Документ подготовлен для переноса репозитория на другой компьютер (ноутбук) через GitHub.

## 1. Структура проекта

```
frontend/                          # Корень монорепозитория (React + документация)
├── src/                           # Исходный код SPA (React)
│   ├── api/                       # Axios-клиент к API
│   ├── components/                # UI, авторизация, layout
│   ├── context/                   # Auth, уведомления
│   ├── pages/                     # Страницы admin / teacher / student
│   ├── theme/                     # Material UI theme
│   └── utils/                     # Форматирование, отчёты, медиа
├── backend/                       # FastAPI API
│   ├── app/
│   │   ├── routers/               # REST-маршруты
│   │   ├── services/              # Бизнес-логика, импорт, отчёты, миграции схемы
│   │   ├── models.py              # SQLAlchemy ORM
│   │   ├── schemas.py             # Pydantic-схемы
│   │   ├── database.py            # Подключение к БД
│   │   ├── config.py              # Настройки из .env
│   │   ├── security.py            # JWT, bcrypt
│   │   └── seed.py                # Начальные данные при старте
│   ├── tests/                     # pytest
│   ├── data/                      # Расписание (xlsx), uploads (аватары)
│   ├── requirements.txt
│   └── .env.example
├── e2e/                           # Playwright E2E (опционально)
├── scripts/                       # QA, диплом и вспомогательные скрипты
├── docker-compose.yml             # PostgreSQL + API в Docker
├── package.json                   # Frontend-зависимости
├── requirements.txt               # Ссылка на backend/requirements.txt
├── .env.example                   # Шаблон переменных (frontend + backend)
├── create_backup.bat              # Резервная копия PostgreSQL
└── restore_backup.bat             # Восстановление из backup.sql
```

## 2. Стек технологий

| Слой | Технология | Версия (ориентир) |
|------|------------|-------------------|
| Frontend | React (Create React App) | 19.x |
| UI | Material UI (MUI) | 7.x |
| Маршрутизация | React Router | 6.x |
| HTTP | Axios | 1.x |
| Анимации | framer-motion | 12.x |
| Графики | recharts | 3.x |
| State | Redux Toolkit (частично) | 2.x |
| Backend | FastAPI | 0.115.x |
| ASGI-сервер | Uvicorn | 0.34.x |
| ORM | SQLAlchemy | 2.0.x |
| БД (продакшен/демо) | PostgreSQL | 16 (Docker) |
| БД (локальная разработка) | SQLite | файл `attendance.db` |
| Аутентификация | JWT (python-jose) + bcrypt | — |
| Отчёты | reportlab (PDF), csv | — |
| Импорт | openpyxl (Excel) | — |
| Контейнеры | Docker Compose | postgres:16 |

**Важно:** по умолчанию в `config.py` указан SQLite. Для демонстрации на ноутбуке с полной БД нужен **PostgreSQL** и `DATABASE_URL` в `backend/.env`.

## 3. Подключение Backend к PostgreSQL

1. URL задаётся переменной **`DATABASE_URL`** (файл `backend/.env`).
2. Читается в `backend/app/config.py` через `pydantic-settings`.
3. Движок создаётся в `backend/app/database.py`:
   - PostgreSQL: `postgresql://user:password@host:port/dbname`
   - SQLite: `sqlite:///./attendance.db` (только для локальной разработки)
4. При старте приложения (`app/main.py` → `seed_database()`):
   - `Base.metadata.create_all()` — создание таблиц, если их нет;
   - `ensure_schema()` — лёгкие миграции (новые колонки);
   - сидирование демо-пользователей и данных (если БД пустая).

**Docker Compose** (`docker-compose.yml`):

- БД: `attendance_db`
- Пользователь/пароль: `attendance` / `attendance`
- Порт: `5432`
- URL для API в контейнере: `postgresql://attendance:attendance@db:5432/attendance_db`

Отдельных файлов миграций Alembic в репозитории **нет** — схема поддерживается кодом `ensure_schema` и `create_all`.

## 4. Переменные окружения

### Backend (`backend/.env`)

| Переменная | Назначение | Пример |
|------------|------------|--------|
| `DATABASE_URL` | Строка подключения SQLAlchemy | `postgresql://attendance:attendance@localhost:5432/attendance_db` |
| `SECRET_KEY` | Подпись JWT | длинная случайная строка |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Срок access-токена | `60` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Срок refresh-токена | `7` |
| `CORS_ORIGINS` | Разрешённые origin для CORS | `http://localhost:3000` |
| `SKIP_EXTRA_SEED` | Не загружать расширенный сид | `1` (опционально) |
| `SKIP_DEDUPE` | Не запускать дедупликацию | `1` (опционально) |

### Frontend (`.env` в корне)

| Переменная | Назначение | Пример |
|------------|------------|--------|
| `REACT_APP_API_URL` | Базовый URL API | `http://localhost:8000` |

Шаблоны: `.env.example` (корень), `backend/.env.example`.

## 5. Зависимости Backend

Файл: `backend/requirements.txt` (дублируется ссылкой из корневого `requirements.txt`).

| Пакет | Использование в проекте |
|-------|-------------------------|
| fastapi | API, роутеры, загрузка файлов |
| uvicorn | Запуск сервера |
| sqlalchemy | ORM, запросы |
| psycopg2-binary | Драйвер PostgreSQL |
| python-jose[cryptography] | JWT |
| bcrypt | Хеширование паролей |
| pydantic, pydantic-settings | Схемы, конфиг |
| python-multipart | Upload (аватары, импорт) |
| reportlab | PDF-отчёты |
| openpyxl | Импорт Excel (расписание, студенты) |
| alembic | В requirements; в коде не используется активно |
| pytest, httpx | Тесты |

**Отсутствующих runtime-зависимостей не обнаружено** — все импорты из `backend/app` покрыты `requirements.txt`.

## 6. Зависимости Frontend

Файл: `package.json`.

Все импорты из `src/` используют пакеты, уже указанные в `dependencies`:

- `react`, `react-dom`, `react-scripts`
- `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`
- `react-router-dom`, `axios`, `framer-motion`, `recharts`
- `@reduxjs/toolkit`, `react-redux`

**Отсутствующих пакетов не обнаружено.**

DevDependencies: `@playwright/test`, `cross-env` — для E2E и скриптов сборки.

> Проект использует **Create React App**, команда запуска — `npm start`, не `npm run dev`.

## 7. Обязательные компоненты для запуска (демонстрация)

1. **Git** — клонирование репозитория.
2. **Python 3.11+** (рекомендуется 3.12) — backend.
3. **Node.js 18+** и **npm** — frontend.
4. **PostgreSQL 14+** (или Docker Desktop для `docker compose`).
5. Файлы конфигурации: `backend/.env`, `.env` (из `.env.example`).
6. Восстановленная или созданная БД `attendance_db` (см. `DATABASE_SETUP.md`).
7. Запуск API: `uvicorn` на порту **8000**.
8. Запуск SPA: `npm start` на порту **3000**.

## 8. Демо-учётные записи (после сида)

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | admin@imsit.ru | admin123 |
| Преподаватель | teacher@imsit.ru | teacher123 |
| Студент | student@imsit.ru | student123 |

## 9. Связанные документы

- `FRONTEND_SETUP.md` — установка и запуск React.
- `DATABASE_SETUP.md` — PostgreSQL, таблицы, восстановление.
- `DEPLOY_TO_NOTEBOOK.md` — пошаговый перенос на ноутбук.
- `MIGRATION_CHECKLIST.md` — чек-лист и типичные проблемы.
