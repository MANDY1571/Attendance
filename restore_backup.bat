@echo off
chcp 65001 >nul
setlocal

REM =============================================================================
REM Восстановление PostgreSQL из backup.sql
REM Файл backup.sql должен лежать в корне репозитория (рядом с этим скриптом).
REM =============================================================================

set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=attendance_db
set DB_USER=attendance
set DB_PASSWORD=attendance

set BACKUP_FILE=backup.sql

if not exist "%BACKUP_FILE%" (
  echo ERROR: File not found: %BACKUP_FILE%
  echo Создайте backup на старом ПК командой create_backup.bat или через pgAdmin.
  exit /b 1
)

echo Restoring %BACKUP_FILE% into %DB_NAME% ...

set PGPASSWORD=%DB_PASSWORD%
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f "%BACKUP_FILE%"

if errorlevel 1 (
  echo.
  echo ERROR: psql restore failed.
  echo - Создайте пустую базу: CREATE DATABASE attendance_db;
  echo - Проверьте права пользователя %DB_USER%.
  exit /b 1
)

echo.
echo Restore completed. Start backend and verify http://localhost:8000/health
endlocal
