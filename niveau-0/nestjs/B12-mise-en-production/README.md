# Chapitre B12 — Mise en production

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B11 : authentification, session serveur, configuration validée,
migrations, relations TypeORM, droits `utilisateur`/`admin`, recherche,
statistiques et index. B12 ajoute ce qu'il faut pour construire une image
reproductible, démarrer PostgreSQL et l'API ensemble, appliquer les migrations
au déploiement, exposer deux sondes de santé et journaliser sur la sortie
standard.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de conteneur,
d'image, de migration au déploiement et de logs sont détaillées dans
[`docs/13-mise-en-production.md`](docs/13-mise-en-production.md). Le choix de
déploiement est consigné dans
[`docs/adr/0007-deploiement.md`](docs/adr/0007-deploiement.md).

## Objectif

À la fin de ce chapitre :

- on construit une image Docker en deux étapes, sans compilateur dans l'image
  finale ;
- on utilise un utilisateur non privilégié et un système de fichiers en lecture seule ;
- on compile les migrations en JavaScript pour l'image de production ;
- on applique les migrations avant de démarrer l'API ;
- on distingue `GET /sante` (vie) de `GET /sante/pret` (disponibilité) ;
- on renvoie `503` au format RFC 9457 quand PostgreSQL ne répond pas ;
- on démarre PostgreSQL et l'API avec `docker compose`, dans le bon ordre ;
- on journalise méthode, chemin, statut et durée, sans cookie ni corps ;
- on réutilise les variables de B08 et on garde les secrets hors du dépôt ;
- les tests unitaires, d'intégration et e2e passent ;
- les décisions de conception restent inchangées.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B11**.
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

B12 n'ajoute aucune dépendance npm. Il utilise `node:fetch` fourni par Node et
les outils déjà présents.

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

### 4. Appliquer la migration et le seed

```bash
npm run migration:run
npm run seed
```

La septième migration active `pg_trgm` et crée les index de recherche et de
tri. Le seed crée trois catégories et quatre matériels, dont un masqué.

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal :

```bash
curl -s http://localhost:3000/sante
curl -s http://localhost:3000/sante/pret
```

`/sante` prouve que le processus répond. `/sante/pret` exécute `SELECT 1` et
prouve que PostgreSQL est joignable.

### 6. Lancer les tests

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

`npm test` exécute dans l'ordre les tests unitaires, les tests d'intégration et
les tests e2e. Aucun Docker n'est requis.

## Construire et lancer l'image

Ces commandes n'ont pas été exécutées dans cet environnement, qui n'a pas
Docker. Elles sont fournies pour être rejouées sur une machine équipée.

```bash
docker compose build
docker compose up -d
docker compose ps
curl -s http://localhost:3000/sante
curl -s http://localhost:3000/sante/pret
docker compose logs --tail=20 api
docker compose down
```

Compose attend que `db` soit `healthy` (`pg_isready`), puis l'entrypoint
applique les migrations compilées et démarre Node. L'API devient `healthy`
quand `/sante/pret` répond `200`.

Pour construire seulement l'image :

```bash
docker build -t prets:local .
```

## Routes

| Méthode | Route | Accès | Réponse | Rôle |
|---|---|---|---|---|
| `GET` | `/sante` | public | enveloppe `{statut:"ok"}` | vérifier que l'API répond (vie) |
| `GET` | `/sante/pret` | public | `{statut:"ok",base:"ok"}` ou `503` | vérifier PostgreSQL (disponibilité) |
| `POST` | `/utilisateurs` | public | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs` | admin | page de comptes ou `401`/`403` | lister les comptes |
| `GET` | `/utilisateurs/{id}` | public | un compte ou `400`/`404` | lire un compte |
| `POST` | `/sessions` | public | une session ou `400`/`401`/`429` | se connecter |
| `GET` | `/sessions/moi` | session | la session courante ou `401` | route protégée |
| `DELETE` | `/sessions` | session | `204` ou `401` | se déconnecter |
| `GET` | `/materiels?page=&taille=&categorie=&q=&etat=&tri=` | public | page filtrée | lire le catalogue |
| `GET` | `/materiels/{id}` | public | une fiche ou `404` | lire une fiche |
| `POST` | `/materiels` | session | le matériel créé ou `401` | publier un matériel |
| `PATCH` | `/materiels/{id}` | propriétaire ou admin | le matériel modifié ou `401`/`403`/`404` | modifier |
| `DELETE` | `/materiels/{id}` | propriétaire ou admin | `204` ou `401`/`403`/`404` | retirer du catalogue |
| `GET` | `/statistiques/materiels` | public | agrégats du catalogue visible | lire les chiffres |

## Ce que B12 ajoute

### Image Docker multi-étapes

Le `Dockerfile` sépare la construction de l'exécution. L'étape finale ne
contient ni TypeScript, ni la CLI NestJS, ni les dépendances de test. Elle
tourne avec `USER node`, expose `3000` et déclare un `HEALTHCHECK`.

### Migrations au déploiement

`npm run build` compile `src/` puis `migrations/` dans `dist/`.
`docker/entrypoint.sh` lance `migration:run:prod` avant `node dist/main.js`.
`MIGRATIONS_AU_DEMARRAGE=false` désactive cette étape si les migrations sont
confiées à une tâche séparée.

### Deux sondes de santé

- `GET /sante` ne touche à aucune dépendance : c'est la sonde de vie.
- `GET /sante/pret` exécute `SELECT 1` : c'est la sonde de disponibilité.
  Un échec renvoie `503` au format RFC 9457, sans détail technique.

### Logs

Un middleware `journaliserRequetes()` écrit sur la sortie standard :

```text
[Nest] ... LOG [HTTP] GET /sante 200 1.2 ms
```

Il n'écrit ni corps, ni en-tête, ni cookie. `DATABASE_LOGGING` reste séparé et
vaut `false` par défaut.

### Variables et secrets

B12 réutilise `NODE_ENV`, `PORT`, `DATABASE_URL` et `DATABASE_LOGGING` de B08.
Deux réglages locaux s'ajoutent : `MIGRATIONS_AU_DEMARRAGE` et `PORT_LOCAL`.
Aucun secret réel n'est versionné.

### Durcissement Compose

L'API tourne en lecture seule (`read_only: true`), avec `/tmp` inscriptible,
`cap_drop: ALL` et `no-new-privileges:true`. PostgreSQL garde un volume nommé.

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
| `npm run migration:run` | applique les migrations TypeScript en développement |
| `npm run migration:run:prod` | applique les migrations compilées (`dist/`) |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run seed` | insère les données de démonstration |
| `npm run db:start` | démarre `embedded-postgres` |
| `npm run db:stop` | arrête la base démarrée par `db:start` |
| `docker compose build` | construit l'image de production |
| `docker compose up -d` | démarre `db` puis `api` |
| `docker compose logs -f api` | suit les logs de l'API |

## Structure

```text
B12-mise-en-production/
  Dockerfile                            image multi-étapes, non privilégié, healthcheck
  .dockerignore                         exclut node_modules, dist, .env, données
  docker-compose.yml                    db PostgreSQL + api, ordre et durcissement
  docker/
    entrypoint.sh                       migrations puis démarrage de Node
    healthcheck.mjs                     sonde /sante/pret avec fetch
  tsconfig.migrations.json              compile migrations/ dans dist/migrations
  src/
    main.ts                             arrêt propre et log de démarrage
    app.module.ts                       module racine
    config/                             environnements, base, validation
    common/
      journalisation/                   middleware de journal d'accès
      filtres/                          erreurs RFC 9457, dont 503
    base-de-donnees/entites/            utilisateur, matériel, emprunt, catégorie
    utilisateurs/                       comptes et rôles
    auth/                               connexion, session, gardes
    catalogue/                          recherche, filtres, tri, droits
    statistiques/                       agrégats SQL
    sante/                              vie et disponibilité
    seed/                               données de démonstration
  migrations/                           sept migrations versionnées
  test/
    base-de-donnees.e2e-spec.ts         catalogue, contraintes, /sante/pret
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    auth.e2e-spec.ts                    authentification
    integration/                        parcours complets, recherche, EXPLAIN
  docs/
    13-mise-en-production.md            NOUVEAU : image, migrations, sondes, logs
    adr/0007-deploiement.md             NOUVEAU : décision de B12
    ...                                 docs de B01 à B11
  scripts/postgres-embedded.mjs         option sans Docker
  openapi.yaml                          contrat d'API, version 0.8.0
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.integration.ts          tests d'intégration + setup
  vitest.config.e2e.ts                  tests e2e + setup
  package.json                          versions exactes
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

## Versions

Les versions sont figées et vérifiées le 6 décembre 2026. B12 n'ajoute aucune
dépendance npm.

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| Node.js utilisé pour la vérification | `24.22.1` |
| Image Node de production | `node:24.22.1-bookworm-slim` |
| `@nestjs/core` | `12.6.3` |
| `typeorm` | `1.1.4` |
| `@nestjs/typeorm` | `12.0.3` |
| `pg` | `8.23.1` |
| `@nestjs/config` | `12.1.1` |
| `argon2` | `0.45.2` |
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
| `tsx` | `4.23.15` |
| Vitest | `5.1.2` |
| PostgreSQL | `18.7` |
| `embedded-postgres` (option locale) | `18.7.0-beta.19` |
| `pg_trgm` | extension fournie avec PostgreSQL 18.7 |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

Commandes rejouées dans ce dossier, avec Node **24.22.1** :

```text
npm ci              : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint        : OK
npm run test:unit   : 30 fichiers, 217 tests passés
npm run test:cov    : 100 % statements (348/348), 91,17 % branches (186/204),
                      100 % functions (108/108), 100 % lines (346/346)
npm run test:integration : 8 fichiers, 50 tests passés
npm run test:e2e    : 3 fichiers, 31 tests passés
npm test            : 30 fichiers / 217 tests unitaires,
                      8 fichiers / 50 tests d'intégration,
                      3 fichiers / 31 tests e2e
npm run build       : OK (application et migrations compilées)
npm run typecheck   : OK
```

Les tests d'intégration et e2e utilisent un PostgreSQL 18.7 jetable démarré par
`embedded-postgres` sur le port `55432`. Docker n'est pas nécessaire.

La migration de production compilée a aussi été vérifiée sur un PostgreSQL 18.7
jetable :

```text
npm run migration:run:prod : 7 migrations trouvées, 7 appliquées
```

Le JavaScript compilé a aussi été démarré localement en `NODE_ENV=production`
sur un PostgreSQL jetable : `GET /sante/pret` a répondu `200` avec
`{"donnees":{"statut":"ok","base":"ok"}}`, et le journal a écrit
`GET /sante/pret 200`.

**Docker n'a pas été lancé dans cet environnement.** `docker build` et
`docker compose up` restent à rejouer sur une machine équipée ; aucune sortie
Docker n'est inventée.

Les tests de B12 couvrent :

- la sonde de vie `GET /sante` ;
- la sonde de disponibilité `GET /sante/pret` avec une vraie base ;
- le `503` RFC 9457 quand `SELECT 1` échoue ;
- le titre `Service indisponible` du filtre d'erreurs ;
- le journal d'accès (méthode, chemin, statut, durée) ;
- le choix des migrations TypeScript en développement et compilées en
  production ;
- les parcours de B03 à B11, inchangés.

## Décisions

- L'image est construite en deux étapes pour séparer compilation et exécution.
- La base de l'image est `node:24.22.1-bookworm-slim`, la version Node vérifiée
  dans ce chapitre.
- L'image finale installe seulement les dépendances de production.
- Les migrations sont compilées dans `dist/migrations/` et appliquées par
  l'entrypoint, sauf si `MIGRATIONS_AU_DEMARRAGE=false`.
- `GET /sante` ne touche à rien ; `GET /sante/pret` vérifie PostgreSQL.
- Un échec de disponibilité renvoie `503` RFC 9457.
- Les logs sortent sur stdout et ne contiennent aucune donnée sensible.
- Compose attend `service_healthy` avant de démarrer l'API.
- L'API tourne en lecture seule, sans capacités Linux et sans nouveaux
  privilèges.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B12 ne fait pas

- Aucun registre d'images, aucune signature d'image.
- Aucun déploiement réel, aucune poussée vers un serveur.
- Aucun Kubernetes ni déploiement multi-machines.
- Aucune terminaison TLS : en production, le cookie `Secure` exige HTTPS.
- Aucun gestionnaire de secrets (Vault, secret manager de l'hébergeur).
- Aucune sauvegarde ni restauration PostgreSQL.
- Aucun reverse proxy, limiteur par IP ou en-tête de sécurité supplémentaire.
- Aucune rotation d'image ni stratégie de retour arrière.
- Aucun changement aux seuils de sécurité de B05 ni aux décisions de B08 à B11.

## Sources

Consultées le 6 décembre 2026.

- Docker — Multi-stage builds :
  <https://docs.docker.com/build/building/multi-stage/>
- Docker — Dockerfile reference :
  <https://docs.docker.com/reference/dockerfile/>
- Docker — Build context et `.dockerignore` :
  <https://docs.docker.com/build/building/context/>
- Docker — Control startup and shutdown order in Compose :
  <https://docs.docker.com/compose/how-tos/startup-order/>
- Docker — Compose file reference :
  <https://docs.docker.com/reference/compose-file/>
- Docker Hub — image officielle `node:24.22.1-bookworm-slim` :
  <https://hub.docker.com/_/node>
- PostgreSQL 18 — `pg_isready` :
  <https://www.postgresql.org/docs/18/app-pg-isready.html>
- TypeORM — Migrations setup : <https://typeorm.io/docs/migrations/setup/>
- NestJS — Logger : <https://docs.nestjs.com/techniques/logger>
- NestJS — Configuration :
  <https://docs.nestjs.com/techniques/configuration>
- The Twelve-Factor App — XI. Logs : <https://12factor.net/logs>
- OWASP — Docker Security Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html>
- Node.js — Global objects, `fetch` : <https://nodejs.org/api/globals.html>
- MDN — 503 Service Unavailable :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/503>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
