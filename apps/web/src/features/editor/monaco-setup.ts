import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// O Monaco vem do próprio projeto (pacote monaco-editor), e não do CDN.
// Os workers são empacotados pelo bundler a partir do node_modules.
self.MonacoEnvironment = {
  getWorker(_workerId, label) {
    if (label === 'typescript' || label === 'javascript') {
      return new Worker(new URL('monaco-editor/language/typescript/ts.worker.js', import.meta.url), {
        type: 'module',
      });
    }
    return new Worker(new URL('monaco-editor/editor/editor.worker.js', import.meta.url), { type: 'module' });
  },
};

loader.config({ monaco });
