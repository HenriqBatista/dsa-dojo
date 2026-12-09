# DSA Dojo API

FastAPI + uv. Rodar localmente:

```bash
uv sync
uv run alembic upgrade head      # aplica as migrations no Postgres do docker compose
uv run fastapi dev app/main.py   # http://localhost:8000/docs
uv run pytest                    # usa DATABASE_URL_TEST (o banco *_test é criado se faltar)
uv run ruff check . && uv run ruff format --check .
```
