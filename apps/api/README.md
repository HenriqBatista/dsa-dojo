# DSA Dojo API

FastAPI + uv. Rodar localmente:

```bash
uv sync
uv run fastapi dev app/main.py   # http://localhost:8000/docs
uv run pytest
uv run ruff check . && uv run ruff format --check .
```
