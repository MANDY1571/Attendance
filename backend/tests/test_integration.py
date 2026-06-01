"""Интеграционные сценарии: CRUD, расписание, валидация."""
from app.main import app
from fastapi.testclient import TestClient
from tests.utils import login

client = TestClient(app)


def test_admin_create_and_update_group():
    token = login(client, "admin@imsit.ru", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    created = client.post(
        "/groups",
        json={"name": "TEST-01", "year": 2026, "specialty": "Тест"},
        headers=headers,
    )
    assert created.status_code == 201
    group_id = created.json()["id"]

    updated = client.put(
        f"/groups/{group_id}",
        json={"name": "TEST-01-UPD", "specialty": "Тест обновлён"},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "TEST-01-UPD"


def test_admin_create_teacher_validation_error():
    token = login(client, "admin@imsit.ru", "admin123")
    response = client.post(
        "/teachers",
        json={"full_name": "", "email": "not-an-email", "password": "123"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert len(detail) >= 1


def test_schedule_weekday_order_when_data_exists():
    token = login(client, "admin@imsit.ru", "admin123")
    groups_resp = client.get("/schedule/groups", headers={"Authorization": f"Bearer {token}"})
    if groups_resp.status_code != 200 or not groups_resp.json():
        return

    group_id = groups_resp.json()[0]["id"]
    schedule = client.get(
        "/schedule",
        params={"group_id": group_id},
        headers={"Authorization": f"Bearer {token}"},
    )
    if schedule.status_code == 200 and schedule.json():
        weekdays = [d["weekday"] for d in schedule.json()]
        order = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"]
        indices = [order.index(w) for w in weekdays if w in order]
        assert indices == sorted(indices)


def test_attendance_filter_by_discipline():
    token = login(client, "student@imsit.ru", "student123")
    disciplines = client.get("/disciplines", headers={"Authorization": f"Bearer {token}"}).json()
    assert disciplines

    filtered = client.get(
        "/attendance",
        params={"discipline_id": disciplines[0]["id"]},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert filtered.status_code == 200
    for row in filtered.json():
        assert row["discipline_id"] == disciplines[0]["id"]


def test_register_student_requires_fields():
    response = client.post(
        "/auth/register",
        json={
            "full_name": "",
            "email": "bad",
            "password": "123",
            "group_id": 1,
            "student_ticket": "x",
        },
    )
    assert response.status_code == 422
