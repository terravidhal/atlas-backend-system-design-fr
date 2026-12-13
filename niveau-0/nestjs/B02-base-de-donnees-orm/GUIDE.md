# B02 — Base de données, ORM et migrations

<!-- parcours-nav:start -->
> **Tu es ici : étape 27 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B02.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie plus lourde.** Ce chapitre a besoin de PostgreSQL 18, ou de Docker, ou du PostgreSQL embarqué fourni. Compte 8 Go de mémoire pour être à l'aise. Si ta machine est faible, utilise GitHub Codespaces (2 cœurs, 8 Go par défaut). Détails et limites : [docs/AVANT-DE-COMMENCER.md](../../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Durée** : 5 à 7 h · **Prérequis** : B01 terminé ·
> **Livrable** : une API NestJS branchée sur PostgreSQL, avec deux migrations,
> un seed et des tests e2e contre une vraie base.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer le rôle d'un ORM et pourquoi on garde `synchronize: false` ;
- [ ] démarrer PostgreSQL avec Docker Compose ou `embedded-postgres` ;
- [ ] configurer TypeORM avec une `DATABASE_URL` validée au démarrage ;
- [ ] écrire une entité TypeORM et la relier à une table ;
- [ ] créer, lancer et annuler une migration ;
- [ ] brancher un dépôt derrière une interface et l'implémenter avec TypeORM ;
- [ ] insérer des données de démonstration avec un seed idempotent ;
- [ ] tester le dépôt et les contraintes contre un vrai PostgreSQL.

**Pourquoi ce chapitre existe.** Une API qui garde ses données dans un tableau
JavaScript perd tout au redémarrage. Il faut une base, un schéma versionné et un
moyen de vérifier que les contraintes fonctionnent vraiment. B02 transforme le
modèle conçu en B01 en tables PostgreSQL, puis branche un premier dépôt sur ces
tables.

```mermaid
flowchart LR
    B01["B01<br/>modèle et routes<br/>squelette NestJS"] --> B02["B02<br/>PostgreSQL<br/>entités, migrations<br/>dépôt, seed"]
    B02 --> B03["B03<br/>création de compte<br/>et enregistrement"]
    B02 --> B09["B09<br/>relations entre entités"]
```

**Ce que l'on ne fait pas encore.** On ne crée pas de compte, on n'authentifie
personne et on n'ajoute pas de relations TypeORM (`ManyToOne`, `OneToMany`). Les
routes d'écriture arrivent en B03 et B09. B02 se concentre sur la persistance et la
lecture d'un catalogue.

**Comment lire ce chapitre.** Le dossier est déjà complet : tu peux le lancer
immédiatement. Lis d'abord les objectifs et l'arborescence, puis rejoue les
étapes. Les migrations et le seed sont volontairement petits : lis chaque ligne
de SQL avant de la considérer comme acquise.

## 2. Arborescence

```text
B02-base-de-donnees-orm/
  src/
    main.ts                             point d'entrée : démarre Nest
    app.module.ts                       module racine : base, santé, catalogue
    config/
      database.config.ts                lit et valide DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeOrmModule dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts              table materiel
        emprunt.entity.ts               table emprunt
    catalogue/
      catalogue.module.ts               module métier de lecture
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              cas d'usage, 404 si absent
      domain/depot-materiel.ts          contrat du dépôt
      infrastructure/
        depot-materiel.typeorm.ts       implémentation TypeORM du contrat
    sante/
      sante.module.ts                   module de santé
      sante.controller.ts               GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent réutilisable
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e contre un vrai PostgreSQL
    support/base-de-test.ts             démarre la base jetable
  docs/
    00-modele-de-donnees.md             tables, contraintes, index
    01-postgresql-local.md              Docker ou embedded-postgres
    02-migrations.md                    créer, lancer, annuler
    03-seed.md                          données de démonstration
    adr/0001-orm.md                     décision TypeORM, statut proposé
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  vitest.config.ts                      tests unitaires
  vitest.config.e2e.ts                  tests e2e
  tsconfig.json                         configuration TypeScript
  tsconfig.build.json                   configuration du build
  nest-cli.json                         configuration de la CLI Nest
  .oxlintrc.json                        règles de lint
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Chaque fichier important est expliqué dans la section 4. Si un fichier n'est pas
expliqué, il n'a rien à faire dans le chapitre.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du code final de B01 : le squelette NestJS, la route `/sante` et ses
tests. Si tu ne l'as pas, copie le dossier `B01-conception` sous le nom
`B02-base-de-donnees-orm`, puis repars de sa version validée.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Figer les dépendances et la configuration | `package.json`, `package-lock.json`, `tsconfig*.json`, `vitest.config*.ts` | `npm ci` | `chore(b2): initialize chapter project` |
| 2 | Configurer la connexion PostgreSQL | `src/config/database.config.ts`, `src/config/data-source.ts` | `npm run typecheck` | `feat(b2): configure database connection` |
| 3 | Décrire les trois tables en entités | `src/base-de-donnees/entites/*.ts`, `base-de-donnees.module.ts` | `npm run typecheck` | `feat(b2): add database entities` |
| 4 | Créer le schéma initial | `migrations/1764850000000-CreerSchemaInitial.ts` | `npm run migration:run` | `feat(b2): create initial schema migration` |
| 5 | Ajouter l'exclusion et les index | `migrations/1764850100000-AjouterContraintesEtIndex.ts` | `npm run migration:run` | `feat(b2): add exclusion and indexes migration` |
| 6 | Brancher le dépôt et les routes de lecture | `src/catalogue/`, `src/app.module.ts` | `curl /materiels` | `feat(b2): add catalogue repository on postgres` |
| 7 | Insérer les données de démonstration | `src/seed/`, `scripts/postgres-embedded.mjs` | `npm run seed` deux fois | `feat(b2): seed demo data` |
| 8 | Tester le dépôt sur une vraie base | `src/**/*.spec.ts`, `test/`, `vitest.config*.ts` | `npm test` | `test(b2): cover repository against postgres` |
| 9 | Écrire la documentation du chapitre | `docs/`, `README.md`, `GUIDE.md`, `openapi.yaml`, `docker-compose.yml`, `.env.example` | `npm run lint && npm test && npm run build` | `docs(b2): add database chapter guide` |
| 10 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b2 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Figer les dépendances et la configuration

**But.** Obtenir un projet qui s'installe de façon reproductible, avec TypeORM,
le pilote PostgreSQL et l'outil de migration.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Le `package.json` ajoute :

- `typeorm@1.1.4` et `@nestjs/typeorm@12.0.3` ;
- `pg@8.23.1` et `@types/pg@8.23.1` ;
- `tsx@4.23.15` pour exécuter la CLI TypeORM en TypeScript ;
- `dotenv@18.0.10` pour charger `.env` ;
- `embedded-postgres@18.7.0-beta.19` comme outil local optionnel.

Les scripts `migration:*`, `seed`, `db:start` et `db:stop` sont ajoutés.

**Vérification.**

```bash
npm ci
```

Le verrou doit être cohérent avec `package.json`. Si `npm ci` échoue avec
`package.json and package-lock.json are in sync`, lance `npm install`, puis
commit les deux fichiers.

**Commit.**

```bash
git add B02-base-de-donnees-orm/package.json B02-base-de-donnees-orm/package-lock.json B02-base-de-donnees-orm/tsconfig.json B02-base-de-donnees-orm/tsconfig.build.json B02-base-de-donnees-orm/nest-cli.json B02-base-de-donnees-orm/vitest.config.ts B02-base-de-donnees-orm/vitest.config.e2e.ts B02-base-de-donnees-orm/.oxlintrc.json B02-base-de-donnees-orm/.prettierrc B02-base-de-donnees-orm/.gitignore B02-base-de-donnees-orm/.editorconfig B02-base-de-donnees-orm/.gitattributes B02-base-de-donnees-orm/.node-version B02-base-de-donnees-orm/LICENSE B02-base-de-donnees-orm/ci-locale.yml
git commit -m "chore(b2): initialize chapter project"
```

#### Étape 2 — Configurer la connexion PostgreSQL

**But.** Lire `DATABASE_URL`, refuser une valeur absente ou invalide, et fournir
les mêmes options à Nest, à la CLI et au seed.

**Ce qui change.** Création de `src/config/database.config.ts` et
`src/config/data-source.ts`.

**Vérification.**

```bash
npm run typecheck
```

Puis, sans base démarrée :

```bash
DATABASE_URL= npm run migration:show
```

La commande doit échouer avec un message clair qui contient
`DATABASE_URL est obligatoire`. C'est le comportement voulu : une configuration
absente arrête le programme.

**Commit.**

```bash
git add B02-base-de-donnees-orm/src/config
git commit -m "feat(b2): configure database connection"
```

#### Étape 3 — Décrire les trois tables en entités

**But.** Faire correspondre chaque classe TypeScript à une table PostgreSQL.

**Ce qui change.** Création des trois entités et du module qui branche TypeORM
dans Nest.

**Vérification.**

```bash
npm run typecheck
```

Vérifie à l'œil que chaque colonne de l'entité existe dans la migration et
inversement. Une entité qui décrit une colonne absente ne casse pas le build,
mais casse la première requête.

**Commit.**

```bash
git add B02-base-de-donnees-orm/src/base-de-donnees
git commit -m "feat(b2): add database entities"
```

#### Étape 4 — Créer le schéma initial

**But.** Créer les tables, les clés, les `CHECK` et les `UNIQUE` avec du SQL
versionné.

**Ce qui change.** Création de
`migrations/1764850000000-CreerSchemaInitial.ts`.

**Vérification.** Avec une base démarrée et un `.env` :

```bash
npm run migration:show
npm run migration:run
npm run migration:show
```

Avant : deux lignes `[ ]`. Après : deux lignes `[X]`.

**Commit.**

```bash
git add B02-base-de-donnees-orm/migrations/1764850000000-CreerSchemaInitial.ts
git commit -m "feat(b2): create initial schema migration"
```

#### Étape 5 — Ajouter l'exclusion et les index

**But.** Empêcher deux emprunts actifs de se chevaucher et ajouter les index des
requêtes prévues.

**Ce qui change.** Création de
`migrations/1764850100000-AjouterContraintesEtIndex.ts`.

**Vérification.**

```bash
npm run migration:run
psql "postgres://prets:<mot-de-passe>@localhost:5432/prets" -c "\d emprunt"
```

La contrainte `pas_de_chevauchement` doit apparaître. Le test e2e la vérifiera
aussi automatiquement.

**Commit.**

```bash
git add B02-base-de-donnees-orm/migrations/1764850100000-AjouterContraintesEtIndex.ts
git commit -m "feat(b2): add exclusion and indexes migration"
```

#### Étape 6 — Brancher le dépôt et les routes de lecture

**But.** Prouver qu'une route HTTP peut lire la vraie base sans que le
contrôleur connaisse TypeORM.

**Ce qui change.** Création du module `catalogue`, du contrat `DepotMateriel`, de
l'implémentation TypeORM, du service et du contrôleur. `AppModule` importe la
base et le catalogue.

**Vérification.**

```bash
npm run migration:run
npm run seed
npm run start:dev
```

Dans un second terminal :

```bash
curl -s http://localhost:3000/materiels
```

Tu dois obtenir un tableau JSON de matériels visibles.

**Commit.**

```bash
git add B02-base-de-donnees-orm/src/catalogue B02-base-de-donnees-orm/src/app.module.ts B02-base-de-donnees-orm/src/main.ts B02-base-de-donnees-orm/src/sante
git commit -m "feat(b2): add catalogue repository on postgres"
```

#### Étape 7 — Insérer les données de démonstration

**But.** Avoir des données stables pour les essais et les tests, sans doublon.

**Ce qui change.** Création de `src/seed/` et du script
`scripts/postgres-embedded.mjs`.

**Vérification.**

```bash
npm run seed
npm run seed
```

Les deux exécutions doivent afficher le même compte :

```text
Seed terminé : 3 utilisateur(s), 4 matériel(s), 1 emprunt(s).
```

**Commit.**

```bash
git add B02-base-de-donnees-orm/src/seed B02-base-de-donnees-orm/scripts/postgres-embedded.mjs
git commit -m "feat(b2): seed demo data"
```

#### Étape 8 — Tester le dépôt sur une vraie base

**But.** Prouver les migrations, les contraintes et les routes contre un vrai
PostgreSQL, pas contre un faux serveur.

**Ce qui change.** Création des tests unitaires, du support de base de test et du
test e2e. Le test e2e démarre `embedded-postgres` sur le port 55432, crée
`prets_test`, applique les migrations et lance le seed.

**Vérification.**

```bash
npm test
```

```text
Test Files  2 passed (2)
     Tests  8 passed (8)      (tests unitaires)

Test Files  1 passed (1)
     Tests  8 passed (8)      (tests e2e)
```

**Commit.**

```bash
git add B02-base-de-donnees-orm/src/catalogue/catalogue.service.spec.ts B02-base-de-donnees-orm/src/config/database.config.spec.ts B02-base-de-donnees-orm/test B02-base-de-donnees-orm/vitest.config.e2e.ts
git commit -m "test(b2): cover repository against postgres"
```

#### Étape 9 — Écrire la documentation du chapitre

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu le
projet : démarrage, migrations, seed, erreurs fréquentes, exercice.

**Ce qui change.** Création de `docs/`, `README.md`, `GUIDE.md`,
`docker-compose.yml`, `.env.example` et mise à jour de `openapi.yaml`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B02-base-de-donnees-orm/docs B02-base-de-donnees-orm/README.md B02-base-de-donnees-orm/GUIDE.md B02-base-de-donnees-orm/openapi.yaml B02-base-de-donnees-orm/docker-compose.yml B02-base-de-donnees-orm/.env.example
git commit -m "docs(b2): add database chapter guide"
```

#### Étape 10 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B02 comme disponible ;
`docs/VERSIONS.md` note la vérification de B02.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b2 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une lecture

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant CT as CatalogueController
    participant S as CatalogueService
    participant D as DepotMaterielTypeOrm
    participant DB as PostgreSQL

    C->>CT: GET /materiels
    CT->>S: listerMateriels()
    S->>D: listerVisibles()
    D->>DB: SELECT ... WHERE masque_le IS NULL
    DB-->>D: lignes
    D-->>S: MaterielVue[]
    S-->>CT: MaterielVue[]
    CT-->>C: 200 JSON
```

Le contrôleur ne connaît pas TypeORM. Le service ne connaît pas SQL. Seul
l'adaptateur d'infrastructure parle à la base.

### `src/config/database.config.ts`

**Rôle.** Lire `DATABASE_URL`, la valider et construire les options communes.

**Les lignes importantes.**

1. `import 'dotenv/config'` : charge `.env` s'il existe. Les variables déjà
   présentes dans l'environnement ne sont pas écrasées.
2. `lireUrlBase()` : refuse une variable absente, une chaîne qui n'est pas une
   URL et un protocole autre que `postgres:` ou `postgresql:`.
3. `synchronize: false` : TypeORM ne modifie jamais le schéma tout seul.
4. `migrationsRun: false` : les migrations sont lancées explicitement.
5. `migrations: ['migrations/*.ts']` : la CLI et les tests trouvent les fichiers.

**À retenir.** Une configuration absente doit arrêter le programme avec un
message clair, pas produire une erreur obscure plus tard.

**Piège.** Ne mets jamais un mot de passe en dur dans ce fichier. Il vient de
`DATABASE_URL`, donc de l'environnement.

### `src/config/data-source.ts`

**Rôle.** Exporter un `DataSource` pour la CLI TypeORM et le seed.

**Les lignes importantes.**

1. `import 'reflect-metadata'` : les décorateurs TypeORM en ont besoin.
2. `new DataSource(construireOptionsBase())` : une seule source de configuration.
3. L'application Nest n'importe pas ce fichier : elle utilise
   `TypeOrmModule.forRootAsync`.

**À retenir.** La CLI et l'application doivent lire la même configuration, sinon
on migre une base et on interroge une autre.

**Piège.** Si `DATABASE_URL` est absente au moment où ce module est importé, la
CLI échoue immédiatement. C'est voulu.

### `src/base-de-donnees/entites/utilisateur.entity.ts`

**Rôle.** Décrire la table `utilisateur`.

**Les lignes importantes.**

1. `@Entity({ name: 'utilisateur' })` : le nom SQL est explicite.
2. `@PrimaryGeneratedColumn('identity', ...)` : PostgreSQL génère l'identifiant.
3. `@Column({ type: 'text', unique: true })` sur `email` : l'unicité est aussi
   dans la migration ; l'entité documente l'intention.
4. `@CreateDateColumn` : `cree_le` est rempli à l'insertion.

**À retenir.** Une entité est une description, pas la source de vérité du
schéma. La migration reste la source de vérité.

**Piège.** Si tu ajoutes une colonne à l'entité sans migration, TypeORM ne la
crée pas (`synchronize: false`) et la requête échoue.

### `src/base-de-donnees/entites/materiel.entity.ts`

**Rôle.** Décrire la table `materiel`.

**Les lignes importantes.**

1. `proprietaire_id` est une colonne `bigint` simple, pas encore une relation.
2. `masque_le` est nullable : `NULL` signifie « visible ».
3. `@CreateDateColumn` donne un ordre stable au catalogue.

**À retenir.** En B02, les clés étrangères sont des colonnes. Les relations
TypeORM arrivent en B09.

**Piège.** `Number(ligne.id)` est nécessaire : le pilote `pg` renvoie souvent un
`bigint` en texte.

### `src/base-de-donnees/entites/emprunt.entity.ts`

**Rôle.** Décrire la table `emprunt`.

**Les lignes importantes.**

1. `debut_le` et `retour_prevu_le` sont de type PostgreSQL `date`, donc des
   chaînes `AAAA-MM-JJ` côté TypeScript.
2. `retourne_le` est nullable : il n'est rempli qu'au retour.
3. `statut` a une valeur par défaut `en_attente`.

**À retenir.** Une date de calendrier n'est pas un horodatage. `date` évite les
fuseaux horaires inutiles.

**Piège.** Utiliser `timestamp` pour une date de prêt ajoute une heure et un
fuseau qui n'ont aucun sens métier.

### `src/base-de-donnees/base-de-donnees.module.ts`

**Rôle.** Brancher TypeORM dans Nest.

**Les lignes importantes.**

1. `TypeOrmModule.forRootAsync({ useFactory: () => ... })` : la configuration
   est lue au démarrage de Nest, pas à l'import du fichier.
2. Les tests peuvent donc préparer `DATABASE_URL` avant de compiler le module.

**À retenir.** `forRootAsync` évite un piège d'ordre d'initialisation en ESM.

**Piège.** `forRoot(construireOptionsBase())` lirait la variable trop tôt dans
certains tests.

### `migrations/1764850000000-CreerSchemaInitial.ts`

**Rôle.** Créer l'extension, les tables, les clés et les contraintes de base.

**Les lignes importantes.**

1. `CREATE EXTENSION IF NOT EXISTS btree_gist` : nécessaire à la migration 2.
2. `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` : identifiant généré par
   PostgreSQL.
3. `REFERENCES utilisateur (id)` : clé étrangère réelle.
4. `CHECK (retour_prevu_le > debut_le)` : la base refuse des dates impossibles.
5. `down` supprime les tables dans l'ordre inverse des dépendances.

**À retenir.** Une migration doit avoir un `down` qui remet la base dans l'état
précédent.

**Piège.** Supprimer `utilisateur` avant `emprunt` échoue à cause des clés
étrangères.

### `migrations/1764850100000-AjouterContraintesEtIndex.ts`

**Rôle.** Ajouter la règle anti-chevauchement et les index.

**Les lignes importantes.**

1. `EXCLUDE USING gist (materiel_id WITH =, daterange(...) WITH &&)` : deux
   conditions dans une seule contrainte.
2. `WHERE (statut IN (...))` : seuls les emprunts actifs sont concernés.
3. Les index couvrent les requêtes annoncées dans le modèle de données.

**À retenir.** Une contrainte d'exclusion peut exprimer une règle métier que
`UNIQUE` ne sait pas exprimer.

**Piège.** Oublier `btree_gist` donne l'erreur
`data type bigint has no default operator class for access method "gist"`.

### `src/catalogue/domain/depot-materiel.ts`

**Rôle.** Définir ce dont le service a besoin, sans TypeORM.

**Les lignes importantes.**

1. `MaterielVue` : la forme des données renvoyées au service.
2. `DepotMateriel` : deux méthodes, `listerVisibles` et
   `trouverVisibleParId`.
3. `DEPOT_MATERIEL` : le jeton d'injection utilisé par Nest.

**À retenir.** Le domaine dépend d'une interface ; l'infrastructure choisit
l'implémentation.

**Piège.** Mettre `Repository<Materiel>` dans le service lie le cas d'usage à
TypeORM et rend le test unitaire plus lourd.

### `src/catalogue/infrastructure/depot-materiel.typeorm.ts`

**Rôle.** Implémenter le contrat avec TypeORM.

**Les lignes importantes.**

1. `@InjectRepository(Materiel)` : Nest fournit le dépôt de l'entité.
2. `where: { masqueLe: IsNull() }` : le catalogue public exclut les fiches
   masquées.
3. `versVue()` : convertit les `bigint` en nombres à la frontière.

**À retenir.** L'adaptateur traduit les détails de la base en objets simples.

**Piège.** Oublier `IsNull()` ferait apparaître les fiches masquées.

### `src/catalogue/catalogue.service.ts`

**Rôle.** Orchestrer la lecture et lever `404` quand la fiche n'existe pas.

**Les lignes importantes.**

1. `@Inject(DEPOT_MATERIEL)` : injection par jeton.
2. `trouverMateriel` lève `NotFoundException` si le dépôt renvoie `null`.
3. Aucune requête SQL dans ce fichier.

**À retenir.** Le service décide du comportement métier ; il ne décide pas du
stockage.

**Piège.** Renvoyer `null` au contrôleur produirait `200` avec un corps vide au
lieu de `404`.

### `src/catalogue/catalogue.controller.ts`

**Rôle.** Exposer `GET /materiels` et `GET /materiels/:id`.

**Les lignes importantes.**

1. `@Controller('materiels')` : préfixe commun.
2. `@Get()` : liste.
3. `@Get(':id')` + `ParseIntPipe` : refuse un identifiant non entier avec `400`.

**À retenir.** Un contrôleur mince valide l'entrée et délègue au service.

**Piège.** Déclarer `@Get(':id')` avant une route plus précise la masquerait.
Ici, il n'y a pas de conflit, mais l'ordre compte dès qu'on ajoute
`/materiels/statistiques`.

### `src/seed/donnees-demonstration.ts`

**Rôle.** Insérer les données de démonstration de façon idempotente.

**Les lignes importantes.**

1. `assurerUtilisateur` cherche par email avant d'insérer.
2. `assurerMateriel` cherche par propriétaire et nom.
3. `assurerEmprunt` cherche par matériel, emprunteur et date de début.
4. Aucun `DELETE` : le seed ne détruit pas une base existante.

**À retenir.** Un seed idempotent peut être lancé plusieurs fois sans doublon.

**Piège.** Un seed qui vide les tables est dangereux dès qu'on l'exécute sur une
base qui contient autre chose que des données de démonstration.

### `src/seed/seed.ts`

**Rôle.** Fournir la commande `npm run seed`.

**Les lignes importantes.**

1. `AppDataSource.initialize()` ouvre la connexion.
2. `try/finally` ferme la connexion même si l'insertion échoue.
3. Le compte affiché permet de vérifier ce qui a été fait.

**À retenir.** Un script de développement doit toujours refermer ses connexions.

**Piège.** Laisser une connexion ouverte peut bloquer un test ou un arrêt.

### `scripts/postgres-embedded.mjs`

**Rôle.** Démarrer PostgreSQL sans Docker.

**Les lignes importantes.**

1. `databaseDir: './.pgdata'` : les données restent hors du code.
2. `autoRehydrateSymlinks: true` : répare les liens symboliques du binaire.
3. `npm run db:stop` lit le PID dans `.pgdata/postmaster.pid` et envoie un
   arrêt propre à PostgreSQL.

**À retenir.** C'est une option de développement, pas une dépendance de
production.

**Piège.** Lancer Docker Compose et `embedded-postgres` en même temps sur le port
5432 donne `address already in use`.

### `test/support/base-de-test.ts`

**Rôle.** Démarrer et arrêter une base PostgreSQL jetable pour les tests e2e.

**Les lignes importantes.**

1. `rm(DOSSIER, ...)` repart d'un dossier propre.
2. Port 55432 : les tests ne touchent pas la base de développement.
3. `dataSource.runMigrations()` applique les migrations avant le test.

**À retenir.** Un test e2e qui utilise un faux PostgreSQL ne prouve pas les
contraintes.

**Piège.** Si le port 55432 est déjà utilisé, deux exécutions de tests se
marchent dessus.

### `test/base-de-donnees.e2e-spec.ts`

**Rôle.** Prouver les migrations, le dépôt, les routes et la contrainte
d'exclusion.

**Les lignes importantes.**

1. Le test monte la vraie application Nest avec `AppModule`.
2. Il appelle les routes avec `supertest`.
3. Il insère un emprunt qui chevauche le seed et attend le rejet de
   `pas_de_chevauchement`.
4. Il relance le seed pour prouver l'idempotence.

**À retenir.** Un bon test e2e vérifie le contrat HTTP **et** l'état de la base.

**Piège.** Un test qui ne vérifie que le code HTTP peut passer alors que la
mauvaise ligne a été lue.

### `package.json`

**Rôle.** Décrire les scripts et les versions exactes.

Les scripts importants :

| Script | Ce qu'il fait |
|---|---|
| `npm run start:dev` | démarre Nest en développement |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run migration:run` | applique les migrations |
| `npm run migration:revert` | annule la dernière migration |
| `npm run seed` | insère les données de démonstration |
| `npm test` | tests unitaires puis e2e |
| `npm run lint` | analyse le code |
| `npm run build` | compile dans `dist/` |

**À retenir.** Les versions sont écrites sans `^` ni `latest`.

**Piège.** Modifier un script sans régénérer le verrou peut casser la CI.

### `vitest.config.e2e.ts`

**Rôle.** Donner plus de temps aux tests e2e.

**Les lignes importantes.**

1. `include: ['test/**/*.e2e-spec.ts']` : seuls les tests e2e.
2. `testTimeout` et `hookTimeout` à `120000` : le démarrage de PostgreSQL et les
   migrations prennent du temps.

**À retenir.** Un test lent n'est pas un test faux ; il faut lui laisser le temps
de démarrer une vraie base.

**Piège.** Garder les 15 secondes par défaut peut faire échouer le premier
démarrage sur une machine lente.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `DATABASE_URL est obligatoire` | `.env` absent ou variable vide | `cp .env.example .env` |
| `password authentication failed for user "prets"` | mot de passe différent de la base | aligner `.env` et Docker/embedded |
| `relation "utilisateur" does not exist` | migrations non lancées | `npm run migration:run` |
| `duplicate key value violates unique constraint "utilisateur_email_cle"` | insertion d'un email déjà présent | vérifier la recherche avant insertion |
| `conflicting key value violates exclusion constraint "pas_de_chevauchement"` | deux emprunts actifs se chevauchent | choisir d'autres dates ou un autre matériel |
| `data type bigint has no default operator class for access method "gist"` | extension `btree_gist` absente | ajouter `CREATE EXTENSION btree_gist` |
| `Error: listen EADDRINUSE: address already in use :::3000` | un autre processus écoute sur 3000 | `PORT=3001 npm run start:dev` |
| `Cannot connect to the Docker daemon` | Docker arrêté ou droits insuffisants | démarrer Docker ou utiliser `npm run db:start` |
| `bind: address already in use` sur `5432` | un autre PostgreSQL écoute déjà | arrêter l'autre service |
| `ERR_MODULE_NOT_FOUND` | un import relatif n'a pas `.js` | écrire `./fichier.js` |
| `No migrations are found` | glob de migrations faux | vérifier `migrations: ['migrations/*.ts']` |
| Le test e2e reste bloqué | port 55432 déjà utilisé | arrêter l'autre exécution |

### Le message exact du chevauchement

Quand la contrainte fait son travail, PostgreSQL renvoie une erreur proche de :

```text
error: conflicting key value violates exclusion constraint "pas_de_chevauchement"
```

C'est une **bonne** erreur : la base a refusé deux réservations incompatibles.
Le test e2e vérifie que cette erreur arrive bien.

### Un `bigint` qui arrive en texte

Si tu vois `"id": "1"` au lieu de `"id": 1`, c'est le comportement du pilote
`pg` pour les `bigint`. La conversion se fait dans
`depot-materiel.typeorm.ts`. Ne convertis pas dans le contrôleur : la frontière
de l'infrastructure est le bon endroit.

## 6. Exercice corrigé

### Énoncé

Ajoute un filtre facultatif au catalogue :

```http
GET /materiels?etat=bon
```

Le filtre accepte `neuf`, `bon` ou `use`. Une valeur inconnue renvoie `400`. Sans
filtre, la route renvoie toujours tous les matériels visibles.

### Contraintes

- [ ] le contrat `DepotMateriel` change et reste dans le domaine ;
- [ ] l'implémentation TypeORM fait le filtrage en SQL, pas en JavaScript ;
- [ ] le service ne connaît pas TypeORM ;
- [ ] le contrôleur valide la valeur ;
- [ ] un test unitaire et un test e2e couvrent le filtre ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

Le filtre se place dans la clause `where` de TypeORM. Pour une valeur
facultative, tu peux construire l'objet `where` progressivement.

### Correction

**1. Le contrat du domaine.**

```ts
// src/catalogue/domain/depot-materiel.ts
export interface DepotMateriel {
  listerVisibles(etat?: string): Promise<MaterielVue[]>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
}
```

**2. L'implémentation TypeORM.**

```ts
// src/catalogue/infrastructure/depot-materiel.typeorm.ts
async listerVisibles(etat?: string): Promise<MaterielVue[]> {
  const lignes = await this.depot.find({
    where: {
      masqueLe: IsNull(),
      ...(etat ? { etat } : {}),
    },
    order: { creeLe: 'DESC', id: 'DESC' },
  });

  return lignes.map(versVue);
}
```

**3. Le service.**

```ts
// src/catalogue/catalogue.service.ts
listerMateriels(etat?: string): Promise<MaterielVue[]> {
  return this.depot.listerVisibles(etat);
}
```

**4. Le contrôleur.**

```ts
// src/catalogue/catalogue.controller.ts
import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';

const ETATS = new Set(['neuf', 'bon', 'use']);

@Get()
lister(@Query('etat') etat?: string): Promise<MaterielVue[]> {
  if (etat !== undefined && !ETATS.has(etat)) {
    throw new BadRequestException('etat doit être neuf, bon ou use');
  }

  return this.catalogue.listerMateriels(etat);
}
```

**5. Le test unitaire.** La doublure doit accepter le paramètre :

```ts
// src/catalogue/catalogue.service.spec.ts
async listerVisibles(etat?: string): Promise<MaterielVue[]> {
  if (!etat) {
    return this.donnees;
  }

  return this.donnees.filter((materiel) => materiel.etat === etat);
}
```

Puis :

```ts
it('transmet le filtre au dépôt', async () => {
  const service = new CatalogueService(new DepotMaterielFake([perceuse]));

  await expect(service.listerMateriels('bon')).resolves.toEqual([perceuse]);
});
```

**6. Le test e2e.**

```ts
it('GET /materiels?etat=bon filtre par état', async () => {
  const reponse = await request(app.getHttpServer()).get(
    '/materiels?etat=bon',
  );

  expect(reponse.status).toBe(200);
  expect(reponse.body).toHaveLength(2);
  expect(
    reponse.body.every((materiel: { etat: string }) => materiel.etat === 'bon'),
  ).toBe(true);
});

it('GET /materiels?etat=inconnu renvoie 400', async () => {
  const reponse = await request(app.getHttpServer()).get(
    '/materiels?etat=inconnu',
  );

  expect(reponse.status).toBe(400);
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : lint, tests unitaires, tests e2e et build passent.

### Ce que l'exercice apprend

Un filtre ajouté au contrôleur doit traverser toutes les couches : contrat du
domaine, implémentation, service, validation HTTP et tests. Si une couche est
oubliée, le filtre ne fonctionne pas ou laisse passer une valeur invalide.

## 7. Pour aller plus loin

- **TypeORM — Migrations, mise en place** —
  <https://typeorm.io/docs/migrations/setup> — la référence pour `synchronize`,
  `migrations` et `migrationsRun`.
- **PostgreSQL 18 — Contraintes** —
  <https://www.postgresql.org/docs/18/ddl-constraints.html> — `CHECK`, `UNIQUE`,
  clés étrangères et contraintes d'exclusion.
- **NestJS — Database** — <https://docs.nestjs.com/techniques/database> — la
  recette officielle d'intégration TypeORM dans NestJS.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] PostgreSQL démarre avec Docker Compose ou `npm run db:start`.
- [ ] `npm run migration:show` affiche les deux migrations.
- [ ] `npm run migration:run` applique les deux migrations.
- [ ] `npm run migration:revert` annule la dernière migration.
- [ ] `npm run seed` est idempotent.
- [ ] `GET /materiels` lit la vraie base.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Aucun nom de ville ni de pays dans les exemples.
- [ ] Toutes les décisions sont « proposées, à valider par le décideur ».
- [ ] Les sources sont citées et libres.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B01 — Concevoir le projet « Prêt de matériel entre voisins »](../B01-conception/GUIDE.md) · **Étape suivante :** [B03 — Comptes utilisateurs, validation et hachage](../B03-utilisateurs/GUIDE.md)
<!-- parcours-nav-footer:end -->
