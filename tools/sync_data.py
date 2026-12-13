"""Rebuild local JS data after edits. Requires only the Python 3 standard library."""
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1] / "data"

def ids(items):
    values = [entry["id"] for entry in items]
    if len(set(values)) != len(values):
        raise ValueError("Duplicate IDs")
    for key in values:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", key):
            raise ValueError(f"Invalid ID: {key}")
    return set(values)

def load(name):
    value = json.loads((root / (name + ".json")).read_text(encoding="utf-8"))
    if not isinstance(value, list) or not value:
        raise ValueError(f"Expected a non-empty list: {name}")
    return value

course, stories = load("course"), load("stories")
topics = ids(course)
ids([card for section in course for card in section["cards"]])
ids(stories)
for section in course:
    if not section["cards"] or not section["title"] or not section["es"]:
        raise ValueError(section["id"])
    if not isinstance(section["notes"], list) or not isinstance(section["examples"], list):
        raise ValueError(section["id"])
    for c in section["cards"]:
        if not c["es"] or not c["ru"] or c["kind"] not in ("word", "phrase", "grammar", "letter"):
            raise ValueError(c["id"])
        if c.get("color") and not re.fullmatch(r"#[a-fA-F0-9]{6}", c["color"]):
            raise ValueError(c["id"])
for story in stories:
    if story["topic"] not in topics or len(story["quiz"]) < 3 or not story["lines"]:
        raise ValueError(story["id"])
    if "turn" in story and len(story["turn"]) != 5:
        raise ValueError(story["id"])
    for es, ru, glossary in story["lines"]:
        if not es or not ru or not isinstance(glossary, dict):
            raise ValueError(story["id"])
for name, data in [("course", course), ("stories", stories)]:
    result = f"window.{name.upper()} = " + json.dumps(data, ensure_ascii=False) + ";\n"
    (root / (name + ".js")).write_text(result, encoding="utf-8")
    print(name, "OK")
