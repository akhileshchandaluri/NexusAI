"""Run from backend with uv run python benchmark.py."""

from app.search import keyword
from app.dense import semantic

cases = [
    ("Is login still blocking release?", {12, 18}),
    ("CSV export", {21}),
    ("Android login", {12, 18}),
    ("spreadsheet missing rows", {21}),
    ("Why are invitations slow?", {26}),
    ("night mode", {32}),
    ("inactivity logout", {44}),
    ("database dashboard", {30}),
    ("connection lost during file transfer", {38}),
    ("billing totals", {36}),
]
if __name__ == "__main__":
    for fn in (keyword, semantic):
        hits = 0
        recall = 0
        for q, expected in cases:
            ids = [r["id"] for r in fn(q)]
            found = expected.intersection(ids)
            hits += bool(found)
            recall += len(found) / len(expected)
            print(q, ids)
        print(
            fn.__name__,
            "hit@3",
            hits / len(cases),
            "mean recall@3",
            recall / len(cases),
        )
        print("Unanswerable probe:", [r["id"] for r in fn("Who approved the release?")])
