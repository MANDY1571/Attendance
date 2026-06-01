"""Тесты экспорта отчётов CSV/PDF."""
from app.main import app
from fastapi.testclient import TestClient
from tests.utils import login

client = TestClient(app)


def test_export_csv_utf8_and_headers():
    token = login(client, "teacher@imsit.ru", "teacher123")
    response = client.get(
        "/reports/attendance.csv",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    body = response.content
    assert body.startswith(b"\xef\xbb\xbf")
    text = body.decode("utf-8-sig")
    assert "Дата" in text
    assert "Студент" in text
    assert ";" in text


def test_export_csv_has_data_from_seed():
    token = login(client, "student@imsit.ru", "student123")
    response = client.get(
        "/reports/attendance.csv",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    text = response.content.decode("utf-8-sig")
    lines = [ln for ln in text.strip().splitlines() if ln]
    assert len(lines) >= 2
    assert "Петров" in text or "Явка" in text


def test_export_pdf_valid_file():
    token = login(client, "teacher@imsit.ru", "teacher123")
    response = client.get(
        "/reports/attendance.pdf",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content[:4] == b"%PDF"
    assert len(response.content) > 800


def test_export_pdf_student_scope():
    token = login(client, "student@imsit.ru", "student123")
    response = client.get(
        "/reports/attendance.pdf",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.content[:4] == b"%PDF"


def test_export_unauthorized():
    response = client.get("/reports/attendance.csv")
    assert response.status_code == 401
