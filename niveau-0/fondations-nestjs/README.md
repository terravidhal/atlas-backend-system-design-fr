# Fondations NestJS

Cette partie du niveau 0 rassemble le socle pratique : un cours progressif
NestJS, des exercices de system design et un projet de synthèse. Le but n'est
pas de tout lire d'un coup, mais d'écrire du code, de le tester et de le
mesurer.

## Le cours NestJS de zéro

Le dossier [`nestjs-de-zero/`](nestjs-de-zero/README.md) contient des chapitres
autonomes. Chaque chapitre est un projet complet : tu peux entrer dans le
dossier, lancer `npm ci`, lire `README.md` puis `GUIDE.md`, et exécuter
`npm test`.

L'ordre conseillé :

| Série | Chapitres | Ce que tu apprends |
|---|---|---|
| A | `A1` à `A5` | premier contrôleur, routes, validation, services, découpage en modules |
| B | `B1` à `B12` | conception, PostgreSQL, utilisateurs, réponses, authentification, tests, configuration, relations, droits, requêtes, production |
| C | `C1` et `C2` | TypeScript avancé, puis révision complète avec un raccourcisseur d'URL |

Chaque chapitre possède sa propre CI et ses propres tests. Tu peux comparer ta
version avec le code fourni, puis casser quelque chose exprès pour voir un test
échouer.

## Les exercices de system design

Le dossier [`exercices/`](exercices/README.md) propose dix exercices courts et
progressifs : raccourcisseur d'URL, limiteur de requêtes, cache distribué,
système de connexion, notifications, file de tâches planifiées, paiement,
recherche, fil d'actualité, réservation et billetterie.

Pour chacun, commence par écrire les exigences, les volumes et les invariants
avant de choisir une architecture. Les exercices ne demandent pas de déployer
une infrastructure réelle : ils demandent de **justifier** un choix avec des
chiffres et de nommer le goulot.

## Le projet de synthèse

Le dossier [`projet-01/`](projet-01/README.md) contient un raccourcisseur d'URL
complet, avec PostgreSQL, migrations, tests et choix d'architecture expliqués.
C'est le projet de sortie de la série A : lis d'abord sa documentation, puis le
code, puis refais-le sans regarder.

## Règles locales

- Tous les identifiants présents dans les `.env.example` sont des **valeurs de
  test locales**. Ne les réutilise jamais ailleurs.
- Un fichier `.env` réel reste ignoré par Git. Seul `.env.example` est versionné.
- Les tests d'intégration utilisent une vraie base PostgreSQL, pas un mock.
- Aucune dépendance à un service externe n'est nécessaire pour suivre le cours.

## Vérifier un chapitre

Depuis le dossier du chapitre :

```bash
npm ci
npm run lint
npm run typecheck
npm test
```

Si un chapitre fournit un `docker-compose.yml`, tu peux démarrer sa base locale
avec `docker compose up -d`, puis l'arrêter avec `docker compose down -v`.
