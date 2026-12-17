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
