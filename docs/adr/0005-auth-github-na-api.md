# 0005. Login com GitHub feito pela API

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O deploy é pessoal, mas público na internet: a chave da Anthropic precisa ficar protegida. No
futuro o projeto pode virar multiusuário.

## Decisão

O FastAPI faz o OAuth do GitHub (Authlib), confere a allowlist (`ALLOWED_GITHUB_LOGINS`) e emite um
JWT num cookie `httpOnly`. O Next reescreve `/api/*` para a API, então web e API ficam no mesmo
domínio.

## Alternativas descartadas

- **Senha única no `.env`:** mais simples, mas teria de ser refeito para o multiusuário.
- **Auth.js no Next:** a autenticação ficaria dividida entre os dois apps (o Next loga, a API valida).

## Consequências

Sem CORS nem cookies de terceiros. Para virar multiusuário, basta tirar a allowlist e manter o
limite de uso do tutor por usuário.
