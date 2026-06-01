"""One-off helper to inspect schedule xlsx."""
import json
import re
import sys
from pathlib import Path

import openpyxl

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
    r"c:\Users\Ivan\Downloads\Telegram Desktop\Расписание 4 курс ОФО СПО.xlsx"
)
wb = openpyxl.load_workbook(path, data_only=True)
ws = wb.active
rows = list(ws.iter_rows(values_only=True))
header = rows[5]
groups = [c for c in header[2:] if c and str(c).strip()]
print("GROUPS", len(groups))
for g in groups:
    print(g)

disc = set()
for r in rows[6:]:
    for c in r[2:]:
        if c and str(c).strip():
            first = str(c).split("\n")[0].strip()
            disc.add(first)
print("DISCIPLINES", len(disc))
for d in sorted(disc):
    print(d)
