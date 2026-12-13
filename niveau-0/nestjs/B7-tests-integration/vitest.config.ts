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
    coverage: {
      // `v8` est le fournisseur recommandé par Vitest. Il mesure le code
      // réellement exécuté, sans réécrire les sources avant le test.
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html'],
      // On mesure tout le code qui porte une règle, pas seulement les fichiers
      // importés par hasard. Les fichiers exclus plus bas ne sont pas des
      // règles : démarrage, câblage, entités ou accès SQL. Ils se vérifient
      // autrement (tests e2e ou tests d'intégration de B7).
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'src/main.ts',
        'src/**/*.module.ts',
        'src/**/*.entity.ts',
        'src/**/domain/**',
        'src/base-de-donnees/**',
        'src/config/application.ts',
        'src/config/data-source.ts',
        'src/seed/**',
        'src/**/infrastructure/depot-*.typeorm.ts',
      ],
      // Un seuil global empêche une baisse silencieuse. On le règle un peu
      // sous la mesure réelle pour ne pas échouer sur un détail d'arrondi,
      // tout en restant exigeant sur les branches.
      thresholds: {
        statements: 95,
        branches: 90,
        functions: 95,
        lines: 95,
      },
    },
  },
});
