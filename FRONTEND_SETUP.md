# Настройка и запуск Frontend

Frontend — одностраничное приложение (SPA) на **React 19** и **Create React App** (`react-scripts`), UI на **Material UI 7**.

## Требования

- Node.js **18.x** или **20.x** (LTS)
- npm (поставляется с Node.js)

Проверка:

```bash
node -v
npm -v
```

## Установка зависимостей

Из **корня репозитория** (где лежит `package.json`):

```bash
npm install
```

> При `postinstall` может устанавливаться Chromium для Playwright — это нормально для E2E. Для демонстрации приложения E2E не обязателен.

## Переменные окружения

Создайте файл `.env` в корне репозитория (рядом с `package.json`):

```bash
copy .env.example .env
```

Минимально необходимо:

```env
REACT_APP_API_URL=http://localhost:8000
```

Если backend запущен на другом хосте/порту — измените URL. После изменения `.env` перезапустите `npm start`.

## Запуск в режиме разработки

```bash
npm start
```

Приложение откроется по адресу: **http://localhost:3000**

> В этом проекте используется **`npm start`**, а не `npm run dev` (это не Vite).

## Сборка production

```bash
npm run build
```

Результат — каталог `build/`. Для статической раздачи нужен веб-сервер (nginx, IIS и т.д.) и настроенный `REACT_APP_API_URL` на этапе сборки.

## Другие полезные команды

| Команда | Назначение |
|---------|------------|
| `npm run test:unit` | Unit-тесты (Jest) |
| `npm run test:api` | pytest backend (Windows: путь к `.venv`) |
| `npm run test:e2e` | Playwright E2E (нужен запущенный backend) |
| `npm run build:e2e` | Сборка с API `http://127.0.0.1:8001` для E2E |

## Порядок запуска вместе с Backend

1. Запустите PostgreSQL (или `docker compose up db`).
2. Запустите backend на порту **8000** (см. `DEPLOY_TO_NOTEBOOK.md`).
3. Убедитесь, что `REACT_APP_API_URL` указывает на API.
4. Выполните `npm start`.

## Возможные проблемы

| Симптом | Решение |
|---------|---------|
| CORS / сетевые ошибки | Проверьте `CORS_ORIGINS` в `backend/.env` — должен быть `http://localhost:3000` |
| 401 на все запросы | Войдите через `/login`; проверьте, что API доступен |
| Порт 3000 занят | Закройте другой процесс или согласитесь на другой порт (CRA спросит) |
| Старый кэш после смены `.env` | Остановите `npm start` и запустите снова |
