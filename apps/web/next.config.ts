import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone for the Docker image (infra/docker/web.Dockerfile).
  output: 'standalone',
  // In a monorepo, file tracing must start at the repo root, otherwise files from
  // outside apps/web (hoisted node_modules, workspace packages) are missing from the output.
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
};

export default nextConfig;
