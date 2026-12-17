import numpy as np
import pytest
from fastapi.testclient import TestClient
from app import main, dense, models

client = TestClient(main.app)


@pytest.mark.skipif(
    not dense.available(), reason="Run python -m app.models to test MiniLM"
)
def test_encoding_and_cache(tmp_path, monkeypatch):
    db = tmp_path / "test.db"
    matrix = dense.index(db)
    assert matrix.shape == (12, 384)
    np.testing.assert_allclose(np.linalg.norm(matrix, axis=1), 1, atol=1e-5)
    assert dense.semantic("night mode", db)[0]["id"] == 32
    monkeypatch.setattr(
        dense, "embed", lambda *_: pytest.fail("should reuse embeddings")
    )
    np.testing.assert_array_equal(matrix, dense.index(db))


def test_missing_files(monkeypatch):
    monkeypatch.setattr(models, "REVISION", "a" * 40)
    assert client.get("/api/health").json()["modes"] == ["keyword"]


def test_fallback(monkeypatch):
    monkeypatch.setattr(dense, "semantic", lambda *_: 1 / 0)
    result = client.post(
        "/api/search", json={"question": "CSV", "mode": "semantic"}
    ).json()
    assert "Used keyword" in result["message"]
    assert result["sources"][0]["id"] == 21


def test_retrieval_to_sdk(monkeypatch):
    import httpx

    monkeypatch.setenv("GEMINI_API_KEY", "offline-test")
    monkeypatch.setattr(dense, "semantic", lambda _: [main.records[0]])

    def mock_send(request):
        assert b"CSV export" in request.content
        assert b"Android" not in request.content
        return httpx.Response(
            200,
            request=request,
            json={
                "candidates": [
                    {
                        "content": {
                            "role": "model",
                            "parts": [
                                {
                                    "text": '{"text":"Export loses rows","citations":[21]}'
                                }
                            ],
                        }
                    }
                ]
            },
        )

    from google import genai

    original = genai.Client

    def offline(**kwargs):
        kwargs["http_options"]["client_args"] = {
            "transport": httpx.MockTransport(mock_send)
        }
        return original(**kwargs)

    monkeypatch.setattr(genai, "Client", offline)
    main.generate("CSV", [main.records[0]])

    result = client.post(
        "/api/search", json={"question": "CSV", "mode": "semantic", "generate": True}
    ).json()
    assert result["answer"] == {"text": "Export loses rows", "citations": [21]}
