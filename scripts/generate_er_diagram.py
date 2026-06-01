"""Generate ER diagram PNG for diploma document."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "docs" / "diploma" / "figures" / "er_diagram.png"

ENTITIES = [
    ("users", ["id", "full_name", "email", "role"]),
    ("students", ["id", "user_id", "student_ticket", "group_id"]),
    ("teachers", ["id", "user_id", "assigned_group_id"]),
    ("groups", ["id", "name", "year", "curator_user_id"]),
    ("disciplines", ["id", "name", "code", "teacher_id"]),
    ("attendance", ["id", "student_id", "discipline_id", "status"]),
    ("schedule_entries", ["id", "group_id", "weekday", "week_number"]),
    ("discipline_grades", ["id", "student_id", "discipline_id", "grade"]),
]

RELATIONS = [
    ("users", "students", "1:1"),
    ("users", "teachers", "1:1"),
    ("groups", "students", "1:N"),
    ("groups", "attendance", "1:N"),
    ("students", "attendance", "1:N"),
    ("disciplines", "attendance", "1:N"),
    ("teachers", "disciplines", "1:N"),
    ("groups", "schedule_entries", "1:N"),
]


def main():
    w, h = 1100, 720
    img = Image.new("RGB", (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 14)
        font_b = ImageFont.truetype("arialbd.ttf", 15)
    except OSError:
        font = font_b = ImageFont.load_default()

    draw.text((20, 15), "Логическая модель БД (актуальная схема)", fill=(21, 101, 192), font=font_b)

    cols = 4
    box_w, box_h = 240, 100
    x0, y0 = 30, 55
    positions = {}
    for i, (name, fields) in enumerate(ENTITIES):
        col = i % cols
        row = i // cols
        x = x0 + col * (box_w + 25)
        y = y0 + row * (box_h + 35)
        positions[name] = (x + box_w // 2, y + box_h // 2)
        draw.rectangle([x, y, x + box_w, y + box_h], outline=(21, 101, 192), width=2, fill=(227, 242, 253))
        draw.text((x + 8, y + 6), name, fill=(13, 71, 161), font=font_b)
        fy = y + 28
        for f in fields[:3]:
            draw.text((x + 8, fy), f, fill=(50, 50, 50), font=font)
            fy += 18

    for a, b, label in RELATIONS:
        if a in positions and b in positions:
            draw.line([positions[a], positions[b]], fill=(120, 120, 120), width=1)
            mx = (positions[a][0] + positions[b][0]) // 2
            my = (positions[a][1] + positions[b][1]) // 2
            draw.text((mx, my), label, fill=(80, 80, 80), font=font)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT)
    print(f"Saved {OUT}")


if __name__ == "__main__":
    main()
