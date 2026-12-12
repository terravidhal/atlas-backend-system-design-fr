import { defineConfig } from 'vitest/config';

// End-to-end tests. A test starts the Nest application and calls its HTTP
// routes with supertest, against a real PostgreSQL database.
export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.e2e-spec.ts'],
    setupFiles: ['./test/setup-environment.ts'],
    fileParallelism: false,
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
