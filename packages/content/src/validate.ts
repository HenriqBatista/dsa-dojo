// Valida todos os problemas em ../problems: arquivos obrigatórios, schemas e as
// soluções de referência (TS e Python) executadas contra todos os casos do tests.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CaseResult, checkResults, describeFailure, runPyReference, runTsReference } from './reference';
import { problemMetaSchema, testsSchema } from './schema';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'problems');
const required = [
  'meta.json',
  'statement.mdx',
  'reasoning.mdx',
  'tests.json',
  'starter.ts',
  'starter.py',
  'solution.ts',
  'solution.py',
];
let errors = 0;
let executed = 0;
const slugs = existsSync(root)
  ? readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  : [];

for (const slug of slugs) {
  const dir = join(root, slug);
  const missing = required.filter((file) => !existsSync(join(dir, file)));
  for (const file of missing) {
    console.error(`✗ ${slug}: falta ${file}`);
    errors++;
  }
  if (missing.length) continue;

  try {
    const meta = problemMetaSchema.parse(JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')));
    if (meta.slug !== slug) throw new Error(`slug "${meta.slug}" difere da pasta`);
    const cases = testsSchema.parse(JSON.parse(readFileSync(join(dir, 'tests.json'), 'utf8')));
    const { io } = meta;
    if (io) {
      cases.forEach((c, i) => {
        if (c.input.length !== io.params.length) {
          throw new Error(`caso ${i + 1}: input tem ${c.input.length} argumento(s), io.params tem ${io.params.length}`);
        }
      });
    }

    const runs: [string, () => Promise<CaseResult[]> | CaseResult[]][] = [
      ['ts', () => runTsReference(dir, meta.functionName.ts, cases, io)],
      ['py', () => runPyReference(dir, meta.functionName.py, cases, io)],
    ];
    for (const [lang, run] of runs) {
      try {
        const failures = checkResults(await run(), cases, meta.compare);
        executed += cases.length;
        for (const f of failures) {
          console.error(`✗ ${slug} [${lang}] ${describeFailure(f)}`);
          errors++;
        }
      } catch (e) {
        console.error(`✗ ${slug} [${lang}]: ${(e as Error).message}`);
        errors++;
      }
    }
  } catch (e) {
    console.error(`✗ ${slug}: ${(e as Error).message}`);
    errors++;
  }
}

console.log(
  `${slugs.length} problema(s) verificados, ${executed} execução(ões) de caso em TS e Python, ${errors} erro(s).`,
);
process.exit(errors ? 1 : 0);
