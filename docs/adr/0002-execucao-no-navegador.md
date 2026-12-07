# 0002. O código do usuário roda no navegador

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

Para testar a solução do usuário, alguém precisa executar o código dele. Executar no servidor exige
sandbox (contêiner isolado, limite de CPU e memória) e infraestrutura que um projeto pessoal não quer manter.

## Decisão

Executar no navegador, por meio de `@dsa-dojo/runner`. TS/JS é transpilado (sucrase) e roda num
Web Worker; Python roda no Pyodide, também num Worker. Toda execução tem timeout de cerca de 3s,
com `worker.terminate()`.

## Alternativas descartadas

- **Judge0 ou contêiner Docker na API:** isolamento real e mais linguagens, mas custo, manutenção e
  risco de segurança.
- **Executar na thread principal:** um loop infinito travaria a aba.

## Consequências

Sem custo de servidor e sem risco para a API. O primeiro carregamento do Pyodide é pesado (vários MB),
por isso é lazy e fica em cache. Os testes ocultos chegam ao cliente, o que é aceitável numa
plataforma de estudo pessoal.
