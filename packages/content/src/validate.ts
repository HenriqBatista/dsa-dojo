// Valida todos os problemas em ../problemas. Na F1 passa também a executar
// as soluções de referência contra tests.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
const slugs = existsSync(root)
  ? readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  : [];

for (const slug of slugs) {
  const dir = join(root, slug);
  for (const file of required) {
    if (!existsSync(join(dir, file))) {
      console.error(`✗ ${slug}: falta ${file}`);
      errors++;
    }
  }
  try {
    const meta = problemMetaSchema.parse(JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')));
    if (meta.slug !== slug) throw new Error(`slug "${meta.slug}" difere da pasta`);
    testsSchema.parse(JSON.parse(readFileSync(join(dir, 'tests.json'), 'utf8')));
  } catch (e) {
    console.error(`✗ ${slug}: ${(e as Error).message}`);
    errors++;
  }
}

console.log(`${slugs.length} problema(s) verificados, ${errors} erro(s).`);
process.exit(errors ? 1 : 0);
