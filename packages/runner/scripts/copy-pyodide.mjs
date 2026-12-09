// Copia o runtime do Pyodide (pacote npm) para a pasta pública do app, que o serve em /pyodide/.
// Copia também o Worker de Python (static/py-worker.mjs) como worker.mjs.
// Uso: node copy-pyodide.mjs <destino>. O runtime só é copiado de novo quando a versão do pacote muda.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
const VERSION_FILE = '.version';

const target = process.argv[2];
if (!target) {
  console.error('Uso: node copy-pyodide.mjs <destino>');
  process.exit(1);
}
const dest = resolve(target);
const pkgJson = createRequire(import.meta.url).resolve('pyodide/package.json');
const source = dirname(pkgJson);
const { version } = JSON.parse(readFileSync(pkgJson, 'utf8'));

mkdirSync(dest, { recursive: true });
// O Worker de Python é pequeno e muda junto com o runner: é copiado sempre.
copyFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'static', 'py-worker.mjs'), join(dest, 'worker.mjs'));

const stamp = join(dest, VERSION_FILE);
const current = existsSync(stamp) ? readFileSync(stamp, 'utf8').trim() : '';
if (current === version && FILES.every((f) => existsSync(join(dest, f)))) process.exit(0);

for (const file of FILES) copyFileSync(join(source, file), join(dest, file));
writeFileSync(stamp, version);
console.log(`Pyodide ${version} copiado para ${dest}`);
