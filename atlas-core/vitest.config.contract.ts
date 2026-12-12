import { defineConfig } from 'vitest/config';

// Contract tests. They check live HTTP responses against the OpenAPI document
// and need a real application, so they use the same throwaway PostgreSQL as the
// integration and e2e suites.
export default defineConfig({
  test: {
    globals: true,
    include: ['test/contract/**/*.contract-spec.ts'],
    setupFiles: ['./test/setup-environment.ts'],
    fileParallelism: false,
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
