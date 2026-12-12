import { defineConfig } from 'vitest/config';

// Configuration des tests unitaires.
// Un fichier `*.spec.ts` reste à côté du code qu'il teste.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    // Un chapitre peut n'avoir que des tests e2e au début.
    passWithNoTests: true,
  },
});
