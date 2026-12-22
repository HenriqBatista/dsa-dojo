// @ts-check
// Worker de Python, servido como arquivo estático em /pyodide/worker.mjs (copiado por
// scripts/copy-pyodide.mjs) e criado como module Worker: o Pyodide não roda em Worker clássico,
// e o bundler do Next cria os Workers dele como clássicos. Por isso este arquivo fica fora do
// bundle e não importa nada do runner: recebe o harness pronto e devolve as respostas cruas.
// Fica vivo entre as execuções; a página o encerra no timeout.

/** @typedef {import('../src/py/protocol').ToPyWorker} ToPyWorker */
/** @typedef {import('../src/py/protocol').FromPyWorker} FromPyWorker */
/** @typedef {(...args: string[]) => string} PyFunction */

/** @type {{ load: PyFunction; runCase: PyFunction } | undefined} */
let harness;

/** @param {FromPyWorker} message */
const send = (message) => self.postMessage(message);
/** @param {unknown} e */
const messageOf = (e) => (e instanceof Error ? e.message : String(e));

/** @param {{ indexURL: string; harness: string }} message */
async function load({ indexURL, harness: source }) {
  try {
    /** @type {typeof import('pyodide')} */
    const module = await import(`${indexURL}pyodide.mjs`);
    const pyodide = await module.loadPyodide({ indexURL });
    const namespace = pyodide.toPy({});
    pyodide.runPython(source, { globals: namespace });
    harness = { load: namespace.get('load'), runCase: namespace.get('run_case') };
    send({ type: 'ready' });
  } catch (e) {
    send({ type: 'load-error', message: messageOf(e) });
  }
}

/** @param {MessageEvent<ToPyWorker>} event */
self.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'load') {
    void load(message);
    return;
  }
  const { id } = message;
  try {
    if (!harness) throw new Error('O Python ainda não foi carregado');
    const loaded = harness.load(message.code, message.functionName, message.io);
    send({ type: 'loaded', id, raw: loaded });
    if (!JSON.parse(loaded).ok) return;
    message.inputs.forEach((input, index) => {
      send({ type: 'case', id, index, raw: harness ? harness.runCase(input) : '' });
    });
    send({ type: 'done', id });
  } catch (e) {
    send({ type: 'fatal', id, message: messageOf(e) });
  }
};
