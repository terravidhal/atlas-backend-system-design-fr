import { defineConfig } from 'vitest/config';

// Configuration des tests e2e.
// Un test e2e démarre l'application Nest et appelle ses routes HTTP.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // Chaque fichier e2e démarre sa propre base sur le port 55432. On les
    // exécute l'un après l'autre pour éviter que deux bases se disputent le
    // même port.
    fileParallelism: false,
    // Le démarrage d'une vraie base PostgreSQL et les migrations prennent
    // plus de temps qu'un test unitaire.
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
