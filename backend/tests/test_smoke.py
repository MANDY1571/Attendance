"""Smoke-тесты перед допуском в работу."""
from tests.utils import login


def test_openapi_docs(api_client):
    response = api_client.get("/docs")
    assert response.status_code == 200


def test_admin_stats(api_client):
    token = login(api_client, "admin@imsit.ru", "admin123")
    response = api_client.get("/admin/stats", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert data["students"] >= 1
    assert data["teachers"] >= 1
    assert data["groups"] >= 1


def test_groups_list_for_all_roles(api_client):
    admin_token = login(api_client, "admin@imsit.ru", "admin123")
    student_token = login(api_client, "student@imsit.ru", "student123")

    admin_groups = api_client.get("/groups", headers={"Authorization": f"Bearer {admin_token}"})
    student_groups = api_client.get("/groups", headers={"Authorization": f"Bearer {student_token}"})

    assert admin_groups.status_code == 200
    assert student_groups.status_code == 200
    assert len(admin_groups.json()) >= 1


def test_teacher_disciplines_scoped(api_client):
    token = login(api_client, "teacher@imsit.ru", "teacher123")
    response = api_client.get("/disciplines", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_export_csv_content_type(api_client):
    token = login(api_client, "teacher@imsit.ru", "teacher123")
    response = api_client.get(
        "/reports/attendance.csv",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert "csv" in response.headers["content-type"]
