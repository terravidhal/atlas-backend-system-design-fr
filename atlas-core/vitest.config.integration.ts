import { defineConfig } from 'vitest/config';

// Integration tests. Each file either uses a PostgreSQL container started from
// compose.test.yaml (via TEST_DATABASE_URL) or falls back to embedded-postgres.
// Both apply the real migrations before the tests run.
export default defineConfig({
  test: {
    globals: true,
    include: ['test/integration/**/*.integration-spec.ts'],
    setupFiles: ['./test/setup-environment.ts'],
    passWithNoTests: true,
    // One database at a time: two files must not fight over the same port.
    fileParallelism: false,
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
