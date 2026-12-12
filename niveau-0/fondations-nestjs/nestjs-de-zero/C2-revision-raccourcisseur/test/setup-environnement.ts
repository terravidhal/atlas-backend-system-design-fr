// Vitest exécute ce fichier avant d'importer chaque fichier de test.
// Il donne aux tests d'intégration et e2e un environnement `test` et l'URL du
// PostgreSQL jetable déjà utilisé depuis B7. Aucune valeur de production.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??=
  'postgres://raccourcisseur:dev_seulement@localhost:55432/raccourcisseur_test';
