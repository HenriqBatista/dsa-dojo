'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { ProgressMigration } from '@/features/problem/ProgressMigration';

// Um QueryClient por aba, criado no cliente (ADR 0009).
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      <ProgressMigration />
      {children}
    </QueryClientProvider>
  );
}
