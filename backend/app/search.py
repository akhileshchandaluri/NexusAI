import json
import re
from pathlib import Path

records = json.loads(Path(__file__).with_name("atlas.json").read_text())
stop = set(
    [
        "the",
        "what",
        "is",
        "a",
        "an",
        "how",
        "do",
        "i",
        "was",
        "for",
        "from",
        "who",
        "which",
        "are",
        "to",
        "on",
        "our",
        "my",
        "in",
        "did",
        "still",
        "this",
        "has",
        "and",
        "about",
        "of",
        "why",
        "does",
        "when",
        "where",
        "can",
        "me",
        "show",
    ]
)


def terms(text):
    return set(re.findall(r"[a-z0-9]+", text.lower())) - stop


def keyword(question):
    query = terms(question)

    def score(r):
        return len(query & terms(f"{r['id']} {r['title']} {r['body']}"))

    return sorted(filter(score, records), key=score, reverse=True)[:3]
