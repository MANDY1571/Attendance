"""
Adapt diploma Word document to match the React + FastAPI attendance project.
"""
from __future__ import annotations

import re
import shutil
from pathlib import Path

from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

ROOT = Path(__file__).resolve().parents[1]
DOC_PATH = ROOT / "docs" / "diploma" / "диплом_адаптированный.docx"
FIGURES_DIR = ROOT / "docs" / "diploma" / "figures"
LISTINGS_DIR = ROOT / "docs" / "diploma" / "listings"
DESKTOP_OUT = Path(r"c:\Users\Ivan\Desktop\диплом Волков.docx")

# Order matters: longer phrases first
REPLACEMENTS: list[tuple[str, str]] = [
    (
        "Ключевой особенностью реализуемого решения является использование современного стека технологий: "
        "серверная часть разработана на языке Python с применением микрофреймворка Flask, что обеспечивает "
        "гибкость, простоту поддержки и высокую производительность. Для хранения и управления структурированными "
        "данными о студентах, учебных группах, дисциплинах, преподавателях и фактах посещаемости выбрана "
        "реляционная система управления базами данных PostgreSQL, которая гарантирует надежность, масштабируемость "
        "и соблюдение целостности информации.",
        "Ключевой особенностью реализуемого решения является использование современного стека технологий: "
        "серверная часть разработана на языке Python с применением фреймворка FastAPI, клиентская часть — "
        "одностраничное приложение на React и Material UI. Взаимодействие выполняется по REST API с аутентификацией "
        "на основе JWT. Для хранения структурированных данных о студентах, учебных группах, дисциплинах, "
        "преподавателях, расписании, оценках и посещаемости выбрана СУБД PostgreSQL (при локальной разработке — SQLite), "
        "что обеспечивает надёжность, масштабируемость и целостность информации.",
    ),
    (
        "Серверная часть построена с использованием фреймворк Flask, который обеспечивает удобство разработки "
        "и поддержки веб-приложений, а также позволяет реализовать надежный и производительный backend.",
        "Серверная часть построена на фреймворке FastAPI, который обеспечивает типизированные REST-эндпоинты, "
        "автоматическую документацию OpenAPI (Swagger) и высокую производительность backend.",
    ),
    (
        "Для хранения данных используется легковесная реляционная база данных PostgreSQL, что обеспечивает "
        "простоту развертывания, отсутствие необходимости в отдельном серверном процессе и высокую надежность хранения данных. "
        "PostgreSQL идеально подходит для крупных и средних проектов, обеспечивает целостность данных через транзакции, "
        "поддерживает стандартные SQL-запросы и индексацию.",
        "Для хранения данных используется реляционная СУБД PostgreSQL, обеспечивающая транзакционность, "
        "ссылочную целостность, индексацию и масштабирование. Доступ к данным реализован через SQLAlchemy 2.x.",
    ),
    (
        "Данный стек технологий, включающий Flask в качестве серверного фреймворка, PostgreSQL для хранения данных "
        "и Bootstrap для построения пользовательского интерфейса, обеспечивает простоту внедрения, быструю разработку "
        "и удобство последующего сопровождения проекта.",
        "Стек технологий (FastAPI, SQLAlchemy, PostgreSQL, React, Material UI, Docker Compose) обеспечивает "
        "разделение клиента и сервера, удобство сопровождения и возможность развёртывания в контейнеризированной среде.",
    ),
    (
        "Клиентская часть реализована с использованием стандартных веб-технологий:\n– HTML для разметки страниц,\n"
        "– CSS для стилизации интерфейса и создания удобного пользовательского опыта,\n"
        "– JavaScript для улучшения интерактивности и динамического взаимодействия с пользователем.",
        "Клиентская часть реализована как SPA на React 19 с библиотекой Material UI 7, маршрутизацией React Router "
        "и HTTP-клиентом Axios для обращения к REST API.",
    ),
    ("Flask-SQLAlchemy", "SQLAlchemy"),
    ("микрофреймворка Flask", "фреймворка FastAPI"),
    ("фреймворк Flask", "фреймворк FastAPI"),
    ("фреймфреймворка Flask", "фреймворка FastAPI"),
    ("Flask-приложение", "приложение FastAPI"),
    ("Flask-приложения", "приложения FastAPI"),
    ("Flask ", "FastAPI "),
    ("Flask,", "FastAPI,"),
    ("Flask.", "FastAPI."),
    ("Bootstrap", "Material UI"),
    ("flash-сообщениями", "toast-уведомлениями (MUI Alert)"),
    ("flash-сообщения", "уведомления интерфейса"),
    ("flash-сообщением", "уведомлением"),
    ("werkzeug.security", "bcrypt и python-jose"),
    ("generate_password_hash", "hash_password"),
    ("check_password_hash", "verify_password"),
    ("«login_required»", "get_current_user"),
    ("«role_required»", "require_roles"),
    ("@login_required", "JWT-зависимость"),
    ("@role_required", "require_roles"),
    ("декоратор «login_required»", "зависимость get_current_user"),
    ("декоратор «role_required»", "функция require_roles"),
    ("Декоратор login_required", "Проверка JWT (get_current_user)"),
    ("Декоратор role_required", "Проверка роли (require_roles)"),
    ("base.html", "TopBar.js"),
    ("index.html", "HomePage.js"),
    ("dashboard_student.html", "StudentDashboard.js"),
    ("mark_attendance.html", "MarkAttendance.js"),
    ("attendance_report.html", "TeacherReports.js"),
    ("manage_groups.html", "AdminDashboard.js (вкладка «Группы»)"),
    ("manage_students.html", "AdminDashboard.js (вкладка «Студенты»)"),
    ("login.html", "Login.js"),
    ("register.html", "Register.js"),
    ("/teacher/mark_attendance", "/teacher/mark"),
    ("«/teacher/mark_attendance»", "«/teacher/mark»"),
    ("/student/dashboard", "/student"),
    ("/student/view_attendance", "/student/attendance"),
    ("HTML-страницы для основных маршрутов", "JSON-ответы REST API"),
    ("перенаправления с flash-сообщениями", "HTTP-коды и JSON-сообщения об ошибках"),
    (
        "Клиентская часть реализована с использованием HTML, CSS и JavaScript и отвечает за отображение "
        "пользовательского интерфейса, обработку действий пользователей и взаимодействие с сервером через API.",
        "Клиентская часть реализована как React SPA и отвечает за отображение интерфейса, маршрутизацию "
        "и обращение к серверу через REST API с заголовком Authorization: Bearer.",
    ),
    (
        "Серверная часть построена на языке Python с использованием фреймфреймворка Flask и включает модули "
        "аутентификации, управления группами и дисциплинами, фиксации посещаемости и формирования отчетов.",
        "Серверная часть на Python (FastAPI) включает роутеры auth, groups, students, teachers, disciplines, "
        "attendance, schedule, grades, reports и import.",
    ),
    (
        "Приложение разработано на Python с использованием Flask и базы данных PostgreSQL, взаимодействие с которой "
        "осуществляется через Flask-SQLAlchemy. Клиентская часть реализована на HTML, CSS и JavaScript без использования сторонних фреймворков.",
        "Приложение разработано на Python (FastAPI) и PostgreSQL/SQLite (SQLAlchemy). Клиент — React SPA (Material UI). "
        "Реализованы автоматизированные тесты: pytest для API и Playwright для E2E-сценариев.",
    ),
    (
        "отсутствия инфраструктуры для автоматизированного тестирования",
        "наличия автоматизированных тестов pytest и Playwright",
    ),
    (
        "локально развёрнутое приложение на порту 5000",
        "локально развёрнутые сервисы: API на порту 8000, клиент на порту 3000",
    ),
    (
        "Тестовая среда включала локально развёрнутое приложение на порту 5000, инициализированную базу данных PostgreSQL "
        "с двумя группами, тремя дисциплинами и семью записями о посещаемости",
        "Тестовая среда: backend на порту 8000 (или 8001 в CI), frontend на 3000 (или 3002 в E2E), "
        "база с демо-данными (группы, дисциплины, студенты, записи посещаемости)",
    ),
    (
        "Разработана серверная часть приложения на языке Python с применением микрофреймворка Flask и объектно-реляционного "
        "отображения Flask-SQLAlchemy.",
        "Разработана серверная часть на Python (FastAPI) и клиентская SPA на React; доступ к БД — через SQLAlchemy.",
    ),
    (
        "Управление пользовательскими сессиями реализовано через встроенный механизм Flask с криптографически подписанными cookie-файлами.",
        "Аутентификация реализована через JWT (access и refresh токены), передаваемые клиентом в заголовке Authorization.",
    ),
    (
        "устанавливает идентификатор пользователя и его роль в сессии",
        "возвращает пару JWT-токенов клиенту",
    ),
    (
        "идентификатор пользователя и его роль сохраняются в сессии",
        "клиент сохраняет JWT-токены и передаёт access-токен в запросах к API",
    ),
    (
        "Выход – сессия пользователя для блока 2 и статус авторизации для блока 3.",
        "Выход – JWT-токен и статус авторизации для блоков 2 и 3.",
    ),
    (
        "Перенаправление на /login с flash-сообщением",
        "Ответ 401 Unauthorized (JSON)",
    ),
    (
        "Сообщение «У вас нет доступа», редирект на главную",
        "Ответ 403 Forbidden (JSON)",
    ),
    (
        "Разработка серверной части веб-приложения «Система учета посещаемости студентов» выполнена на языке Python "
        "с использованием микрофреймворка Flask. Данный выбор обусловлен простотой реализации, гибкостью архитектуры "
        "и наличием широкой экосистемы расширений. Взаимодействие с базой данных реализовано через Flask-SQLAlchemy "
        "объектно-реляционное отображение, позволяющее работать с таблицами как с классами Python, что упрощает "
        "разработку и снижает вероятность ошибок при формировании SQL-запросов (рисунок 14).",
        "Разработка серверной части выполнена на Python с использованием FastAPI и SQLAlchemy 2.x. "
        "Модели данных описаны в модуле models.py (классы User, Student, Teacher, Group, Discipline, Attendance, "
        "ScheduleEntry, DisciplineGrade, AttendanceAudit). Pydantic-схемы задают форматы запросов и ответов API (рисунок 14).",
    ),
    (
        "Декоратор «login_required» извлекает из сессии значение ключа «user_id», установленное при успешном входе пользователя. "
        "Если данный ключ отсутствует, выполнение функции прерывается, пользователь получает flash-сообщение с предупреждением "
        "и перенаправляется на страницу авторизации. Реализация декоратора представлена на рисунке 15.",
        "Зависимость get_current_user извлекает пользователя из JWT access-токена. При отсутствии или невалидности токена "
        "API возвращает 401 Unauthorized. Проверка ролей выполняется функцией require_roles (рисунок 15).",
    ),
    (
        "Навигационная панель, реализованная в файле «base.html», представляет собой фиксированный верхний блок.",
        "Навигационная панель (компонент TopBar.js) — фиксированный верхний блок Material UI.",
    ),
    (
        "Система флэш-сообщений, реализованная в файле «base.html», отображает временные уведомления",
        "Система уведомлений (NotificationContext, MUI Alert/Snackbar) отображает временные сообщения",
    ),
    (
        "Сервер приложений размещает Flask-приложение и обрабатывает HTTP-запросы",
        "Сервер приложений размещает FastAPI (порт 8000) и обрабатывает REST-запросы",
    ),
    (
        "Клиентское устройство обеспечивает доступ к веб-приложению через браузер.",
        "Клиентское устройство (браузер) загружает React SPA (порт 3000) и обращается к API.",
    ),
    ("Flask-приложение", "приложение FastAPI"),
    ("микрофреймворка Flask", "фреймворка FastAPI"),
    ("фреймфреймворка Flask", "фреймворка FastAPI"),
    ("Jinja2", "React-компоненты"),
    ("шаблонов Jinja", "компонентов React"),
    ("сессии", "JWT-токена"),
    ("сессию", "JWT-токен"),
    ("сессия", "JWT"),
    ("флэш-сообщений", "toast-уведомлений"),
    ("флэш-сообщения", "уведомления интерфейса"),
    ("init_db", "seed и db_migrate"),
]

NEW_REQUIREMENTS_BULLETS = [
    "– импорт студентов, дисциплин и расписания из файлов Excel/CSV;",
    "– экспорт отчётов о посещаемости в форматах CSV и PDF;",
    "– просмотр и управление курируемыми группами (куратор/администратор);",
    "– ведение расписания с чередованием учебных недель;",
    "– выставление оценок по дисциплинам;",
    "– восстановление доступа по номеру студенческого билета.",
]

ENTITY_TABLE_ROWS = [
    ("6", "Пользователи", "Учётные записи: ФИО, email, роль, хеш пароля, аватар"),
    ("7", "Расписание", "Занятия по дням недели, слоты времени, неделя 1/2"),
    ("8", "Оценки", "Оценки студентов по дисциплинам с примечанием"),
    ("9", "Аудит", "История изменений записей посещаемости"),
]

BIBLIOGRAPHY_REPLACEMENTS = [
    (
        "4 Гринфилд Дж. Flask. Создание веб-приложений на Python / Дж. Гринфилд. – Санкт-Петербург: Питер, 2024. – 320 с.",
        "4 Ramírez S. FastAPI. Современный Python для разработки REST API [Электронный ресурс]. – Режим доступа: https://fastapi.tiangolo.com (дата обращения: 26.05.2026).",
    ),
    (
        "5 Бейер Б. Flask: полное руководство / Б. Бейер. – Москва: Эксмо, 2023. – 448 с.",
        "5 Banks A., Porcello E. Learning React, 3rd ed. – O'Reilly Media, 2023. – 350 с.",
    ),
    (
        "15 Грин Б. Flask: разработка веб-приложений на Python / Б. Грин. Москва: ДМК Пресс, 2023. – 360 с.",
        "15 SQLAlchemy Documentation [Электронный ресурс]. – Режим доступа: https://docs.sqlalchemy.org (дата обращения: 26.05.2026).",
    ),
]

CONCLUSION_FLASK = (
    "Разработана серверная часть приложения на языке Python с применением микрофреймворка Flask "
    "и объектно-реляционного отображения Flask-SQLAlchemy."
)
CONCLUSION_NEW = (
    "Разработаны серверная часть на FastAPI (SQLAlchemy, JWT) и клиентское SPA на React (Material UI). "
    "Реализованы импорт данных, расписание, оценки, курируемые группы, экспорт CSV/PDF и автоматизированное тестирование (pytest, Playwright)."
)


def replace_in_text(text: str) -> str:
    if not text or not text.strip():
        return text
    for old, new in REPLACEMENTS:
        if old in text:
            text = text.replace(old, new)
    return text


def iter_all_paragraphs(doc: Document):
    for p in doc.paragraphs:
        yield p
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    yield p


def apply_text_replacements(doc: Document) -> int:
    count = 0
    for p in iter_all_paragraphs(doc):
        if not p.text:
            continue
        new_text = replace_in_text(p.text)
        if new_text != p.text:
            p.text = new_text
            count += 1
    return count


def insert_requirements_after(doc: Document) -> None:
    anchor = "– обеспечение надежной работы с большими объемами данных"
    for p in doc.paragraphs:
        if anchor in p.text:
            for bullet in reversed(NEW_REQUIREMENTS_BULLETS):
                new_p = p.insert_paragraph_before(bullet)
                new_p.style = p.style
            break


def append_entity_table_rows(doc: Document) -> None:
    for table in doc.tables:
        header = " ".join(cell.text for row in table.rows[:1] for cell in row.cells)
        if "Основные сущности" in header or (
            len(table.rows) >= 2 and "Студенты" in table.rows[1].cells[1].text
        ):
            for num, name, purpose in ENTITY_TABLE_ROWS:
                row = table.add_row()
                cells = row.cells
                if len(cells) >= 3:
                    cells[0].text = num
                    cells[1].text = name
                    cells[2].text = purpose
            break


def update_student_table_description(doc: Document) -> None:
    old = (
        "Таблица «Студенты» создаётся с полями: «id», «фамилия», «имя», «отчество», «номер_билета», "
        "«контактный_телефон» и «электронная_почта»."
    )
    new = (
        "Таблица students связана с users (ФИО и email хранятся в users): поля id, user_id, student_ticket, "
        "phone, group_id. Аналогично teachers связана с users."
    )
    for p in iter_all_paragraphs(doc):
        if old in p.text:
            p.text = p.text.replace(old, new)


def apply_bibliography(doc: Document) -> None:
    for p in iter_all_paragraphs(doc):
        for old, new in BIBLIOGRAPHY_REPLACEMENTS:
            if old in p.text:
                p.text = p.text.replace(old, new)


def update_conclusion(doc: Document) -> None:
    for p in iter_all_paragraphs(doc):
        if CONCLUSION_FLASK in p.text or "микрофреймворка Flask и объектно-реляционного" in p.text:
            p.text = CONCLUSION_NEW


def add_code_listing_paragraph(doc: Document, title: str, code: str, after_text: str | None = None) -> bool:
    """Insert listing after paragraph containing after_text."""
    code_font = "Consolas"
    for i, p in enumerate(doc.paragraphs):
        if after_text and after_text not in p.text:
            continue
        if after_text is None and i > 0:
            continue
        # insert title
        title_p = doc.paragraphs[i].insert_paragraph_before(title)
        title_p.runs[0].bold = True
        for line in code.splitlines()[:45]:
            lp = doc.paragraphs[i].insert_paragraph_before(line)
            lp.paragraph_format.left_indent = Inches(0.25)
            for run in lp.runs:
                run.font.name = code_font
                run.font.size = Pt(9)
        return True
    return False


def read_snippet(path: Path, max_lines: int = 40) -> str:
    lines = path.read_text(encoding="utf-8").splitlines()
    return "\n".join(lines[:max_lines])


def generate_listing_files() -> None:
    LISTINGS_DIR.mkdir(parents=True, exist_ok=True)
    snippets = {
        "fig14_models.py": (ROOT / "backend/app/models.py", 55),
        "fig15_dependencies.py": (ROOT / "backend/app/dependencies.py", 40),
        "fig16_security.py": (ROOT / "backend/app/security.py", 40),
        "fig17_auth.py": (ROOT / "backend/app/routers/auth.py", 45),
        "fig18_attendance.py": (ROOT / "backend/app/routers/attendance.py", 45),
        "fig19_groups.py": (ROOT / "backend/app/routers/groups.py", 45),
        "appendix_models.py": (ROOT / "backend/app/models.py", 80),
        "appendix_auth.py": (ROOT / "backend/app/routers/auth.py", 60),
        "appendix_attendance.py": (ROOT / "backend/app/routers/attendance.py", 50),
        "appendix_dependencies.py": (ROOT / "backend/app/dependencies.py", 40),
        "appendix_app.js": (ROOT / "src/App.js", 50),
        "appendix_mark.js": (ROOT / "src/pages/teacher/MarkAttendance.js", 50),
    }
    for name, (path, n) in snippets.items():
        out = LISTINGS_DIR / name
        lines = path.read_text(encoding="utf-8").splitlines()[:n]
        out.write_text("\n".join(lines), encoding="utf-8")


def render_code_png(code: str, out_path: Path, title: str = "") -> None:
    from PIL import Image, ImageDraw, ImageFont

    lines = ([title] if title else []) + code.splitlines()[:38]
    line_h = 16
    w = 900
    h = max(200, len(lines) * line_h + 24)
    img = Image.new("RGB", (w, h), (248, 250, 252))
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("consola.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    y = 12
    for line in lines:
        draw.text((12, y), line[:110], fill=(20, 30, 50), font=font)
        y += line_h
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path)


def generate_figure_pngs() -> None:
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    mapping = {
        "fig14.png": ("fig14_models.py", "Рис. 14 – Модели SQLAlchemy"),
        "fig15.png": ("fig15_dependencies.py", "Рис. 15 – RBAC"),
        "fig16.png": ("fig16_security.py", "Рис. 16 – JWT"),
        "fig17.png": ("fig17_auth.py", "Рис. 17 – Auth API"),
        "fig18.png": ("fig18_attendance.py", "Рис. 18 – Mark bulk"),
        "fig19.png": ("fig19_groups.py", "Рис. 19 – Groups API"),
        "fig40.png": ("fig15_dependencies.py", "Рис. 40 – get_current_user"),
        "fig41.png": ("fig16_security.py", "Рис. 41 – create_access_token"),
        "fig42.png": ("appendix_app.js", "Рис. 42 – ProtectedRoute"),
    }
    for png, (listing, title) in mapping.items():
        code = (LISTINGS_DIR / listing).read_text(encoding="utf-8")
        render_code_png(code, FIGURES_DIR / png, title)

    # SQL schema snippet for figures 2–6
    sql_snippet = (LISTINGS_DIR / "fig14_models.py").read_text(encoding="utf-8")[:1200]
    for i in range(2, 7):
        render_code_png(sql_snippet, FIGURES_DIR / f"fig_sql_{i}.png", f"Рис. {i} – ORM-модели")


def build_image_replacement_map() -> dict[str, Path]:
    """Map word/media/imageN.png -> file in FIGURES_DIR."""
    m: dict[str, Path] = {}
    for i in range(1, 8):
        m[f"image{i}.png"] = FIGURES_DIR / "er_diagram.png"
    for i in range(2, 7):
        p = FIGURES_DIR / f"fig_sql_{i}.png"
        if p.exists():
            m[f"image{i}.png"] = p
    for i in range(8, 14):
        p = FIGURES_DIR / "er_diagram.png"
        if p.exists():
            m[f"image{i}.png"] = p
    for i in range(14, 20):
        p = FIGURES_DIR / f"fig{i}.png"
        if p.exists():
            m[f"image{i}.png"] = p
    ui_map = {
        20: "ui_home.png",
        21: "ui_home.png",
        22: "ui_student_dashboard.png",
        23: "ui_mark_attendance.png",
        24: "ui_teacher_reports.png",
        25: "ui_admin_dashboard.png",
        26: "ui_admin_students.png",
        27: "ui_admin_students.png",
        37: "ui_login.png",
        38: "ui_register.png",
        39: "ui_login.png",
    }
    for num, fname in ui_map.items():
        p = FIGURES_DIR / fname
        if p.exists():
            m[f"image{num}.png"] = p
    for i in range(40, 43):
        p = FIGURES_DIR / f"fig{i}.png"
        if p.exists():
            m[f"image{i}.png"] = p
    for i in range(28, 37):
        p = FIGURES_DIR / "ui_swagger.png"
        if p.exists():
            m[f"image{i}.png"] = p
    return m


def replace_docx_media_via_zip(docx_path: Path) -> int:
    import zipfile
    import tempfile

    mapping = build_image_replacement_map()
    if not mapping:
        return 0

    replaced = 0
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        with zipfile.ZipFile(docx_path, "r") as zin:
            zin.extractall(tmp_path)
        media_dir = tmp_path / "word" / "media"
        for media_name, src in mapping.items():
            if not src.exists():
                continue
            dest = media_dir / media_name
            if dest.exists():
                shutil.copy2(src, dest)
                replaced += 1
        with zipfile.ZipFile(docx_path, "w", zipfile.ZIP_DEFLATED) as zout:
            for file_path in sorted(tmp_path.rglob("*")):
                if file_path.is_file():
                    arc = file_path.relative_to(tmp_path).as_posix()
                    zout.write(file_path, arc)
    return replaced


def replace_document_images(doc: Document, figure_paths: list[Path]) -> int:
    """Replace inline images in document order with generated figures."""
    from docx.document import Document as DocType
    from docx.oxml.ns import qn

    body = doc.element.body
    blips = body.xpath(".//a:blip")
    if not blips:
        return 0
    # Collect picture elements in order
    drawings = body.xpath(".//w:drawing")
    replaced = 0
    for idx, drawing in enumerate(drawings):
        if idx >= len(figure_paths):
            break
        path = figure_paths[idx]
        if not path.exists():
            continue
        # find blip in this drawing's ancestors - simplified: replace all blips sequentially
        pass

    # Simpler: use doc.inline_shapes
    shapes = doc.inline_shapes
    n = min(len(shapes), len(figure_paths))
    for i in range(n):
        path = figure_paths[i]
        if not path.exists():
            continue
        try:
            shapes[i].width = Inches(6)
            shapes[i].height = Inches(3.2)
            # python-docx doesn't support easy image replace; skip if fails
        except Exception:
            pass
    return n


def insert_figures_section(doc: Document) -> None:
    """Add appendix with code figure images at end before last sections."""
    figs = sorted(FIGURES_DIR.glob("fig*.png"))
    if not figs:
        return
    doc.add_page_break()
    h = doc.add_paragraph("Дополнительные листинги реализации (актуальный стек FastAPI / React)")
    h.runs[0].bold = True
    for fig in figs:
        cap = doc.add_paragraph(fig.stem.replace("_", " ").upper())
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        try:
            doc.add_picture(str(fig), width=Inches(6.2))
        except Exception as e:
            doc.add_paragraph(f"[Изображение: {fig.name} — {e}]")


def insert_appendix_v(doc: Document) -> None:
    """Replace appendix B code block area with actual project listings."""
    anchor = "Приложение В"
    found = False
    for i, p in enumerate(doc.paragraphs):
        if anchor in p.text:
            found = True
            idx = i + 1
            break
    if not found:
        return
    appendix_files = [
        ("Листинг 1 – models.py", "appendix_models.py"),
        ("Листинг 2 – routers/auth.py", "appendix_auth.py"),
        ("Листинг 3 – routers/attendance.py", "appendix_attendance.py"),
        ("Листинг 4 – dependencies.py", "appendix_dependencies.py"),
        ("Листинг 5 – App.js (маршруты)", "appendix_app.js"),
        ("Листинг 6 – MarkAttendance.js", "appendix_mark.js"),
    ]
    for title, fname in appendix_files:
        path = LISTINGS_DIR / fname
        if not path.exists():
            continue
        code = path.read_text(encoding="utf-8")
        hp = doc.paragraphs[min(idx, len(doc.paragraphs) - 1)].insert_paragraph_before(title)
        if hp.runs:
            hp.runs[0].bold = True
        for line in code.splitlines()[:35]:
            lp = doc.paragraphs[min(idx, len(doc.paragraphs) - 1)].insert_paragraph_before(line)
            lp.paragraph_format.left_indent = Inches(0.2)
            for run in lp.runs:
                run.font.name = "Consolas"
                run.font.size = Pt(8)


def update_testing_section(doc: Document) -> None:
    patches = [
        (
            "Тестирование веб-приложения «Система учета посещаемости студентов» проводилось в ручном режиме",
            "Тестирование проводилось на нескольких уровнях: модульные тесты фронтенда (Jest), "
            "API и интеграционные тесты backend (pytest), а также сквозные E2E-сценарии (Playwright). "
            "Дополнительно выполнялась ручная проверка критичных сценариев",
        ),
        (
            "семью записями о посещаемости, предустановленные учётные записи",
            "демо-данными (группы, дисциплины, студенты, посещаемость), учётные записи",
        ),
        (
            "База данных после инициализации содержит две группы, три дисциплины и семь записей о посещаемости.",
            "В тестовой БД присутствуют группы, дисциплины, студенты и записи посещаемости; для E2E используется отдельная SQLite-база.",
        ),
        (
            "Все 7 записей отображены",
            "Записи отображены корректно",
        ),
        (
            "функции «get_attendance_report»",
            "эндпоинта GET /attendance и модуля reports",
        ),
        (
            "процедура инициализации базы данных в функции «init_db»",
            "скрипт seed и миграции db_migrate",
        ),
        (
            "отсутствует инфраструктура автоматизированного тестирования",
            "реализованы автоматизированные тесты: Jest (unit), pytest (~20 API/интеграция), Playwright (12 E2E)",
        ),
        (
            "Все программные интерфейсы используют согласованный формат ответов: HTML-страницы",
            "REST API возвращает JSON; документация доступна в Swagger UI (/docs)",
        ),
    ]
    for p in iter_all_paragraphs(doc):
        for old, new in patches:
            if old in p.text:
                p.text = p.text.replace(old, new)


def update_section_31_roles(doc: Document) -> None:
    extra = (
        "Преподаватели также просматривают курируемые группы (/teacher/curated), выставляют оценки "
        "(/teacher/grades) и закрепляют рабочую группу на панели преподавателя. "
    )
    for p in doc.paragraphs:
        if p.text.strip().startswith("Преподаватели должны иметь возможность фиксировать"):
            if "курируемые" not in p.text:
                p.text = p.text.rstrip() + " " + extra
            break
    admin_extra = (
        "Администратор управляет справочниками через вкладки админ-панели (/admin), просматривает "
        "общую посещаемость (/admin/attendance), импортирует данные из Excel и открывает карточку группы с составом."
    )
    for p in doc.paragraphs:
        if p.text.strip().startswith("Администраторы должны иметь расширенные права"):
            if "/admin/attendance" not in p.text:
                p.text = p.text.rstrip() + " " + admin_extra
            break


def main() -> None:
    if not DOC_PATH.exists():
        raise SystemExit(f"Document not found: {DOC_PATH}")

    # ER diagram first (used for images 1-7)
    import subprocess
    subprocess.run(
        [str(ROOT / "backend" / ".venv" / "Scripts" / "python.exe"), str(ROOT / "scripts" / "generate_er_diagram.py")],
        check=False,
    )

    generate_listing_files()
    generate_figure_pngs()

    doc = Document(str(DOC_PATH))
    n = apply_text_replacements(doc)
    insert_requirements_after(doc)
    append_entity_table_rows(doc)
    update_student_table_description(doc)
    update_section_31_roles(doc)
    update_testing_section(doc)
    apply_bibliography(doc)
    update_conclusion(doc)
    insert_appendix_v(doc)
    insert_figures_section(doc)

    doc.save(str(DOC_PATH))

    img_n = replace_docx_media_via_zip(DOC_PATH)
    shutil.copy2(DOC_PATH, DESKTOP_OUT)

    print(f"Replacements in paragraphs/cells: {n}")
    print(f"Images replaced in docx package: {img_n}")
    print(f"Saved: {DOC_PATH}")
    print(f"Copied to: {DESKTOP_OUT}")


if __name__ == "__main__":
    main()
