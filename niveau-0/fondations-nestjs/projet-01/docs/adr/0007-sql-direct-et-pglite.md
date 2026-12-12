# ADR-0007 — SQL direct en production, PGlite dans les tests

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Le projet 1 a deux tables, cinq routes et des requêtes simples. Il faut malgré tout tester les vraies contraintes PostgreSQL : unicité du code, format de l'URL, expiration et clé étrangère des clics.

La contrainte de test est explicite : pas de Docker. Testcontainers et une base PostgreSQL dédiée ne sont donc pas les options par défaut. Le choix de persistance avait été laissé ouvert à l'étape 7 dans `docs/05-architecture.md`.

## Décision

- Utiliser le pilote **`pg`** avec un pool de connexions en production, via `DATABASE_URL`.
- Utiliser **PGlite** dans les tests : un PostgreSQL embarqué en WebAssembly, exécuté dans le processus Node.
- Cacher les deux derrière une interface `SqlClient` minimale (`query`, `end`).
- Écrire les requêtes en SQL direct, sans ORM.
- Utiliser la même migration SQL en production et dans les tests.

## Alternatives considérées

1. **TypeORM ou Prisma** — refusé pour ce projet : l'ORM ajoute une couche d'apprentissage, des fichiers générés et parfois des requêtes moins lisibles pour deux tables. Le SQL direct montre exactement ce que la base reçoit.
2. **Drizzle ORM** — plus proche du SQL et compatible avec PGlite, mais il ajoute un schéma TypeScript et des outils de migration dont ce petit projet n'a pas besoin.
3. **pg-mem** — refusé : ce n'est pas un vrai PostgreSQL. Les regex, les contraintes et certains types peuvent diverger du comportement de production.
4. **Testcontainers ou PostgreSQL de test** — refusé : la consigne impose une base de test sans Docker. PGlite garde un vrai moteur PostgreSQL sans conteneur.
5. **SQLite** — refusé : types, dates, regex et contraintes différents de PostgreSQL. Les tests ne prouveraient pas le comportement de production.

## Conséquences

- **Positives** :
  - les tests tournent sans Docker, sans serveur et sans réseau ;
  - les contraintes SQL réelles sont testées ;
  - le SQL reste visible et facile à optimiser à l'étape 10 ;
  - le passage à un ORM reste possible derrière le repository.
- **Négatives** :
  - les requêtes sont écrites à la main et doivent être relues ;
  - PGlite n'est pas identique à un PostgreSQL serveur pour la concurrence, les verrous et certaines extensions ;
  - le mapping lignes → objets est explicite.
- **Actions** :
  - garder la migration unique `migrations/0001-init.sql` ;
  - mesurer les requêtes à l'étape 10 avant d'ajouter un index ou un cache ;
  - si un ORM devient utile, il remplace l'implémentation du repository sans toucher au domaine.

## Références

- [`../04-modele-donnees.md`](../04-modele-donnees.md)
- [`../05-architecture.md`](../05-architecture.md)
- [`../07-realisation.md`](../07-realisation.md)
