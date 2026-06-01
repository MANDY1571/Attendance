from app.main import app
from fastapi.testclient import TestClient
from tests.utils import login

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_login_and_me():
    token = login(client, "admin@imsit.ru", "admin123")
    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["role"] == "admin"


def test_student_cannot_access_admin():
    token = login(client, "student@imsit.ru", "student123")
    response = client.get("/admin/stats", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403


def test_teacher_mark_attendance():
    token = login(client, "teacher@imsit.ru", "teacher123")
    students = client.get("/students", headers={"Authorization": f"Bearer {token}"}).json()
    disciplines = client.get("/disciplines", headers={"Authorization": f"Bearer {token}"}).json()

    student = students[0]
    payload = {
        "group_id": student["group_id"],
        "discipline_id": disciplines[0]["id"],
        "class_date": "2026-05-20",
        "records": [
            {"student_id": student["id"], "status": "present", "reason": None},
        ],
    }
    response = client.post(
        "/attendance/mark-bulk",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_student_sees_own_attendance():
    token = login(client, "student@imsit.ru", "student123")
    response = client.get("/attendance", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert len(response.json()) >= 1
