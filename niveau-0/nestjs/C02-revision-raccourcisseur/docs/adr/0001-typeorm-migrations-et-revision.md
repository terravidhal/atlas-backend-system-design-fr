# ADR-0001 — TypeORM, migrations et révision du projet 1

## Statut

Accepté pour le bonus C02, le 7 décembre 2026.

## Contexte

Le dossier `projet-01` a été écrit au début du parcours avec du SQL direct,
`pg` en production et PGlite dans les tests (ADR-0007 du projet 1). Il n'a ni
compte, ni rôle, ni TypeORM.

La formation a ensuite figé, le 6 décembre 2026 :

- TypeORM `1.1.4` et `synchronize: false` ;
- Argon2id, session serveur de 8 heures, cookie `HttpOnly`/`SameSite=Lax` ;
- 5 essais par 15 minutes ;
- erreurs RFC 9457 ;
- TypeScript `6.0.3`.

C02 est l'exercice de révision. Il doit montrer une API complète construite avec
ces choix, pas une nouvelle variante du projet 1.

## Décision

C02 réimplémente le raccourcisseur avec :

1. les mêmes routes métier que `projet-01` (`/liens`, `/{code}`) ;
2. des entités TypeORM et six migrations versionnées ;
3. l'authentification et les rôles de B05 et B10 ;
4. la recherche, les filtres, le tri et les statistiques de B11 ;
5. l'image Docker et Compose de B12 ;
6. des tests unitaires, d'intégration et e2e.

Le dossier `projet-01` reste la référence de conception. C02 ne le modifie pas.

## Alternatives écartées

- **Garder le SQL direct du projet 1** : cela n'exercerait ni TypeORM, ni les
  migrations, ni les relations demandées par la révision.
- **Réutiliser tel quel le code de B12** : le domaine « prêt de matériel »
  n'est pas le sujet du projet 1. La révision doit repartir du raccourcisseur.
- **Ajouter un front-end** : hors périmètre de la formation backend.
- **Ajouter un cache ou une file** : aucune mesure ne le justifie à cette
  échelle, et B12 ne les traite pas.

## Conséquences

- Le corrigé est autonome et se lance avec `npm ci`.
- Les tests ne demandent pas Docker : `embedded-postgres` fournit PostgreSQL.
- Docker reste nécessaire pour rejouer l'image et Compose.
- Aucune décision de conception n'est rouverte.
