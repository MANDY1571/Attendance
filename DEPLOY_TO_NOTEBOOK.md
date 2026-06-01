# Перенос проекта на ноутбук (демонстрация)

Пошаговая инструкция: клонирование из GitHub → PostgreSQL → Backend → Frontend.

---

## 1. Установка ПО

| Компонент | Версия | Загрузка |
|-----------|--------|----------|
| Git | актуальная | https://git-scm.com/download/win |
| Python | 3.11+ (рекомендуется 3.12) | https://www.python.org/downloads/ |
| Node.js | 18 LTS или 20 LTS | https://nodejs.org/ |
| PostgreSQL | 14+ **или** Docker Desktop | https://www.postgresql.org/download/windows/ / https://www.docker.com/products/docker-desktop |

При установке Python отметьте **«Add Python to PATH»**.

Для PostgreSQL запомните пароль суперпользователя `postgres` (если ставите локально).

Добавьте в PATH (если не добавлено автоматически):

- `C:\Program Files\PostgreSQL\16\bin` — для `psql` и `pg_dump`

---

## 2. Клонирование репозитория

```bash
git clone <repository_url>
cd frontend
```

Замените `<repository_url>` на URL вашего репозитория GitHub.

---

## 3. Настройка PostgreSQL

### Вариант A — Docker (проще)

```bash
docker compose up -d db
```

База `attendance_db` с пользователем `attendance` / `attendance` поднимется автоматически.

### Вариант B — локальный PostgreSQL

См. `DATABASE_SETUP.md` — создание пользователя и базы.

### Восстановление данных со старого компьютера

1. Скопируйте файл `backup.sql` (созданный `create_backup.bat` на старом ПК) в корень проекта.
2. Выполните:

```bat
restore_backup.bat
```

Если backup нет — после создания пустой БД достаточно запустить backend (таблицы и демо-данные создадутся сами).

---

## 4. Настройка Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Отредактируйте `backend\.env`:

```env
DATABASE_URL=postgresql://attendance:attendance@localhost:5432/attendance_db
SECRET_KEY=замените-на-длинную-случайную-строку
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
CORS_ORIGINS=http://localhost:3000
```

Установка из корня (альтернатива):

```bash
pip install -r requirements.txt
```

(файл в корне ссылается на `backend/requirements.txt`)

### Запуск Backend

Из каталога **`backend`** с активированным venv:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Проверка:

- http://127.0.0.1:8000/health → `{"status":"ok"}`
- http://127.0.0.1:8000/docs → Swagger UI

Оставьте окно терминала открытым.

### Backend через Docker (API + БД)

Из корня репозитория:

```bash
docker compose up --build
```

Frontend при этом всё равно запускается отдельно через `npm start`.

---

## 5. Настройка Frontend

Новый терминал, **корень репозитория**:

```bash
copy .env.example .env
npm install
```

Убедитесь в `.env`:

```env
REACT_APP_API_URL=http://localhost:8000
```

### Запуск Frontend

```bash
npm start
```

Браузер: **http://localhost:3000**

> Команда **`npm run dev`** в этом проекте не используется (Create React App).

---

## 6. Вход в приложение

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | admin@imsit.ru | admin123 |
| Преподаватель | teacher@imsit.ru | teacher123 |
| Студент | student@imsit.ru | student123 |

---

## 7. Краткий чек-лист запуска

1. PostgreSQL работает (`docker compose up -d db` или служба Windows).
2. `backend\.env` настроен на PostgreSQL.
3. Backend: `uvicorn` на порту 8000.
4. `.env` в корне: `REACT_APP_API_URL=http://localhost:8000`.
5. `npm start` → порт 3000.

---

## 8. Создание backup перед уходом со старого ПК

```bat
create_backup.bat
```

Передайте `backup.sql` на ноутбук (не через Git).

---

## 9. Дополнительная документация

- `PROJECT_ANALYSIS.md` — структура и стек
- `FRONTEND_SETUP.md` — детали по React
- `DATABASE_SETUP.md` — таблицы, pgAdmin, psql
- `MIGRATION_CHECKLIST.md` — проблемы и решения
- `README.md` — обзор функций и тестов
