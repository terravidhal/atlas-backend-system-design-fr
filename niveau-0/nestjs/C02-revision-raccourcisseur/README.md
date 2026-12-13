# Chapitre C02 — Révision finale : le raccourcisseur d'URL

Ce dossier est un projet NestJS complet et autonome. Il part de la conception
du dossier [`projet-01`](../../projet-01/README.md) et réécrit l'API du
raccourcisseur avec tout ce qui a été appris dans la formation : modules, DTO,
TypeORM et migrations, authentification de B05, droits de B10, requêtes
avancées de B11, Docker de B12, tests unitaires, d'intégration et e2e.

C02 est un chapitre de révision. Le dossier est le **corrigé complet** : il se
lance seul. Le guide pas à pas, les étapes, la grille d'auto-évaluation et les
explications de fichiers sont dans [`GUIDE.md`](GUIDE.md). Le sujet, le modèle de
données et l'API sont détaillés dans [`docs/`](docs/00-sujet.md).

> **Point de départ.** C01 est un atelier TypeScript sans application. Pour C02, le
> point de départ est donc `projet-01` (conception + API en SQL direct), pas le
> code final de C01. C'est la seule exception au « code de départ = code final du
> chapitre précédent », et elle est imposée par le sujet de révision.

## Rôle de C02 dans le parcours

C02 ne remplace ni l'exercice 01 ni `projet-01`. Lis d'abord la **conception**
de `projet-01` (ses documents et son contrat), puis fais C02, puis réalise
l'API de `projet-01`. Les trois étapes du raccourcisseur ont des rôles
distincts :

- [`exercices/01-raccourcisseur-url.md`](../../exercices/01-raccourcisseur-url.md) :
  concevoir en 45 minutes, sans code ;
- [`projet-01/`](../../projet-01/README.md) : livrer une API simple en SQL
  direct ;
- **C02** : réviser avec TypeORM, auth, droits, requêtes avancées et Docker.

## Objectif

À la fin de ce chapitre :

- on repart d'un cahier des charges écrit et on en déduit les modules ;
- on écrit des entités, des relations et six migrations TypeORM ;
- on implémente l'inscription Argon2id et la session serveur de 8 heures ;
- on protège une route par session et par rôle ;
- on vérifie la propriété d'un lien et on renvoie `403` en RFC 9457 ;
- on écrit recherche, filtres, tri, pagination et statistiques SQL ;
- on justifie les index par un plan `EXPLAIN` ;
- on construit une image Docker multi-étapes et un `docker compose` ;
- on applique les migrations compilées au déploiement ;
- on expose `GET /sante` et `GET /sante/pret` ;
- on écrit des tests unitaires, d'intégration et e2e ;
- les décisions de conception de `projet-01` sont reprises sans changement non justifié.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé ; la
  vérification a utilisé 24.22.1).
- npm, fourni avec Node.js.
- Avoir suivi B01 à B12 et lu `projet-01`.
- Aucune base n'est nécessaire pour `npm run test:unit`. Les commandes
  `npm run test:integration`, `npm run test:e2e` et `npm test` démarrent un
  PostgreSQL jetable avec `embedded-postgres` ; Docker reste optionnel.
- Docker n'est nécessaire que pour rejouer `docker build` et
  `docker compose up`.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer

```bash
npm ci
```

C02 n'ajoute aucune dépendance npm par rapport à B12. Il réutilise NestJS 12,
TypeORM 1.1.4, `@nestjs/config`, `argon2`, `class-validator` et les outils de
test.

### 2. Préparer la configuration locale

```bash
cp .env.example .env
```

Le fichier `.env` est ignoré par Git et par Docker. Seul `.env.example` est
versionné, et il ne contient que des valeurs de développement.

### 3. Démarrer PostgreSQL

Option A, si Docker est accessible :

```bash
docker compose up -d db
```

Option B, sinon :

```bash
npm run db:start
```

### 4. Appliquer les migrations et le seed

```bash
npm run migration:run
npm run seed
```

Le seed crée trois comptes (`camille@exemple.test`, `alex@exemple.test`,
`morgan@exemple.test` administrateur), trois étiquettes, quatre liens et trois
clics. Le mot de passe de démonstration est `demonstration-locale-2026` ; ce
n'est pas un secret réel.

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal :

```bash
curl -s http://localhost:3000/sante
curl -s http://localhost:3000/sante/pret
curl -s http://localhost:3000/liens
```

### 6. Lancer les tests

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

`npm test` exécute dans l'ordre les tests unitaires, les tests d'intégration et
les tests e2e. Aucun Docker n'est requis.

## Routes

| Méthode | Route | Accès | Réponse | Rôle |
|---|---|---|---|---|
| `GET` | `/sante` | public | `{statut:"ok"}` | vérifier que l'API répond (vie) |
| `GET` | `/sante/pret` | public | `{statut:"ok",base:"ok"}` ou `503` | vérifier PostgreSQL |
| `POST` | `/utilisateurs` | public | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs` | admin | page de comptes ou `401`/`403` | lister les comptes |
| `GET` | `/utilisateurs/{id}` | public | un compte ou `400`/`404` | lire un compte |
| `POST` | `/sessions` | public | une session ou `400`/`401`/`429` | se connecter |
| `GET` | `/sessions/moi` | session | la session courante ou `401` | route protégée |
| `DELETE` | `/sessions` | session | `204` ou `401` | se déconnecter |
| `GET` | `/liens?page=&taille=&q=&statut=&etiquette=&tri=` | public | page filtrée | lire le catalogue |
| `GET` | `/liens/etiquettes` | public | `{elements}` | lister les étiquettes |
| `GET` | `/liens/{id}` | public | un lien et ses statistiques ou `404` | lire une fiche |
| `POST` | `/liens` | session | le lien créé ou `401`/`409` | créer un lien |
| `PATCH` | `/liens/{id}` | propriétaire ou admin | le lien modifié ou `401`/`403`/`404` | modifier |
| `DELETE` | `/liens/{id}` | propriétaire ou admin | `204` ou `401`/`403`/`404` | suppression logique |
| `GET` | `/{code}` | public | `302` + `Location` ou `404`/`410` | rediriger et compter |
| `GET` | `/statistiques/liens` | public | agrégats SQL | lire les chiffres |

Toutes les erreurs sont en `application/problem+json` (RFC 9457). La redirection
renvoie `Cache-Control: no-store` pour que chaque clic passe par l'API.

## Ce que C02 ajoute par rapport à `projet-01/api`

| Sujet | `projet-01/api` | C02 |
|---|---|---|
| Persistance | SQL direct (`pg` / PGlite) | TypeORM + six migrations |
| Comptes | aucun | Argon2id, session serveur, rôles |
| Propriété | aucune | propriétaire vérifié, admin |
| Recherche | code exact | `q`, `statut`, `etiquette`, tri |
| Statistiques | par lien | par lien et globales |
| Déploiement | `start:prod` | Docker, Compose, sondes, logs |
| Tests | unitaires + e2e | unitaires + intégration + e2e |

## Construire et lancer l'image

Ces commandes n'ont pas été exécutées dans cet environnement, qui n'a pas
Docker. Elles sont fournies pour être rejouées sur une machine équipée.

```bash
docker compose build
docker compose up -d
docker compose ps
curl -s http://localhost:3000/sante/pret
docker compose logs --tail=20 api
docker compose down
```

Compose attend que `db` soit `healthy` (`pg_isready`), puis l'entrypoint
applique les migrations compilées et démarre Node. L'API devient `healthy`
quand `/sante/pret` répond `200`.

Pour construire seulement l'image :

```bash
docker build -t raccourcisseur:local .
```

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run start:prod` | démarre le JavaScript compilé |
| `npm run build` | compile `src/` et `migrations/` dans `dist/` |
| `npm run lint` | analyse le code |
| `npm test` | tests unitaires, puis intégration, puis e2e |
| `npm run test:unit` | tests unitaires seulement |
| `npm run test:cov` | tests unitaires avec couverture et seuils |
| `npm run test:integration` | tests d'intégration avec un PostgreSQL jetable |
| `npm run test:e2e` | tests e2e avec un PostgreSQL jetable |
| `npm run typecheck` | vérifie les types |
| `npm run migration:run` | applique les migrations TypeScript |
| `npm run migration:run:prod` | applique les migrations compilées |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run seed` | insère les données de démonstration |
| `npm run db:start` | démarre `embedded-postgres` |
| `npm run db:stop` | arrête la base démarrée par `db:start` |
| `docker compose build` | construit l'image de production |
| `docker compose up -d` | démarre `db` puis `api` |

## Structure

```text
C02-revision-raccourcisseur/
  Dockerfile                            image multi-étapes, non privilégié
  docker-compose.yml                    PostgreSQL + API, ordre et durcissement
  docker/                               entrypoint et healthcheck
  migrations/                           six migrations versionnées
  src/
    config/                             environnements, base, validation
    common/                             erreurs, enveloppe, journal, sérialisation
    base-de-donnees/entites/            utilisateur, lien, clic, étiquette,
                                        session, tentative
    utilisateurs/                       comptes et Argon2id
    auth/                               connexion, session, gardes, cookies
    liens/                              création, redirection, recherche, droits
    statistiques/                       agrégats SQL
    sante/                              vie et disponibilité
    seed/                               données de démonstration
  test/
    liens.e2e-spec.ts                   parcours HTTP complet
    auth.e2e-spec.ts                    session et limitation
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    integration/                        parcours, droits, recherche, index
  docs/                                 sujet, modèle, API, ADR
  package.json                          versions exactes
  package-lock.json                     verrou des dépendances
  README.md                             ce fichier
  GUIDE.md                              le guide pas à pas
  LICENSE                               licence MIT
```

## Vérification

Commandes rejouées dans ce dossier, avec Node **24.22.1** le 7 décembre 2026 :

```text
npm ci              : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint        : OK, aucun avertissement
npm run build       : OK (application et migrations compilées)
npm run typecheck   : OK
npm test            : 37 fichiers / 250 tests unitaires,
                      3 fichiers / 23 tests d'intégration,
                      3 fichiers / 34 tests e2e
npm run test:cov    : 100 % statements (401/401),
                      92,47 % branches (209/226),
                      100 % functions (118/118),
                      100 % lines (398/398)
npm run migration:run:prod : 6 migrations trouvées, 6 appliquées
                              (PostgreSQL 18.7 jetable)
```

Les tests d'intégration et e2e utilisent un PostgreSQL 18.7 jetable démarré par
`embedded-postgres` sur le port `55432`. Docker n'est pas nécessaire.

**Docker n'a pas été lancé dans cet environnement.** `docker build` et
`docker compose up` restent à rejouer sur une machine équipée ; aucune sortie
Docker n'est inventée.

Les tests couvrent notamment :

- l'inscription, le hash Argon2id et l'unicité de l'email ;
- la connexion, le cookie `HttpOnly`/`SameSite=Lax`, la déconnexion et la
  limitation à cinq essais ;
- la création d'un lien, la collision d'alias et la génération de code ;
- la redirection `302`, le `Cache-Control: no-store` et le comptage ;
- le `410` d'un lien expiré ou supprimé ;
- le `403` d'un autre utilisateur et l'autorisation d'un administrateur ;
- la recherche insensible à la casse, l'échappement de `%`, les filtres, le tri
  et la pagination ;
- les statistiques exactes, l'étiquette vide à zéro et les plans `EXPLAIN` des
  index ;
- les sondes `GET /sante` et `GET /sante/pret`.

## Décisions

- TypeORM `1.1.4`, TypeScript `6.0.3`, `synchronize: false`.
- Argon2id, session serveur de 8 heures, cookie `HttpOnly`/`SameSite=Lax`,
  `Secure` en production.
- 5 essais par fenêtre de 15 minutes.
- Erreurs RFC 9457.
- Aucune nouvelle dépendance npm par rapport à B12.
- Le dossier `projet-01` reste la référence de conception ; C02 ne le modifie
  pas.

## Ce que C02 ne fait pas

- Aucun front-end.
- Aucun cache, aucune file de messages, aucun broker.
- Aucun Kubernetes ni déploiement multi-machines.
- Aucune terminaison TLS : en production, le cookie `Secure` exige HTTPS.
- Aucun gestionnaire de secrets.
- Aucune sauvegarde ni restauration PostgreSQL.
- Aucun quota par compte.
- Aucun changement non justifié aux décisions de conception.

## Sources

Consultées le 7 décembre 2026.

- NestJS — Authentication :
  <https://docs.nestjs.com/security/authentication>
- NestJS — TypeORM : <https://docs.nestjs.com/data/typeorm>
- TypeORM — Relations : <https://typeorm.io/docs/relations/relations>
- TypeORM — Migrations setup : <https://typeorm.io/docs/migrations/setup/>
- PostgreSQL 18 — Chapter 11. Indexes :
  <https://www.postgresql.org/docs/18/indexes.html>
- Docker — Multi-stage builds :
  <https://docs.docker.com/build/building/multi-stage/>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- OWASP — Authorization Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
