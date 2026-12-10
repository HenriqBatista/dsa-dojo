# Imagem da API para o Render (ADR 0006). Build a partir de apps/api:
#   docker build -t dsa-dojo-api apps/api
FROM python:3.12-slim

# Mesma versão do uv usada no desenvolvimento.
COPY --from=ghcr.io/astral-sh/uv:0.13.13 /uv /uvx /bin/

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1

# Dependências primeiro, numa camada própria: só reinstala quando o lockfile muda.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev

COPY alembic.ini start.sh ./
COPY app ./app
RUN chmod +x start.sh

# Roda como usuário sem privilégios.
RUN useradd --create-home api && chown -R api /app
USER api

# O Render injeta PORT; localmente cai no 8000.
ENV PORT=8000
EXPOSE 8000
CMD ["./start.sh"]
