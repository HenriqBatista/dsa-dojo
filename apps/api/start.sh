#!/bin/sh
# Entrada do container: aplica as migrations e sobe a API.
# O Render free não tem "pre-deploy command", então a migration roda aqui, antes do servidor.
set -e

uv run --no-sync alembic upgrade head
exec uv run --no-sync fastapi run app/main.py --host 0.0.0.0 --port "${PORT:-8000}"
