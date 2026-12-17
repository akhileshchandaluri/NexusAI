import pytest
from fastapi.testclient import TestClient

from app import main

client = TestClient(main.app)


def ask(q):
    return client.post("/api/search", json={"question": q, "generate": True})


@pytest.mark.parametrize(
    "q,expected",
    [
        ("login", {12, 18}),
        ("csv", {21}),
        ("release approval", {12, 18, 21}),
        ("salary", set()),
    ],
)
def test_search(q, expected, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    result = ask(q).json()
    assert {s["id"] for s in result["sources"]} == expected
    assert not result["answer"]


def test_validation():
    assert ask("  ").status_code == 422
    assert ask("a" * 501).status_code == 422


def test_model(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    for citation in [21, 99]:
        monkeypatch.setattr(
            main,
            "generate",
            lambda *_, citation=citation: main.Answer(
                text="Export", citations=[citation]
            ),
        )
        assert bool(ask("csv").json()["answer"]) == (citation == 21)
    monkeypatch.setattr(main, "generate", lambda *_: 1 / 0)
    assert "unavailable" in ask("csv").json()["message"]
