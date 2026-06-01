from app.services.schedule_parser import normalize_subject_name


def test_normalize_subject_strips_trailing_period():
    raw = "Дизайн - проектирование (композиция, макетирование, современные концепции в искусстве)."
    normalized = "Дизайн - проектирование (композиция, макетирование, современные концепции в искусстве)"
    assert normalize_subject_name(raw) == normalized
    assert normalize_subject_name(normalized) == normalized
