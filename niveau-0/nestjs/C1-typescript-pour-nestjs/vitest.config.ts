import { defineConfig } from 'vitest/config';

// Les exemples et les exercices sont des fichiers TypeScript ordinaires.
// Chaque fichier `*.spec.ts` reste à côté du code qu'il vérifie.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    // Aucun test ne doit être silencieusement oublié.
    passWithNoTests: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/demo.ts'],
      thresholds: {
        statements: 85,
        branches: 80,
        functions: 85,
        lines: 85,
      },
    },
  },
});
