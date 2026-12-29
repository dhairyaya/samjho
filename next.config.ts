import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Static export only: no server runtime at deploy time.
  output: 'export',
  // Emit directory-style routes (/route/index.html) for static hosts.
  trailingSlash: true,
  // Export destination for `next build`.
  distDir: 'dist',
  images: {
    unoptimized: true,
  },
  // Keep the repo free of auto-generated agent instruction files.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
};

export default nextConfig;
