# ADR 0005 — OAuth GitHub no FastAPI

- **Status:** aceita (2026-12-07)

## Contexto
Deploy pessoal, mas a chave da IA precisa ficar protegida; multiusuário no futuro.

## Decisão
FastAPI faz o OAuth (Authlib), confere a allowlist e emite um cookie httpOnly com JWT. O Next faz rewrite de `/api/*` para a API, então tudo roda no mesmo domínio.

## Consequências
Sem CORS nem cookies de terceiros. Para virar multiusuário basta remover a allowlist e adicionar rate limit por usuário.
