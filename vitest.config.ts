import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.env.RUN_DB_TESTS === '1') {
  const envPath = path.resolve(__dirname, 'apps/api/.env');
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
    } catch {}
  }
}

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'apps/web/src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    env: {
      NODE_ENV: 'test',
      PORT: '3001',
      LOG_LEVEL: 'info',
      ALLOWED_ORIGINS: 'http://localhost:3000',
      SUPABASE_URL: process.env.SUPABASE_URL || 'https://sample-test.supabase.co',
      SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || 'sb_secret_test_mock_key',
      HANDOVER_TOKEN_PEPPER: process.env.HANDOVER_TOKEN_PEPPER || 'test_pepper_secret_min_16_chars',
    },
    include: ['**/*.test.ts', '**/*.test.tsx'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/.next/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
