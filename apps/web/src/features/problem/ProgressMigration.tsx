'use client';

import { useProgressMigration } from './use-progress-migration';

// Fica montado no Providers: migra o progresso local assim que houver login, em qualquer página.
export function ProgressMigration() {
  useProgressMigration();
  return null;
}
