import { defineConfig } from 'vitest/config';

// Configuration des tests e2e.
// Un test e2e démarre l'application Nest et appelle ses routes HTTP.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
