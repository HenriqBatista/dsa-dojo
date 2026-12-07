# ADR 0002 — Execução de código no navegador

- **Status:** aceita (2026-12-07)

## Contexto
Rodar código do usuário em servidor exige sandbox (Docker/Judge0) e infraestrutura.

## Decisão
Executar no navegador: TS/JS transpilado (sucrase) em Web Worker; Python via Pyodide em Worker. Timeout de ~3s com `worker.terminate()`.

## Consequências
Sem custo nem risco de servidor. O primeiro carregamento do Pyodide é pesado (lazy + cache). Os testes ficam visíveis no cliente, o que é aceitável numa plataforma de estudo.
