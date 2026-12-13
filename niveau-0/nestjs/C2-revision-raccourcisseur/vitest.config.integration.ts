import { defineConfig } from 'vitest/config';

// Configuration des tests d'intégration.
// Chaque fichier démarre un vrai PostgreSQL sur le port 55432, applique les
// migrations, ouvre l'application Nest, puis vide les tables avant chaque test.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/integration/**/*.integration-spec.ts'],
    // Ce fichier est exécuté avant l'import des tests : il pose NODE_ENV=test
    // et l'URL de la base jetable, pour que la validation de configuration
    // passe dès le chargement de `AppModule`.
    setupFiles: ['./test/setup-environnement.ts'],
    // À l'étape 2 du guide, le support existe avant les premiers tests.
    passWithNoTests: true,
    // Une seule base à la fois : deux fichiers ne doivent pas se disputer le
    // même dossier ni le même port.
    fileParallelism: false,
    // Le démarrage de PostgreSQL et les migrations prennent du temps.
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
