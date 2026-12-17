# NexusAI

Explore a fictional team's GitHub issues and pull requests with evidence-backed search. The Atlas demo contains 12 sample records. Real repository import is planned.

## Run locally

Use Python 3.13 with uv and Node.js 24 with npm. From the repository root run

```sh
cd frontend
npm ci
npm run build
cd ../backend
uv sync --locked
uv run pytest
uv run uvicorn app.main:app
```

Open [the workspace](http://127.0.0.1:8000) or [API explorer](http://127.0.0.1:8000/docs). Try “Android login” and compare issue #12 with pull request #18. With the server running, run `npm test` in frontend with Chrome installed.

## Optional generation

For local use, copy .env.example to backend/.env and supply a Gemini key. Restart the server. Selecting Send to Gemini sends your question and up to three matching records to the configured model. Use sample data only. Keep the server on localhost. Provider quotas apply. Without a key you can search and inspect evidence directly.

The API checks returned source IDs against retrieved records. Always review the evidence for factual support.

## Local semantic search

From backend, run `uv run python -m app.models` to download the pinned MiniLM tokenizer and ONNX weights (about 91 MB). Refresh the workspace to enable the search selector. The first semantic query builds a disposable SQLite embedding cache. To compare the methods, search for “night mode” with both settings.

POST /api/search accepts a JSON question, mode ("keyword" or "semantic") and generate (default false). Semantic retrieval uses normalized 384-dimensional vectors, a 0.25 cosine cutoff and up to three results. If the encoder fails, the response flags a fallback to keyword search.

## Retrieval benchmark

After downloading the model, run `uv run python benchmark.py` from backend. The development set contains ten answerable questions about twelve synthetic records.

| Search | Hit@3 | Mean Recall@3 |
| --- | ---: | ---: |
| Keyword | 9/10 | 90% |
| MiniLM | 10/10 | 100% |

Hit@3 counts queries where at least one expected record appeared in the first three results. Mean Recall@3 averages the fraction of expected records found per query. Neither metric measures answer correctness or penalizes irrelevant extra records. MiniLM also returned an unrelated session change for “night mode”. On the separate unanswerable approval question, keyword retrieval returned three records and MiniLM returned none. These are small development-set results. Performance on real repositories remains untested.
