# B12 — Mise en production

<!-- parcours-nav:start -->
> **Tu es ici : étape 37 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B12.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie plus lourde.** Ce chapitre utilise Docker et PostgreSQL 18. Compte environ 4 Go de mémoire libre. Si ta machine est faible, utilise GitHub Codespaces, ou lis sans exécuter Docker. Détails : [docs/AVANT-DE-COMMENCER.md](../../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Durée** : 5 à 7 h · **Prérequis** : B11 terminé ·
> **Livrable** : une API livrée en image Docker multi-étapes, démarrée avec
> PostgreSQL par `docker compose`, avec migrations au déploiement, deux sondes
> de santé et des logs sur la sortie standard.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre une image, un conteneur et un registre ;
- [ ] écrire un `Dockerfile` en deux étapes, sans compilateur dans l'image
      finale ;
- [ ] faire tourner l'application avec un utilisateur non privilégié ;
- [ ] compiler les migrations en JavaScript pour l'image de production ;
- [ ] appliquer les migrations avant de démarrer l'API ;
- [ ] distinguer une sonde de vie d'une sonde de disponibilité ;
- [ ] renvoyer `503` au format RFC 9457 quand PostgreSQL ne répond pas ;
- [ ] démarrer PostgreSQL et l'API avec `docker compose`, dans le bon ordre ;
- [ ] journaliser méthode, chemin, statut et durée sans écrire de donnée
      sensible ;
- [ ] réutiliser les variables de B08 et garder les secrets hors du dépôt ;
- [ ] expliquer ce qui reste à faire avant un vrai déploiement ;
- [ ] lancer les tests sans Docker, avec un PostgreSQL jetable.

**Pourquoi ce chapitre existe.** B11 sait chercher, filtrer, trier et calculer
des statistiques. Mais l'application ne se lance qu'avec `npm run start:dev` sur
une machine préparée à la main. Personne ne peut la livrer de façon
reproductible, savoir si elle peut recevoir du trafic ou retrouver ses logs. B12
transforme le projet en artefact déployable : une image, une base, des
migrations, des sondes et des logs.

```mermaid
flowchart LR
    B11["B11<br/>recherche, stats<br/>index EXPLAIN"] --> B12["B12<br/>image Docker<br/>compose, sondes, logs"]
    B12 --> C01["Bonus C01<br/>TypeScript"]
    C01 --> C02["Bonus C02<br/>révision"]
```

**Ce que l'on ne fait pas encore.** On ne pousse pas l'image dans un registre,
on ne signe pas l'image, on ne déploie sur aucun serveur, on ne met pas en place
TLS, un reverse proxy, un gestionnaire de secrets, des sauvegardes ni
Kubernetes. On explique ces sujets, on ne les prétend pas faits. On ne change
aucune décision de B05, B08, B09, B10 ou B11.

**Décisions validées le 6 décembre 2026, conservées sans changement.**

| Sujet | Décision |
|---|---|
| Hachage | Argon2id, paramètres OWASP déjà écrits dans B03 |
| Session | session serveur de 8 heures |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Secure` en production |
| Limitation | 5 essais par fenêtre de 15 minutes |
| Erreurs | RFC 9457, `application/problem+json` |
| ORM | TypeORM 1.1.4 |
| Compilateur | TypeScript 6.0.3 |
| Schéma | `synchronize: false`, migrations versionnées |

**Comment lire ce chapitre.** Le dossier est déjà complet et se lance seul. Lis
d'abord l'objectif et l'arborescence, puis rejoue les étapes. Les fichiers
`Dockerfile`, `docker/entrypoint.sh`, `docker-compose.yml`,
`src/sante/sante.service.ts` et `src/config/database.config.ts` méritent une
lecture ligne par ligne.

## 2. Arborescence

```text
B12-mise-en-production/
  Dockerfile                            image multi-étapes, non privilégié, healthcheck
  .dockerignore                         exclut node_modules, dist, .env, données
  docker-compose.yml                    PostgreSQL + API, ordre et durcissement
  docker/
    entrypoint.sh                       applique les migrations puis lance Node
    healthcheck.mjs                     sonde /sante/pret avec fetch
  tsconfig.migrations.json              compile migrations/ dans dist/migrations
  src/
    main.ts                             arrêt propre et log de démarrage
    app.module.ts                       module racine
    config/
      application.ts                    pipes, intercepteurs, filtre, journal
      configuration.ts                  configuration typée
      database.config.ts                chemins de migrations selon l'environnement
      data-source.ts                    DataSource pour la CLI et le seed
      environnement.ts                  validation des variables B08
      validation.ts                     pipe de validation commun
    common/
      journalisation/
        journal-requetes.middleware.ts  journal d'accès sur stdout
        journal-requetes.middleware.spec.ts
      filtres/
        filtre-exceptions-http.ts        RFC 9457, dont le 503
      interception/                     enveloppe et temps de réponse
      serialisation/                    jamais de hash dans une réponse
    base-de-donnees/entites/            utilisateur, matériel, emprunt, catégorie,
                                        session, tentative
    utilisateurs/                       comptes et rôles
    auth/                               connexion, session, gardes
    catalogue/                          recherche, filtres, tri, droits
    statistiques/                       agrégats SQL
    sante/
      sante.controller.ts               GET /sante et GET /sante/pret
      sante.service.ts                  SELECT 1 et 503 RFC 9457
      sante.controller.spec.ts
      sante.service.spec.ts
      sante.module.ts
    seed/                               données de démonstration
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts
    1764850500000-AjouterRolesAdminEtUtilisateur.ts
    1764850600000-AjouterIndexRechercheEtStatistiques.ts
  test/
    setup-environnement.ts              NODE_ENV=test + URL jetable
    support/base-de-test.ts             démarre PostgreSQL jetable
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
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B11. Les
autres sont modifiés pour brancher les sondes, le journal et les migrations
compilées.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé ; la vérification de ce chapitre a utilisé Node **24.22.1**.

```bash
node --version
npm --version
```

On part du **code final de B11**. Si tu ne l'as pas, copie le dossier
`B11-requetes-avancees` sous le nom `B12-mise-en-production`, sans
`node_modules`, `dist`, `coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape. Si tu suis le dossier tel quel,
passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B11 | tout le dossier | `npm ci` | `chore(b12): initialize chapter from b11` |
| 2 | Ajouter les sondes de santé | `sante/`, filtre `503`, tests | `npm run test:unit` | `feat(b12): add readiness probe` |
| 3 | Journaliser les requêtes | middleware, `application.ts`, test | `npm run test:unit` | `feat(b12): add request logging` |
| 4 | Compiler les migrations | `tsconfig.migrations.json`, scripts, config | `npm run build` | `feat(b12): compile migrations for production` |
| 5 | Construire l'image | `Dockerfile`, `docker/`, `.dockerignore` | `npm run lint && npm run build` | `feat(b12): add multi-stage docker image` |
| 6 | Décrire Compose | `docker-compose.yml`, `.env.example` | `npm run typecheck` | `feat(b12): add postgres compose stack` |
| 7 | Tester la disponibilité | e2e `/sante/pret` | `npm test` | `test(b12): cover readiness and logging` |
| 8 | Écrire la documentation | `docs/13-*`, `docs/adr/0007-*`, `README.md`, `GUIDE.md`, `openapi.yaml` | `npm run lint && npm test && npm run build` | `docs(b12): add production chapter guide` |
| 9 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b12 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B11

**But.** Obtenir un projet identique à la fin de B11, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B12 réutilise NestJS 12,
TypeORM 1.1.4, `@nestjs/config`, `class-validator` et les outils de test de B11.

**Vérification.**

```bash
npm test
```

Les tests de B11 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "chore(b12): initialize chapter from b11"
```

#### Étape 2 — Ajouter les sondes de santé

**But.** Séparer « le processus répond » de « la base répond ».

**Ce qui change.**

- `src/sante/sante.service.ts` exécute `SELECT 1` et lève un
  `ServiceUnavailableException` en cas d'échec ;
- `src/sante/sante.controller.ts` expose `GET /sante/pret` ;
- `src/sante/sante.module.ts` déclare le service ;
- `src/common/filtres/filtre-exceptions-http.ts` connaît le titre du `503` ;
- des tests unitaires couvrent le succès, l'échec et le titre.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "feat(b12): add readiness probe"
```

#### Étape 3 — Journaliser les requêtes

**But.** Écrire un journal d'accès utile, sans donnée sensible.

**Ce qui change.**

- `src/common/journalisation/journal-requetes.middleware.ts` écoute `finish` et
  écrit méthode, chemin, statut et durée ;
- `src/config/application.ts` branche le middleware pour l'application et les
  tests ;
- un test unitaire vérifie que la suite est appelée et que la ligne est écrite.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "feat(b12): add request logging"
```

#### Étape 4 — Compiler les migrations

**But.** Faire tourner les migrations dans une image qui ne contient pas
TypeScript.

**Ce qui change.**

- `tsconfig.migrations.json` compile `migrations/` dans `dist/migrations/` ;
- `package.json` ajoute `build:migrations`, `migration:run:prod` et
  `migration:show:prod` ;
- `src/config/database.config.ts` choisit `migrations/*.ts` en développement et
  `dist/migrations/*.js` en production ;
- des tests unitaires couvrent les deux chemins.

**Vérification.**

```bash
npm run build
```

Puis, avec une base accessible en production :

```bash
NODE_ENV=production npm run migration:run:prod
```

Résultat attendu : les sept migrations sont trouvées et appliquées. La
vérification réelle du chapitre a produit :

```text
7 migrations were found in the source code.
7 migrations are new migrations must be executed.
...
MIGRATIONS=7
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "feat(b12): compile migrations for production"
```

#### Étape 5 — Construire l'image

**But.** Décrire une image reproductible, sans compilateur ni dépendances de
test dans l'étape finale.

**Ce qui change.**

- `Dockerfile` : étapes `construction` et `production` ;
- `docker/entrypoint.sh` : migrations puis `exec node dist/main.js` ;
- `docker/healthcheck.mjs` : sonde `/sante/pret` avec `fetch` ;
- `.dockerignore` : exclut `node_modules`, `dist`, `.env` et les données
  locales.

**Vérification.** Sans Docker, on vérifie ce qui est vérifiable :

```bash
npm run lint
npm run build
```

Avec Docker, sur une machine équipée :

```bash
docker build -t prets:local .
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "feat(b12): add multi-stage docker image"
```

#### Étape 6 — Décrire Compose

**But.** Démarrer PostgreSQL et l'API dans le bon ordre, avec des healthchecks.

**Ce qui change.**

- `docker-compose.yml` ajoute les services `db` et `api` ;
- `api` attend `db` avec `condition: service_healthy` ;
- l'API tourne en lecture seule, sans capacités Linux et sans nouveaux
  privilèges ;
- `.env.example` documente `MIGRATIONS_AU_DEMARRAGE` et `PORT_LOCAL`.

**Vérification.**

```bash
npm run typecheck
```

La configuration Compose se vérifie avec Docker :

```bash
docker compose config
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "feat(b12): add postgres compose stack"
```

#### Étape 7 — Tester la disponibilité

**But.** Prouver contre un vrai PostgreSQL que la sonde répond, et que les
parcours de B03 à B11 n'ont pas régressé.

**Ce qui change.** `test/base-de-donnees.e2e-spec.ts` ajoute un test
`GET /sante/pret`. Le reste des tests ne change pas.

**Vérification.**

```bash
npm test
```

Résultats réels du dossier :

```text
30 fichiers / 217 tests unitaires
8 fichiers / 50 tests d'intégration
3 fichiers / 31 tests e2e
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "test(b12): cover readiness and logging"
```

#### Étape 8 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit de
`Dockerfile`.

**Ce qui change.** Création de `docs/13-mise-en-production.md` et de
`docs/adr/0007-deploiement.md` ; mise à jour de `README.md`, `GUIDE.md` et
`openapi.yaml` (version `0.8.0`).

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B12-mise-en-production
git commit -m "docs(b12): add production chapter guide"
```

#### Étape 9 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B12 comme disponible ;
`docs/VERSIONS.md` note la vérification de B12.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b12 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'un déploiement

```mermaid
sequenceDiagram
    autonumber
    actor O as Orchestrateur
    participant C as docker compose
    participant D as PostgreSQL
    participant E as entrypoint.sh
    participant A as API Nest

    O->>C: docker compose up -d
    C->>D: démarre db
    D-->>C: healthcheck pg_isready OK
    C->>E: démarre api (depends_on healthy)
    E->>D: migration:run:prod
    D-->>E: 7 migrations appliquées
    E->>A: exec node dist/main.js
    A->>D: SELECT 1 (sonde /sante/pret)
    D-->>A: OK
    C->>A: healthcheck HTTP 200
    C-->>O: api healthy
```

L'ordre compte : la base d'abord, les migrations ensuite, l'application en
dernier. Une sonde de disponibilité qui échoue retire l'instance du trafic sans
la tuer.

### `Dockerfile`

**Rôle.** Construire une image de production reproductible.

**Les lignes importantes.**

1. La première étape part de `node:24.22.1-bookworm-slim` et installe toutes les
   dépendances avec `npm ci`.
2. `COPY package.json package-lock.json ./` précède le code : la couche `npm ci`
   reste en cache tant que le verrou ne change pas.
3. `RUN npm run build` produit `dist/` et `dist/migrations/`.
4. La seconde étape repart de la même image de base, sans les outils.
5. `npm ci --omit=dev` n'installe que les dépendances de production.
6. `COPY --from=construction /app/dist ./dist` récupère le résultat compilé.
7. `USER node` abandonne les privilèges ; `EXPOSE 3000` documente le port.
8. `HEALTHCHECK` appelle `docker/healthcheck.mjs`.
9. `ENTRYPOINT ["sh", "docker/entrypoint.sh"]` applique les migrations puis
   lance Node.

**À retenir.** Une image ne doit pas contenir ce qui sert seulement à la
construire : compilateur, tests, dépendances de développement.

**Piège.** Copier tout le dossier avant `npm ci` invalide le cache à chaque
changement de code et allonge chaque construction.

### `.dockerignore`

**Rôle.** Retirer du contexte de construction ce qui ne doit pas y entrer.

**Les lignes importantes.**

1. `node_modules`, `dist`, `coverage` et `*.tsbuildinfo` sont régénérés dans
   l'image.
2. `.env` et `.env.*` sont exclus : aucun secret ne doit entrer dans une couche
   Docker.
3. `.pgdata`, `.pgdata-test`, `.git`, `.github` et les fichiers d'éditeur ne
   servent pas à l'image.
4. `.env.example` reste autorisé : c'est un modèle sans secret.

**À retenir.** Un `.dockerignore` protège autant qu'il accélère.

**Piège.** Sans `.dockerignore`, un `.env` oublié peut être copié par
`COPY . .` et rester dans l'image, même s'il est supprimé plus tard.

### `docker/entrypoint.sh`

**Rôle.** Appliquer les migrations, puis démarrer l'application.

**Les lignes importantes.**

1. `set -eu` arrête le script à la première erreur ou variable absente.
2. `MIGRATIONS_AU_DEMARRAGE` vaut `true` par défaut.
3. `node ./node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js`
   utilise les migrations compilées.
4. `exec node dist/main.js` remplace le shell : le processus Node reçoit
   directement `SIGTERM`.

**À retenir.** `exec` est essentiel pour que `docker stop` ferme proprement
l'application au lieu de tuer un shell qui laisse Node orphelin.

**Piège.** Lancer `node` sans `exec` fait que le signal d'arrêt va au shell, pas
à Node.

### `docker/healthcheck.mjs`

**Rôle.** Interroger `/sante/pret` depuis l'intérieur du conteneur.

**Les lignes importantes.**

1. Le port vient de `PORT`, avec `3000` par défaut.
2. `fetch` est fourni par Node : aucun `curl` n'est installé dans l'image.
3. `AbortSignal.timeout(4000)` borne l'attente.
4. Un statut non `2xx` ou un `donnees.statut` différent de `ok` fait sortir en
   code `1`.
5. Une erreur réseau fait aussi sortir en code `1`.

**À retenir.** Docker ne lit que le code de sortie : `0` est sain, tout le reste
est malsain.

**Piège.** Une sonde qui ne vérifie que le code HTTP sans lire le corps peut
accepter une page d'erreur renvoyée par un proxy.

### `docker-compose.yml`

**Rôle.** Décrire la démonstration locale : PostgreSQL puis API.

**Les lignes importantes.**

1. `db` utilise `postgres:18.7` et un volume nommé `postgres_data`.
2. Le `healthcheck` de `db` appelle `pg_isready`.
3. `api` dépend de `db` avec `condition: service_healthy`.
4. `DATABASE_URL` utilise l'hôte `db`, le nom du service dans le réseau Compose.
5. `MIGRATIONS_AU_DEMARRAGE` est passé à l'entrypoint.
6. `read_only: true` et `tmpfs: /tmp` empêchent l'écriture sur le disque.
7. `cap_drop: ALL` et `no-new-privileges:true` réduisent les privilèges.
8. Le `healthcheck` de `api` appelle `docker/healthcheck.mjs`.

**À retenir.** `depends_on` seul attend que le conteneur soit « démarré », pas
qu'il soit « prêt ». `condition: service_healthy` attend le healthcheck.

**Piège.** Mettre `POSTGRES_PASSWORD` dans un fichier commité. Ici, la valeur
`POSTGRES_PASSWORD` est une valeur de démonstration, jamais un secret réel.

### `src/sante/sante.service.ts`

**Rôle.** Vérifier que PostgreSQL répond, sans fuiter de détail technique.

**Les lignes importantes.**

1. `@InjectDataSource()` donne accès à la connexion TypeORM.
2. `await this.base.query('SELECT 1')` prouve une connexion utilisable.
3. En cas d'échec, `Logger.warn` garde le détail côté serveur.
4. `ServiceUnavailableException` renvoie `503`.
5. Le corps du problème contient `type`, `title`, `status` et `detail`, sans
   adresse de base ni message du pilote.

**À retenir.** Une sonde de disponibilité doit échouer proprement : un `503`
RFC 9457 est plus utile qu'un `500` avec une pile d'appels.

**Piège.** Renvoyer `erreur.message` au client peut exposer un hôte, un
utilisateur ou un nom de base.

### `src/sante/sante.controller.ts`

**Rôle.** Exposer les deux sondes.

**Les lignes importantes.**

1. `GET /sante` ne dépend de rien : c'est la sonde de vie.
2. `GET /sante/pret` délègue au service : c'est la sonde de disponibilité.
3. Le contrôleur reste mince : aucune requête SQL dans le contrôleur.
4. L'enveloppe `donnees`/`meta` s'applique automatiquement.

**À retenir.** Vie et disponibilité répondent à deux questions différentes ;
les mélanger provoque des redémarrages inutiles.

**Piège.** Faire de `/sante` une sonde qui interroge la base : une panne de base
redémarre alors toutes les instances applicatives.

### `src/common/journalisation/journal-requetes.middleware.ts`

**Rôle.** Écrire une ligne de journal par requête, sur stdout.

**Les lignes importantes.**

1. `process.hrtime.bigint()` mesure une durée monotone.
2. `reponse.on('finish')` se déclenche quand la réponse est réellement envoyée.
3. `requete.path` exclut la query string, qui peut contenir des données.
4. La ligne contient méthode, chemin, statut et durée.
5. Aucun corps, en-tête ou cookie n'est journalisé.

**À retenir.** Un journal d'accès est un flux d'événements : on l'écrit sur
stdout et l'environnement le collecte.

**Piège.** Journaliser l'URL complète peut écrire un jeton de réinitialisation
ou un email dans les logs.

### `src/config/database.config.ts`

**Rôle.** Choisir le bon dossier de migrations selon l'environnement.

**Les lignes importantes.**

1. `MIGRATIONS_DEVELOPPEMENT` vaut `migrations/*.ts`.
2. `MIGRATIONS_PRODUCTION` vaut `dist/migrations/*.js`.
3. `construireOptionsBase` reçoit le chemin en paramètre, avec un défaut
   TypeScript pour les tests.
4. `optionsDepuisEnvironnement` lit `application.environnement`.
5. `synchronize: false` et `migrationsRun: false` restent inchangés.

**À retenir.** Le code de production ne doit pas dépendre de `tsx` ni de
TypeScript pour migrer.

**Piège.** Garder `migrations/*.ts` dans l'image finale : la CLI ne trouve aucun
fichier, ou échoue à charger TypeScript.

### `tsconfig.migrations.json` et les scripts

**Rôle.** Compiler les migrations à part de l'application.

**Les lignes importantes.**

1. `extends` reprend la configuration commune.
2. `rootDir: "."` et `outDir: "./dist"` placent `migrations/x.ts` dans
   `dist/migrations/x.js`.
3. `incremental: false` évite de mélanger les fichiers d'état avec `nest build`.
4. `build` lance `nest build` puis `build:migrations`.
5. `migration:run:prod` utilise `node`, pas `tsx`.

**À retenir.** Un artefact de production ne doit pas embarquer la chaîne de
compilation.

**Piège.** Compiler les migrations dans `dist/src/migrations` casse le chemin
attendu par `database.config.ts`.

### `.env.example`

**Rôle.** Documenter les variables sans fournir de secret.

**Les lignes importantes.**

1. Les variables de B08 restent : `NODE_ENV`, `PORT`, `DATABASE_URL`,
   `DATABASE_LOGGING`.
2. `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` servent à Compose.
3. `MIGRATIONS_AU_DEMARRAGE` contrôle l'entrypoint.
4. `PORT_LOCAL` contrôle le port publié sur l'hôte.
5. Toutes les valeurs sont des valeurs de développement manifestes.

**À retenir.** Un fichier d'exemple ne doit jamais contenir une valeur qui
fonctionne en production.

**Piège.** Commiter un `.env.production` : même supprimé ensuite, il reste dans
l'historique Git.

### `docs/13-mise-en-production.md` et `docs/adr/0007-deploiement.md`

**Rôle.** Approfondir les notions et garder la décision.

**Les lignes importantes.**

1. La note explique image, conteneur, registre, multi-étapes, migrations,
   sondes, logs et secrets.
2. Elle rappelle que Docker n'a pas été lancé dans cet environnement.
3. L'ADR compare les stratégies de migration et les alternatives écartées.
4. L'ADR rappelle que les décisions de conception ne changent pas.

**À retenir.** Une décision de déploiement se relit avec l'artefact, pas
seulement avec le schéma.

**Piège.** Écrire « déployé » alors que seule l'image a été décrite. La
documentation doit distinguer ce qui est vérifié de ce qui reste à rejouer.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Avoid referencing unbound methods` au lint | `expect(base.query)` sur une méthode non liée | capturer `vi.fn()` dans une variable et l'asserter |
| `Cannot find module '/app/dist/main.js'` | `npm run build` a échoué ou `dist` n'a pas été copié | vérifier l'étape `construction` et `COPY --from` |
| `relation "utilisateur" does not exist` | migrations non appliquées | `MIGRATIONS_AU_DEMARRAGE=true` ou `migration:run:prod` |
| `password authentication failed` | mauvais mot de passe ou URL mal formée | vérifier `DATABASE_URL`, encoder les caractères spéciaux |
| `EACCES: permission denied` | fichier non lisible par `node` | copier avec les bons droits, ne pas écrire dans l'image |
| `api` reste `unhealthy` | `/sante/pret` échoue : la base est absente | `docker compose logs api` et état de `db` |
| `ECONNREFUSED db:5432` | l'API démarre avant PostgreSQL | garder `condition: service_healthy` |
| Le cookie de session n'est pas renvoyé | `Secure` exige HTTPS | terminer TLS devant l'API |
| `extension "pg_trgm" is not available` | extension absente | installer `postgresql-contrib` ou utiliser `embedded-postgres` |
| `0 migrations are already loaded` mais 7 trouvées | première exécution sur une base neuve | normal : les sept migrations vont être appliquées |
| `Cannot use import statement outside a module` | migration `.ts` lancée par `node` | utiliser `migration:run` (`tsx`) en développement |
| Le conteneur s'arrête sans message | `set -eu` a arrêté l'entrypoint | lire `docker compose logs api` |

### Le vrai avertissement de lint rencontré

Le premier test de `SanteService` écrivait :

```ts
expect(base.query).toHaveBeenCalledWith('SELECT 1');
```

`oxlint` a signalé :

```text
warning typescript(unbound-method): Avoid referencing unbound methods which may
cause unintentional scoping of `this`.
```

La correction est de capturer la doublure :

```ts
const query = vi.fn(reponse);
const base = { query } as unknown as DataSource;
// ...
expect(query).toHaveBeenCalledWith('SELECT 1');
```

C'est une vraie erreur rencontrée pendant l'écriture de ce chapitre.

### Voir la vraie forme d'un 503

Avec une base arrêtée, la sonde de disponibilité répond :

```json
{
  "type": "https://exemple.test/problem/base-indisponible",
  "title": "Service indisponible",
  "status": 503,
  "detail": "La base de données ne répond pas pour le moment.",
  "instance": "/sante/pret"
}
```

Le message technique du pilote reste dans les lignes `WARN` du serveur.

### Pourquoi `exec` dans l'entrypoint

Sans `exec`, le script shell reste le processus principal du conteneur. Quand
Docker envoie `SIGTERM`, le shell le reçoit et peut terminer sans transmettre le
signal à Node. Avec `exec`, Node devient le processus principal et
`app.enableShutdownHooks()` peut fermer les connexions.

## 6. Exercice corrigé

### Énoncé

Ajoute une route publique `GET /sante/version` qui renvoie le nom et la version
de l'application, lus dans `package.json`.

```text
GET /sante/version
```

- la route ne lit aucun secret ;
- elle renvoie `{ nom, version }` ;
- le nom et la version viennent de `package.json`, pas d'une constante recopiée ;
- un test unitaire et un test e2e couvrent le comportement ;
- aucune nouvelle dépendance.

### Contraintes

- [ ] créer `src/config/version.ts` qui lit `package.json` ;
- [ ] importer ce module dans `SanteController` ;
- [ ] la route passe par l'enveloppe `donnees`/`meta` ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

`import.meta.url` donne l'URL du fichier courant. Depuis `src/config/version.ts`
comme depuis `dist/config/version.js`, `../../package.json` pointe vers la racine
du projet. Utilise `readFileSync` de `node:fs`.

### Correction

**1. Lire la version.**

```ts
// src/config/version.ts
import { readFileSync } from 'node:fs';

interface Paquet {
  name: string;
  version: string;
}

// Le chemin fonctionne en développement (`src/config/`) et dans l'image
// (`dist/config/`) : dans les deux cas, `../../package.json` est à la racine.
const paquet = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
) as Paquet;

export const NOM_PAQUET = paquet.name;
export const VERSION_APPLICATION = paquet.version;
```

**2. La route.**

```ts
// src/sante/sante.controller.ts
import { Controller, Get } from '@nestjs/common';
import { NOM_PAQUET, VERSION_APPLICATION } from '../config/version.js';
import type { EtatDisponibilite } from './sante.service.js';
import { SanteService } from './sante.service.js';

@Controller('sante')
export class SanteController {
  constructor(private readonly sante: SanteService) {}

  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }

  @Get('pret')
  pret(): Promise<EtatDisponibilite> {
    return this.sante.verifierDisponibilite();
  }

  // La version sert au déploiement et au support : elle ne contient aucun
  // secret et ne dépend pas de la base.
  @Get('version')
  version(): { nom: string; version: string } {
    return { nom: NOM_PAQUET, version: VERSION_APPLICATION };
  }
}
```

**3. Le test unitaire.**

```ts
// src/sante/sante.controller.spec.ts
import { NOM_PAQUET, VERSION_APPLICATION } from '../config/version.js';

it('renvoie le nom et la version du paquet', () => {
  const controller = creerControleur();

  expect(controller.version()).toEqual({
    nom: NOM_PAQUET,
    version: VERSION_APPLICATION,
  });
});
```

**4. Le test e2e.**

```ts
// test/base-de-donnees.e2e-spec.ts
it('GET /sante/version renvoie la version du paquet', async () => {
  const reponse = await request(app.getHttpServer()).get('/sante/version');

  expect(reponse.status).toBe(200);
  expect(reponse.body.donnees).toEqual({
    nom: 'b12-mise-en-production',
    version: expect.stringMatching(/^\d+\.\d+\.\d+$/),
  });
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et `GET /sante/version` renvoie le nom du paquet
et sa version.

### Ce que l'exercice apprend

Une information de déploiement se lit à la source, pas recopiée. Le même chemin
fonctionne en TypeScript et dans l'image compilée. La version est publique :
elle ne doit jamais contenir de secret ni d'identifiant interne.

## 7. Pour aller plus loin

- **Docker — Multi-stage builds** —
  <https://docs.docker.com/build/building/multi-stage/> — pourquoi séparer
  construction et exécution, et comment copier seulement l'artefact utile.
- **Docker — Control startup and shutdown order in Compose** —
  <https://docs.docker.com/compose/how-tos/startup-order/> — `depends_on`,
  `condition: service_healthy` et l'ordre d'arrêt.
- **OWASP — Docker Security Cheat Sheet** —
  <https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html>
  — utilisateur non privilégié, capacités, lecture seule et secrets.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Les sept migrations sont appliquées et `synchronize: false` reste vrai.
- [ ] `npm run build` compile `dist/` et `dist/migrations/`.
- [ ] `npm run migration:run:prod` applique les sept migrations compilées.
- [ ] `GET /sante` répond `200` sans dépendre de la base.
- [ ] `GET /sante/pret` répond `200` quand PostgreSQL répond.
- [ ] `GET /sante/pret` répond `503` RFC 9457 quand PostgreSQL est absent.
- [ ] Le `Dockerfile` a deux étapes et se termine par `USER node`.
- [ ] `.dockerignore` exclut `node_modules`, `dist` et les fichiers `.env`.
- [ ] `docker-compose.yml` attend `service_healthy` avant de démarrer l'API.
- [ ] L'API tourne en lecture seule, sans capacités et sans nouveaux privilèges.
- [ ] Les logs sortent sur stdout et ne contiennent ni cookie ni corps.
- [ ] Aucun secret réel dans le dépôt ; seul `.env.example` est versionné.
- [ ] `npm run lint` passe.
- [ ] `npm run test:unit` passe (30 fichiers, 217 tests).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95` :
      statements 100 %, branches 91,17 %, functions 100 %, lines 100 %.
- [ ] `npm run test:integration` passe (8 fichiers, 50 tests).
- [ ] `npm run test:e2e` passe (3 fichiers, 31 tests).
- [ ] `npm test` passe (217 unitaires, 50 intégration, 31 e2e).
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais si tu rejoues le chapitre.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Aucun nom de ville ni de pays dans les exemples.
- [ ] Les sources sont citées et libres.
- [ ] Les décisions validées de B05, B08, B09, B10 et B11 sont conservées sans
      changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B11 — Requêtes avancées](../B11-requetes-avancees/GUIDE.md) · **Étape suivante :** [C01 — TypeScript utile pour NestJS](../C01-typescript-pour-nestjs/GUIDE.md)
<!-- parcours-nav-footer:end -->
