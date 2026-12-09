import type { NextConfig } from 'next';

// A API (FastAPI) fica atrás de /api/*: mesmo domínio, cookie httpOnly e nenhum CORS (ADR 0005).
const apiUrl = process.env.API_URL ?? 'http://localhost:8000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
