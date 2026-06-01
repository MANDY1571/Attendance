import os

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app
from app.seed import seed_database

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_attendance.db")
os.environ["SKIP_EXTRA_SEED"] = "1"


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def api_client():
    return TestClient(app)
