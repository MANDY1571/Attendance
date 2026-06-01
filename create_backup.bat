@echo off
chcp 65001 >nul
setlocal

REM =============================================================================
REM Резервная копия PostgreSQL для проекта "ИМСИТ - Учёт посещаемости"
REM Перед запуском отредактируйте переменные ниже под вашу установку.
REM =============================================================================

set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=attendance_db
set DB_USER=attendance
set DB_PASSWORD=attendance

set BACKUP_FILE=backup.sql

echo Creating backup: %BACKUP_FILE%
echo Database: %DB_NAME% on %DB_HOST%:%DB_PORT%

set PGPASSWORD=%DB_PASSWORD%
pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -F p -f "%BACKUP_FILE%"

if errorlevel 1 (
  echo.
  echo ERROR: pg_dump failed.
  echo - Убедитесь, что PostgreSQL запущен.
  echo - Проверьте DB_USER / DB_PASSWORD / DB_NAME.
  echo - pg_dump должен быть в PATH ^(установите PostgreSQL client tools^).
  exit /b 1
)

echo.
echo Backup saved to: %CD%\%BACKUP_FILE%
endlocal
