import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Better Auth skips its origin checks when it detects a test run.
    env: { NODE_ENV: 'development', TEST: '' },
  },
});
