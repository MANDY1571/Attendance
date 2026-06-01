# Настройка PostgreSQL

Проект **«ИМСИТ — Учёт посещаемости»** использует реляционную БД через SQLAlchemy. Для демонстрации на ноутбуке рекомендуется **PostgreSQL**; SQLite подходит только для быстрой локальной разработки без переноса данных.

## Параметры по умолчанию (Docker Compose)

| Параметр | Значение |
|----------|----------|
| Имя БД | `attendance_db` |
| Пользователь | `attendance` |
| Пароль | `attendance` |
| Хост | `localhost` |
| Порт | `5432` |
| URL | `postgresql://attendance:attendance@localhost:5432/attendance_db` |

## Таблицы и связи

Схема определяется в `backend/app/models.py`. Основные сущности:

| Таблица | Назначение |
|---------|------------|
| `users` | Учётные записи (admin / teacher / student) |
| `groups` | Учебные группы |
| `students` | Профили студентов → `users`, `groups` |
| `teachers` | Профили преподавателей → `users`, опционально `groups` |
| `disciplines` | Дисциплины → `teachers` |
| `attendance` | Записи посещаемости → student, group, discipline, user (marked_by) |
| `schedule_entries` | Расписание → `groups` |
| `discipline_grades` | Оценки → student, discipline |
| `attendance_audit` | Журнал изменений посещаемости |

Связи (упрощённо):

```
users 1──1 students
users 1──1 teachers
groups 1──* students
groups 1──* attendance
teachers 1──* disciplines
students 1──* attendance
disciplines 1──* attendance
groups 1──* schedule_entries
```

## Миграции

- **Alembic** указан в `requirements.txt`, но отдельная папка миграций в репозитории **не используется**.
- При каждом старте API:
  1. `Base.metadata.create_all()` — создание отсутствующих таблиц;
  2. `ensure_schema()` в `backend/app/services/db_migrate.py` — добавление новых колонок (например `avatar_url`, `assigned_group_id`);
  3. `seed_database()` — демо-данные, если таблица `users` пуста.

Для **новой пустой** БД достаточно создать базу и запустить backend — таблицы и сид создадутся автоматически.

Для **переноса с данными** используйте `backup.sql` и `restore_backup.bat` (см. ниже).

---

## Создание базы данных

### Вариант A: Docker Compose (рекомендуется)

```bash
docker compose up -d db
```

База `attendance_db` создаётся автоматически из переменных `POSTGRES_*` в `docker-compose.yml`.

### Вариант B: Локальный PostgreSQL (pgAdmin 4 или psql)

Подключитесь под суперпользователем (часто `postgres`) и выполните:

```sql
CREATE USER attendance WITH PASSWORD 'attendance';
CREATE DATABASE attendance_db OWNER attendance;
GRANT ALL PRIVILEGES ON DATABASE attendance_db TO attendance;
```

Для Windows с установкой «только postgres» можно использовать одного пользователя `postgres` и изменить `DATABASE_URL`:

```env
DATABASE_URL=postgresql://postgres:ВАШ_ПАРОЛЬ@localhost:5432/attendance_db
```

---

## Восстановление базы из backup.sql

### Через pgAdmin 4

1. Создайте базу `attendance_db` (если ещё нет).
2. ПКМ по базе → **Restore…** (или Query Tool).
3. Для plain SQL (`backup.sql`): откройте **Query Tool**, выполните `\i` не всегда доступен — проще **Tools → Restore** или вставьте выполнение через psql (см. ниже).
4. Альтернатива: **Query Tool** → откройте файл `backup.sql` → Execute (F5) для небольших дампов.

Для больших файлов надёжнее командная строка.

### Через командную строку (Windows)

Из корня репозитория (после настройки `restore_backup.bat`):

```bat
restore_backup.bat
```

Или вручную:

```bash
psql -h localhost -p 5432 -U attendance -d attendance_db -f backup.sql
```

Перед этим задайте пароль:

```bat
set PGPASSWORD=attendance
```

### После восстановления

1. Проверьте `backend/.env` → `DATABASE_URL`.
2. Запустите backend: `uvicorn app.main:app --reload --port 8000`.
3. При необходимости один раз проверьте логи — `ensure_schema` добавит недостающие колонки без удаления данных.

---

## Создание резервной копии (на старом компьютере)

### Скрипт

```bat
create_backup.bat
```

### Вручную (pg_dump)

```bash
pg_dump -h localhost -p 5432 -U attendance -d attendance_db -F p -f backup.sql
```

### Через pgAdmin 4

1. ПКМ по базе `attendance_db` → **Backup…**
2. Format: **Plain**
3. Filename: `backup.sql`
4. Encoding: UTF8 → **Backup**

> Файл `backup.sql` **не коммитьте** в Git (добавлен в `.gitignore`). Передавайте архивом, USB или облаком.

---

## Первый запуск без backup (пустая БД)

1. Создайте `attendance_db`.
2. Настройте `backend/.env` с `DATABASE_URL` на PostgreSQL.
3. Запустите API из каталога `backend`:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

4. Откройте http://localhost:8000/docs — API должен отвечать.
5. Войдите в приложение учёткой `admin@imsit.ru` / `admin123`.

Дополнительно подгружаются студенты группы ИСИП-07 и расписание из `backend/data/` (если не задан `SKIP_EXTRA_SEED=1`).

---

## SQLite (только для разработки)

В `backend/.env`:

```env
DATABASE_URL=sqlite:///./attendance.db
```

Файл `attendance.db` создаётся в каталоге `backend/`. **Не подходит** для переноса через `pg_dump`; для демонстрации на ноутбуке используйте PostgreSQL.
