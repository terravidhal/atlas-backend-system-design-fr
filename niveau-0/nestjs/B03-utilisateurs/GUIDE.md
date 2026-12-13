# B03 — Comptes utilisateurs, validation et hachage

<!-- parcours-nav:start -->
> **Tu es ici : étape 28 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B03.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 4 à 6 h · **Prérequis** : B02 terminé ·
> **Livrable** : une route `POST /utilisateurs` qui crée un compte, refuse un
> email déjà pris et ne stocke jamais le mot de passe en clair.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer pourquoi un mot de passe ne doit jamais être stocké en clair ;
- [ ] créer un compte avec `POST /utilisateurs` ;
- [ ] valider un corps de requête avec un DTO et un `ValidationPipe` ;
- [ ] renvoyer `409` avec un message clair quand l'email existe déjà ;
- [ ] hacher un mot de passe avec Argon2id et justifier ce choix ;
- [ ] écrire des tests unitaires et un test e2e contre un vrai PostgreSQL.

**Pourquoi ce chapitre existe.** B02 sait lire un catalogue, mais personne ne
peut encore créer de compte. Sans compte, il n'y a ni propriétaire de matériel,
ni emprunteur, ni modérateur. B03 ajoute la première écriture métier du projet.
C'est aussi le moment où l'on apprend à ne jamais faire confiance à un corps de
requête et à ne jamais stocker un mot de passe tel quel.

```mermaid
flowchart LR
    B02["B02<br/>PostgreSQL<br/>entités, migrations<br/>dépôt, seed"] --> B03["B03<br/>comptes utilisateurs<br/>validation, Argon2id"]
    B03 --> B04["B04<br/>réponses et<br/>sérialisation"]
    B03 --> B05["B05<br/>authentification<br/>session et garde"]
```

**Ce que l'on ne fait pas encore.** On ne connecte personne. Il n'y a ni route
`POST /sessions`, ni cookie, ni garde. Le mot de passe est haché, mais il n'est
pas encore vérifié à la connexion : cela arrive en B05. On ne crée pas non plus
de relations TypeORM (`ManyToOne`, `OneToMany`) : elles arrivent en B09.

**Comment lire ce chapitre.** Le dossier est déjà complet : tu peux le lancer
immédiatement. Lis d'abord les objectifs et l'arborescence, puis rejoue les
étapes. Les fichiers de sécurité (`hacheur-argon2.ts`, `utilisateurs.service.ts`)
méritent une lecture ligne par ligne.

## 2. Arborescence

```text
B03-utilisateurs/
  src/
    main.ts                             démarre Nest et branche la validation
    app.module.ts                       module racine : base, santé, catalogue, utilisateurs
    config/
      database.config.ts                lit et valide DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts              table materiel
        emprunt.entity.ts               table emprunt
    utilisateurs/
      utilisateurs.module.ts            branche le domaine utilisateur
      utilisateurs.controller.ts        POST /utilisateurs
      utilisateurs.service.ts           cas d'usage, doublon, hachage
      utilisateurs.service.spec.ts      tests unitaires du service
      dto/
        creer-utilisateur.dto.ts        corps attendu et règles de validation
        creer-utilisateur.dto.spec.ts   tests du DTO
      domain/
        depot-utilisateur.ts            contrat du dépôt
        hacheur-mot-de-passe.ts         contrat du hachage
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur TypeORM
        hacheur-argon2.ts               implémentation Argon2id
        hacheur-argon2.spec.ts          tests du hachage
    catalogue/                          lecture du catalogue (B02)
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent avec vrai hash
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e de B02, toujours verts
    utilisateurs.e2e-spec.ts            e2e de B03 sur un vrai PostgreSQL
    support/base-de-test.ts             démarre la base jetable
  docs/
    00-modele-de-donnees.md             modèle et index
    01-postgresql-local.md              Docker ou embedded-postgres
    02-migrations.md                    créer, lancer, annuler
    03-seed.md                          données de démonstration
    04-mots-de-passe.md                 Argon2id, bcrypt et OWASP
    adr/0001-orm.md                     décision TypeORM acceptée
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  vitest.config.ts                      tests unitaires
  vitest.config.e2e.ts                  tests e2e, exécutés un par un
  tsconfig.json                         configuration TypeScript
  tsconfig.build.json                   configuration du build
  nest-cli.json                         configuration de la CLI Nest
  .oxlintrc.json                        règles de lint
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Chaque fichier important est expliqué dans la section 4.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B02**. Si tu ne l'as pas, copie le dossier
`B02-base-de-donnees-orm` sous le nom `B03-utilisateurs`, sans `node_modules`,
`dist`, `coverage`, `.pgdata` ni `.env`.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B02 et ajouter les dépendances | `package.json`, `package-lock.json`, configurations | `npm ci` | `chore(b3): initialize chapter from b2` |
| 2 | Rendre l'email unique sans tenir compte de la casse | `migrations/1764850200000-AjouterEmailNormaliseUtilisateur.ts` | `npm run migration:run` | `feat(b3): add normalized email uniqueness migration` |
| 3 | Hacher avec Argon2id | `src/utilisateurs/domain/hacheur-mot-de-passe.ts`, `infrastructure/hacheur-argon2.ts` | `npm run typecheck` | `feat(b3): hash passwords with argon2id` |
| 4 | Isoler la base derrière un dépôt | `src/utilisateurs/domain/depot-utilisateur.ts`, `infrastructure/depot-utilisateur.typeorm.ts` | `npm run typecheck` | `feat(b3): add user repository` |
| 5 | Valider le corps de requête | `src/utilisateurs/dto/creer-utilisateur.dto.ts`, `src/config/validation.ts` | `npm test` | `feat(b3): validate user registration input` |
| 6 | Créer le compte et refuser un doublon | `src/utilisateurs/utilisateurs.service.ts` | `npm test` | `feat(b3): create users with unique email` |
| 7 | Exposer `POST /utilisateurs` | `src/utilisateurs/utilisateurs.controller.ts`, `utilisateurs.module.ts`, `src/app.module.ts`, `src/main.ts` | `curl -X POST /utilisateurs` | `feat(b3): add user registration route` |
| 8 | Hacher aussi les comptes du seed | `src/seed/donnees-demonstration.ts` | `npm run seed` deux fois | `feat(b3): hash demo seed passwords` |
| 9 | Tester le service, le DTO, le hash et la route | `src/**/*.spec.ts`, `test/utilisateurs.e2e-spec.ts`, `vitest.config.e2e.ts` | `npm test` | `test(b3): cover user registration` |
| 10 | Écrire la documentation du chapitre | `docs/`, `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(b3): add user chapter guide` |
| 11 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b3 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B02 et ajouter les dépendances

**But.** Obtenir un projet qui s'installe de façon reproductible, avec la
validation et le hachage.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Le `package.json` ajoute :

- `argon2@0.45.2` pour Argon2id ;
- `class-validator@0.15.1` et `class-transformer@0.5.1` pour les DTO.

Toutes les autres versions restent celles de B02. Le verrou `package-lock.json`
est régénéré et commité.

**Vérification.**

```bash
npm ci
node -e "import('argon2').then(async (m) => console.log(await m.hash('test-de-hachage-123')))"
```

La commande doit afficher une chaîne qui commence par `$argon2id$`. Si elle
échoue avec `Cannot find module ... argon2.node`, le binaire natif n'a pas été
installé ; lance `npm rebuild argon2`, puis recommence.

**Commit.**

```bash
git add B03-utilisateurs/package.json B03-utilisateurs/package-lock.json B03-utilisateurs/tsconfig.json B03-utilisateurs/tsconfig.build.json B03-utilisateurs/nest-cli.json B03-utilisateurs/vitest.config.ts B03-utilisateurs/.oxlintrc.json B03-utilisateurs/.prettierrc B03-utilisateurs/.gitignore B03-utilisateurs/.editorconfig B03-utilisateurs/.gitattributes B03-utilisateurs/.node-version B03-utilisateurs/LICENSE B03-utilisateurs/ci-locale.yml B03-utilisateurs/src/config/database.config.ts B03-utilisateurs/src/config/data-source.ts B03-utilisateurs/src/base-de-donnees B03-utilisateurs/src/catalogue B03-utilisateurs/src/sante B03-utilisateurs/scripts B03-utilisateurs/docker-compose.yml B03-utilisateurs/.env.example
git commit -m "chore(b3): initialize chapter from b2"
```

#### Étape 2 — Rendre l'email unique sans tenir compte de la casse

**But.** Empêcher deux comptes qui ne diffèrent que par la casse.

**Ce qui change.** Création de
`migrations/1764850200000-AjouterEmailNormaliseUtilisateur.ts`. La migration
ajoute un index unique sur `lower(email)`.

**Vérification.** Avec une base démarrée et un `.env` :

```bash
npm run migration:show
npm run migration:run
npm run migration:show
```

La troisième migration passe de `[ ]` à `[X]`.

**Commit.**

```bash
git add B03-utilisateurs/migrations/1764850200000-AjouterEmailNormaliseUtilisateur.ts
git commit -m "feat(b3): add normalized email uniqueness migration"
```

#### Étape 3 — Hacher avec Argon2id

**But.** Transformer le mot de passe en empreinte avant qu'il n'atteigne la
base, avec un sel aléatoire par appel.

**Ce qui change.** Création du contrat `HacheurMotDePasse` et de
l'implémentation `HacheurArgon2`.

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/domain/hacheur-mot-de-passe.ts B03-utilisateurs/src/utilisateurs/infrastructure/hacheur-argon2.ts
git commit -m "feat(b3): hash passwords with argon2id"
```

#### Étape 4 — Isoler la base derrière un dépôt

**But.** Donner au service deux opérations seulement : chercher par email et
créer un utilisateur.

**Ce qui change.** Création du contrat `DepotUtilisateur` et de l'adaptateur
TypeORM.

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/domain/depot-utilisateur.ts B03-utilisateurs/src/utilisateurs/infrastructure/depot-utilisateur.typeorm.ts
git commit -m "feat(b3): add user repository"
```

#### Étape 5 — Valider le corps de requête

**But.** Refuser une entrée invalide avec `400` avant d'appeler le service.

**Ce qui change.** Création du DTO `CreerUtilisateurDto` et du pipe commun
`src/config/validation.ts`.

**Vérification.**

```bash
npm test
```

Les tests du DTO vérifient l'email, la longueur du mot de passe et le nom vide.

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/dto/creer-utilisateur.dto.ts B03-utilisateurs/src/config/validation.ts B03-utilisateurs/src/utilisateurs/dto/creer-utilisateur.dto.spec.ts
git commit -m "feat(b3): validate user registration input"
```

#### Étape 6 — Créer le compte et refuser un doublon

**But.** Normaliser l'email, vérifier le doublon, hacher, enregistrer, et
traduire une violation SQL en `409`.

**Ce qui change.** Création de `UtilisateursService` et de son test unitaire.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/utilisateurs.service.ts B03-utilisateurs/src/utilisateurs/utilisateurs.service.spec.ts
git commit -m "feat(b3): create users with unique email"
```

#### Étape 7 — Exposer `POST /utilisateurs`

**But.** Brancher le contrôleur, le module, le pipe global et la route.

**Ce qui change.** Création du contrôleur et du module utilisateurs ;
`AppModule` importe `UtilisateursModule` ; `main.ts` branche
`creerPipeValidation()`.

**Vérification.**

```bash
npm run migration:run
npm run start:dev
```

Dans un second terminal :

```bash
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{"email":"voisin@exemple.test","nom":"Camille","mot_de_passe":"un-mot-de-passe-de-12-caracteres"}'
```

Attendu : `201` et un JSON sans `mot_de_passe` ni `mot_de_passe_hash`.

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/utilisateurs.controller.ts B03-utilisateurs/src/utilisateurs/utilisateurs.module.ts B03-utilisateurs/src/base-de-donnees/entites/utilisateur.entity.ts B03-utilisateurs/src/app.module.ts B03-utilisateurs/src/main.ts
git commit -m "feat(b3): add user registration route"
```

#### Étape 8 — Hacher aussi les comptes du seed

**But.** Supprimer le faux hash de B02 et insérer un vrai hash Argon2id.

**Ce qui change.** `donnees-demonstration.ts` hache un mot de passe de
démonstration avant d'insérer les comptes manquants.

**Vérification.**

```bash
npm run seed
npm run seed
```

Les deux exécutions affichent le même nombre de lignes. Aucun doublon.

**Commit.**

```bash
git add B03-utilisateurs/src/seed/donnees-demonstration.ts
git commit -m "feat(b3): hash demo seed passwords"
```

#### Étape 9 — Tester le service, le DTO, le hash et la route

**But.** Prouver le comportement sans base pour les unitaires, et avec un vrai
PostgreSQL pour la route.

**Ce qui change.** Création des tests unitaires, du test e2e et réglage de
`vitest.config.e2e.ts` pour exécuter les fichiers e2e l'un après l'autre.

**Vérification.**

```bash
npm test
```

```text
Test Files  5 passed (5)
     Tests  20 passed (20)      (tests unitaires)

Test Files  2 passed (2)
     Tests  16 passed (16)      (tests e2e)
```

**Commit.**

```bash
git add B03-utilisateurs/src/utilisateurs/infrastructure/hacheur-argon2.spec.ts B03-utilisateurs/test/utilisateurs.e2e-spec.ts B03-utilisateurs/vitest.config.e2e.ts
git commit -m "test(b3): cover user registration"
```

#### Étape 10 — Écrire la documentation du chapitre

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu le
projet.

**Ce qui change.** Création de `docs/04-mots-de-passe.md`, mise à jour de
`docs/00`, `docs/02`, `docs/03`, du `README.md` et du `GUIDE.md`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B03-utilisateurs/docs B03-utilisateurs/README.md B03-utilisateurs/GUIDE.md B03-utilisateurs/openapi.yaml B03-utilisateurs/.env.example
git commit -m "docs(b3): add user chapter guide"
```

#### Étape 11 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B03 comme disponible ;
`docs/VERSIONS.md` note les nouvelles dépendances et la vérification de B03.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b3 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une création de compte

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant V as ValidationPipe
    participant CT as UtilisateursController
    participant S as UtilisateursService
    participant H as HacheurArgon2
    participant D as DepotUtilisateurTypeOrm
    participant DB as PostgreSQL

    C->>V: POST /utilisateurs { email, nom, mot_de_passe }
    V->>V: transforme et valide le DTO
    V->>CT: dto.valide
    CT->>S: creer(dto)
    S->>S: normalise l'email
    S->>D: trouverParEmail(email)
    D->>DB: SELECT ... WHERE email = $1
    DB-->>D: aucune ligne
    D-->>S: null
    S->>H: hacher(mot_de_passe)
    H-->>S: $argon2id$...
    S->>D: creer({ email, nom, hash })
    D->>DB: INSERT INTO utilisateur ...
    DB-->>D: ligne créée
    D-->>S: UtilisateurVue
    S-->>CT: UtilisateurVue
    CT-->>C: 201 JSON sans hash
```

Le contrôleur ne connaît ni TypeORM ni Argon2. Le service ne connaît ni SQL ni
l'algorithme de hachage. Chaque couche a une seule responsabilité.

### 4.2 Le chemin d'un mot de passe

```mermaid
flowchart TD
    A["mot_de_passe reçu dans le DTO"] --> B["ValidationPipe<br/>longueur 12 à 200"]
    B --> C["UtilisateursService.creer"]
    C --> D["HacheurArgon2.hacher"]
    D --> E["Argon2id + sel aléatoire"]
    E --> F["Hash transmis au dépôt"]
    F --> G["Colonne mot_de_passe_hash"]
    C -.-> H["Le mot de passe en clair<br/>n'est jamais transmis au dépôt"]
```

Le mot de passe en clair existe seulement le temps du calcul du hash. Il n'est
jamais journalisé, jamais renvoyé, jamais stocké.

### `src/config/validation.ts`

**Rôle.** Définir une seule fois la validation globale utilisée par
l'application et par les tests.

**Les lignes importantes.**

1. `whitelist: true` : une propriété non déclarée dans le DTO est supprimée.
2. `forbidNonWhitelisted: true` : cette suppression devient une erreur `400`.
3. `transform: true` : les transformations du DTO (`trim`, `toLowerCase`) sont
   appliquées avant la validation.

**À retenir.** Une option de validation doit être la même en production et en
test, sinon le test ne prouve pas le comportement réel.

**Piège.** Oublier `useGlobalPipes` dans `main.ts` laisse passer des corps
invalides : le DTO existe, mais personne ne l'exécute.

### `src/utilisateurs/dto/creer-utilisateur.dto.ts`

**Rôle.** Décrire le corps attendu par `POST /utilisateurs`.

**Les lignes importantes.**

1. `@Transform` sur `email` : retire les espaces et met en minuscules.
2. `@IsEmail` et `@MaxLength(254)` : refusent un email impossible.
3. `@Transform` sur `nom` : retire les espaces autour.
4. `@Length(1, 120)` : refuse un nom vide ou trop long.
5. `@MinLength(12)` et `@MaxLength(200)` sur `mot_de_passe`.
6. Le mot de passe n'a pas de `@Transform` : ses espaces comptent.

**À retenir.** Un DTO valide la forme ; il ne décide pas des règles métier
(comme l'unicité de l'email).

**Piège.** Normaliser le mot de passe (`trim`) change le secret choisi par
l'utilisateur. On ne le fait pas.

### `src/utilisateurs/domain/depot-utilisateur.ts`

**Rôle.** Décrire ce dont le service a besoin, sans TypeORM.

**Les lignes importantes.**

1. `UtilisateurVue` ne contient pas le hash : il est impossible de le renvoyer
   par erreur depuis cette forme.
2. `NouvelUtilisateur` contient `motDePasseHash`, jamais un mot de passe clair.
3. `DEPOT_UTILISATEUR` est le jeton d'injection utilisé par Nest.

**À retenir.** La forme publique d'un objet est une décision de sécurité.

**Piège.** Ajouter `motDePasseHash` à `UtilisateurVue` rendrait une fuite très
facile.

### `src/utilisateurs/domain/hacheur-mot-de-passe.ts`

**Rôle.** Décrire l'opération de hachage sans choisir l'algorithme.

**Les lignes importantes.**

1. `hacher(motDePasse: string): Promise<string>` : une seule méthode.
2. `HACHEUR_MOT_DE_PASSE` permet de remplacer l'implémentation dans un test.

**À retenir.** Le domaine dépend d'un besoin, pas d'une bibliothèque.

**Piège.** Injecter directement `argon2` dans le service rendrait les tests
unitaires lents et lierait le cas d'usage à un paquet.

### `src/utilisateurs/infrastructure/hacheur-argon2.ts`

**Rôle.** Implémenter le hachage avec Argon2id.

**Les lignes importantes.**

1. `type: argon2.argon2id` : la variante recommandée par l'OWASP.
2. `memoryCost: 19456` : 19 Mio de mémoire par calcul.
3. `timeCost: 2` et `parallelism: 1` : deux passages, un fil.
4. `argon2.hash` génère un sel aléatoire à chaque appel.
5. `hacherMotDePasse` est réutilisable par le seed, hors du conteneur Nest.

**À retenir.** Les paramètres de sécurité sont explicites et versionnés dans le
code.

**Piège.** Utiliser `md5`, `sha1` ou un hash sans sel ne protège pas un mot de
passe.

### `src/utilisateurs/infrastructure/depot-utilisateur.typeorm.ts`

**Rôle.** Traduire le contrat du domaine en requêtes TypeORM.

**Les lignes importantes.**

1. `@InjectRepository(Utilisateur)` : Nest fournit le dépôt de l'entité.
2. `trouverParEmail` sert à la vérification rapide du doublon.
3. `creer` enregistre seulement l'email, le nom et le hash.
4. `versVue` convertit le `bigint` PostgreSQL en nombre.

**À retenir.** L'adaptateur est le seul endroit qui connaît les colonnes.

**Piège.** Renvoyer l'entité complète au contrôleur exposerait
`motDePasseHash`.

### `src/utilisateurs/utilisateurs.service.ts`

**Rôle.** Orchestrer la création d'un compte et gérer le doublon.

**Les lignes importantes.**

1. `normaliserEmail` retire les espaces et met en minuscules.
2. Une première recherche renvoie `409` sans attendre une erreur SQL.
3. Le mot de passe est haché seulement si l'email est libre.
4. `try/catch` traduit aussi le code PostgreSQL `23505` en `409` : c'est la
   protection contre deux requêtes simultanées.
5. Les autres erreurs remontent telles quelles : on ne masque pas une panne de
   base en conflit.

**À retenir.** Une contrainte de base et un contrôle applicatif ne sont pas
redondants : ils couvrent des moments différents.

**Piège.** Se contenter de la recherche avant insertion laisse une fenêtre de
course entre deux créations simultanées.

### `src/utilisateurs/utilisateurs.controller.ts`

**Rôle.** Exposer `POST /utilisateurs` et mettre la réponse en forme.

**Les lignes importantes.**

1. `@Controller('utilisateurs')` : préfixe de la route.
2. `@Post()` : création, donc `201` par défaut.
3. `versReponse` renomme `creeLe` en `cree_le` pour respecter le contrat
   OpenAPI et convertit la date en ISO 8601.
4. La réponse ne contient ni `mot_de_passe` ni `mot_de_passe_hash`.

**À retenir.** Le contrôleur est une frontière : il adapte le monde HTTP au
domaine, puis le domaine au contrat.

**Piège.** Renvoyer directement `UtilisateurVue` donnerait `creeLe` au lieu de
`cree_le`. B04 généralisera cette mise en forme.

### `src/utilisateurs/utilisateurs.module.ts`

**Rôle.** Brancher le contrôleur, le service et les implémentations.

**Les lignes importantes.**

1. `TypeOrmModule.forFeature([Utilisateur])` donne accès au dépôt de l'entité.
2. `{ provide: DEPOT_UTILISATEUR, useClass: DepotUtilisateurTypeOrm }` choisit
   l'implémentation du contrat.
3. `{ provide: HACHEUR_MOT_DE_PASSE, useClass: HacheurArgon2 }` fait de même
   pour le hachage.

**À retenir.** Le module est le seul endroit qui connaît les classes concrètes.

**Piège.** Oublier `TypeOrmModule.forFeature` donne l'erreur
`Nest can't resolve dependencies of the DepotUtilisateurTypeOrm`.

### `migrations/1764850200000-AjouterEmailNormaliseUtilisateur.ts`

**Rôle.** Ajouter l'index unique sur `lower(email)`.

**Les lignes importantes.**

1. `CREATE UNIQUE INDEX ... ON utilisateur (lower(email))` : la base compare
   les emails en minuscules.
2. `down` supprime l'index, sans toucher aux données.
3. L'index complète `UNIQUE (email)` de B02, il ne le remplace pas.

**À retenir.** Un index fonctionnel peut exprimer une règle que `UNIQUE` simple
ne sait pas exprimer.

**Piège.** Créer l'index sur une base qui contient déjà deux emails identiques
à la casse près échoue : il faut d'abord nettoyer les doublons.

### `src/seed/donnees-demonstration.ts`

**Rôle.** Insérer les données de démonstration sans doublon.

**Les lignes importantes.**

1. Le mot de passe de démonstration est haché avec `hacherMotDePasse`.
2. Le hash est calculé avant les insertions, une fois par exécution.
3. `assurerUtilisateur` cherche par email puis insère seulement s'il manque.
4. Aucun `DELETE` : le seed ne détruit pas une base existante.

**À retenir.** Un seed de développement ne doit jamais contenir de vrai secret
de production.

**Piège.** Un seed qui vide les tables est dangereux sur une base qui contient
autre chose que des données de démonstration.

### `test/utilisateurs.e2e-spec.ts`

**Rôle.** Prouver la route, la validation, l'unicité et le hachage sur un vrai
PostgreSQL.

**Les lignes importantes.**

1. Le test monte la vraie application avec `AppModule` et le même pipe de
   validation que `main.ts`.
2. Il crée un compte et vérifie que la réponse ne contient aucun secret.
3. Il lit la ligne en base et vérifie que le hash commence par `$argon2id$`.
4. Il utilise `argon2.verify` pour prouver que le hash correspond au mot de
   passe.
5. Il vérifie `409` sur un doublon, même écrit avec des majuscules.
6. Il vérifie que la base refuse elle aussi un doublon direct, sans passer par
   l'API.
7. Il vérifie `400` sur email invalide, mot de passe court, nom vide et
   propriété inconnue.

**À retenir.** Un test e2e vérifie le contrat HTTP **et** l'état réel de la
base.

**Piège.** Tester seulement le code HTTP laisserait passer un mot de passe
stocké en clair.

### `vitest.config.e2e.ts`

**Rôle.** Donner plus de temps aux tests e2e et les exécuter l'un après l'autre.

**Les lignes importantes.**

1. `include: ['test/**/*.e2e-spec.ts']` : seuls les tests e2e.
2. `fileParallelism: false` : un seul fichier e2e à la fois. Les deux fichiers
   démarrent une base sur le même port `55432`.
3. `testTimeout` et `hookTimeout` à `120000`.

**À retenir.** Deux bases de test ne peuvent pas écouter sur le même port en
même temps.

**Piège.** Garder les 15 secondes par défaut peut faire échouer le premier
démarrage sur une machine lente.

### `src/app.module.ts` et `src/main.ts`

**Rôle.** Brancher le nouveau module et la validation globale.

**Les lignes importantes.**

1. `AppModule` importe `UtilisateursModule`.
2. `main.ts` appelle `app.useGlobalPipes(creerPipeValidation())`.
3. `main.ts` ne contient toujours aucune règle métier.

**À retenir.** Une route qui existe mais dont le module n'est pas importé
renvoie `404`.

**Piège.** Ajouter le module sans redémarrer `npm run start:dev` ne suffit pas
si le rechargement a échoué : lis les logs.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Cannot find module ... argon2.node` | binaire natif non installé | `npm rebuild argon2` |
| `Nest can't resolve dependencies of the DepotUtilisateurTypeOrm` | `TypeOrmModule.forFeature([Utilisateur])` absent | l'ajouter dans `imports` du module |
| `POST /utilisateurs` renvoie `404` | `UtilisateursModule` absent de `AppModule` | importer le module |
| Un corps invalide est accepté | `useGlobalPipes` absent dans `main.ts` | brancher `creerPipeValidation()` |
| `property role should not exist` | `forbidNonWhitelisted: true` | envoyer seulement les champs du DTO |
| `409` sur un email libre | la normalisation n'est pas la même partout | comparer `trim().toLowerCase()` |
| `duplicate key value violates unique constraint` non traduit | code PostgreSQL `23505` non intercepté | vérifier `estDoublonEmail` |
| Le mot de passe apparaît dans les logs | journalisation du corps de requête | ne jamais journaliser `dto` |
| `relation "utilisateur" does not exist` | migrations non lancées | `npm run migration:run` |
| `CREATE UNIQUE INDEX` échoue | deux emails identiques à la casse près existent déjà | nettoyer les doublons avant la migration |
| Le test e2e reste bloqué | port `55432` déjà utilisé | arrêter l'autre exécution |
| `Error: listen EADDRINUSE ... :3000` | un autre processus écoute sur 3000 | `PORT=3001 npm run start:dev` |

### Voir le vrai message d'erreur d'un doublon

Si tu contournes le service et insères directement dans la base, PostgreSQL
répond :

```text
error: duplicate key value violates unique constraint "utilisateur_email_cle"
```

ou, pour l'index fonctionnel :

```text
error: duplicate key value violates unique constraint "utilisateur_email_normalise_cle"
```

C'est une **bonne** erreur : la base a fait son travail. L'API la traduit en
`409` avec un message lisible.

### Un `bigint` qui arrive en texte

Si tu vois `"id": "1"` au lieu de `"id": 1`, c'est le pilote `pg` qui renvoie
les `bigint` en texte. La conversion se fait dans
`depot-utilisateur.typeorm.ts`, pas dans le contrôleur.

## 6. Exercice corrigé

### Énoncé

Ajoute une route `GET /utilisateurs/:id` qui renvoie le **profil public** d'un
compte :

```json
{
  "id": 4,
  "nom": "Camille",
  "role": "membre",
  "statut": "actif",
  "cree_le": "2026-12-05T10:00:00.000Z"
}
```

L'email n'apparaît pas dans ce profil public. Un identifiant inconnu renvoie
`404`. Un identifiant non entier renvoie `400`.

### Contraintes

- [ ] `trouverParId` est ajouté au contrat `DepotUtilisateur` ;
- [ ] l'implémentation TypeORM fait la recherche en SQL ;
- [ ] le service lève `NotFoundException` si le compte n'existe pas ;
- [ ] le contrôleur utilise `ParseIntPipe` ;
- [ ] aucun hash ni email dans la réponse ;
- [ ] un test unitaire et un test e2e couvrent la route ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

Réutilise `UtilisateurVue` dans le domaine, puis crée une petite fonction de
mise en forme `versProfilPublic` dans le contrôleur.

### Correction

**1. Le contrat du domaine.**

```ts
// src/utilisateurs/domain/depot-utilisateur.ts
export interface DepotUtilisateur {
  trouverParEmail(email: string): Promise<UtilisateurVue | null>;
  trouverParId(id: number): Promise<UtilisateurVue | null>;
  creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue>;
}
```

**2. L'adaptateur TypeORM.**

```ts
// src/utilisateurs/infrastructure/depot-utilisateur.typeorm.ts
async trouverParId(id: number): Promise<UtilisateurVue | null> {
  const ligne = await this.depot.findOne({ where: { id: String(id) } });

  return ligne ? versVue(ligne) : null;
}
```

**3. Le service.**

```ts
// src/utilisateurs/utilisateurs.service.ts
async trouverProfil(id: number): Promise<UtilisateurVue> {
  const utilisateur = await this.depot.trouverParId(id);

  if (!utilisateur) {
    throw new NotFoundException(
      `Aucun utilisateur avec l'identifiant ${id}.`,
    );
  }

  return utilisateur;
}
```

N'oublie pas l'import :

```ts
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
```

**4. Le contrôleur.**

```ts
// src/utilisateurs/utilisateurs.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

interface ProfilPublic {
  id: number;
  nom: string;
  role: string;
  statut: string;
  cree_le: string;
}

@Get(':id')
async profil(
  @Param('id', ParseIntPipe) id: number,
): Promise<ProfilPublic> {
  const vue = await this.utilisateurs.trouverProfil(id);

  return {
    id: vue.id,
    nom: vue.nom,
    role: vue.role,
    statut: vue.statut,
    cree_le: vue.creeLe.toISOString(),
  };
}
```

**5. Les doublures de test unitaire.**

```ts
// src/utilisateurs/utilisateurs.service.spec.ts
async trouverParId(id: number): Promise<UtilisateurVue | null> {
  return this.utilisateurs.find((u) => u.id === id) ?? null;
}
```

Puis :

```ts
it('renvoie le profil demandé', async () => {
  const depot = new DepotUtilisateurFake();
  const hacheur = new HacheurFactice();
  const service = new UtilisateursService(depot, hacheur);

  await service.creer(dtoValide());

  await expect(service.trouverProfil(1)).resolves.toMatchObject({
    email: 'camille@exemple.test',
  });
});

it('lève NotFoundException pour un identifiant inconnu', async () => {
  const depot = new DepotUtilisateurFake();
  const hacheur = new HacheurFactice();
  const service = new UtilisateursService(depot, hacheur);

  await expect(service.trouverProfil(999)).rejects.toBeInstanceOf(
    NotFoundException,
  );
});
```

**6. Le test e2e.**

```ts
it('GET /utilisateurs/:id renvoie un profil public sans email', async () => {
  const creation = await request(app.getHttpServer())
    .post('/utilisateurs')
    .send({
      email: 'profil@exemple.test',
      nom: 'Profil',
      mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
    });

  const reponse = await request(app.getHttpServer()).get(
    `/utilisateurs/${creation.body.id}`,
  );

  expect(reponse.status).toBe(200);
  expect(reponse.body).toMatchObject({
    nom: 'Profil',
    role: 'membre',
    statut: 'actif',
  });
  expect(reponse.body.email).toBeUndefined();
  expect(reponse.body.mot_de_passe_hash).toBeUndefined();
});

it('GET /utilisateurs/:id renvoie 404 pour un identifiant inconnu', async () => {
  const reponse = await request(app.getHttpServer()).get('/utilisateurs/999999');

  expect(reponse.status).toBe(404);
});

it('GET /utilisateurs/:id refuse un identifiant non entier', async () => {
  const reponse = await request(app.getHttpServer()).get('/utilisateurs/abc');

  expect(reponse.status).toBe(400);
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe. La réponse du profil ne contient ni email ni
hash.

### Ce que l'exercice apprend

Une réponse publique n'est pas une entité. On choisit explicitement les champs
que l'on expose, et on teste l'absence des champs sensibles. Cette habitude
évite les fuites de données lors des évolutions.

## 7. Pour aller plus loin

- **NestJS — Validation** — <https://docs.nestjs.com/techniques/validation> —
  le `ValidationPipe`, les DTO et les options `whitelist` et `transform`.
- **OWASP — Password Storage Cheat Sheet** —
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
  — les paramètres recommandés pour Argon2id, scrypt, bcrypt et PBKDF2.
- **OWASP ASVS 5.0.0** — <https://asvs.owasp.org/> — les exigences de
  vérification de sécurité, dont l'authentification et le stockage des secrets.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] PostgreSQL démarre avec Docker Compose ou `npm run db:start`.
- [ ] `npm run migration:show` affiche les trois migrations.
- [ ] `npm run migration:run` applique la troisième migration.
- [ ] `npm run migration:revert` annule la troisième migration.
- [ ] `npm run seed` est idempotent et stocke un vrai hash Argon2id.
- [ ] `POST /utilisateurs` crée un compte et renvoie `201`.
- [ ] Un email déjà utilisé renvoie `409` avec un message clair.
- [ ] Le mot de passe n'est jamais stocké en clair.
- [ ] Aucune réponse ne contient `mot_de_passe` ni `mot_de_passe_hash`.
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
- [ ] Les sources sont citées et libres.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B02 — Base de données, ORM et migrations](../B02-base-de-donnees-orm/GUIDE.md) · **Étape suivante :** [B04 — Réponses, sérialisation et erreurs](../B04-reponses-serialisation/GUIDE.md)
<!-- parcours-nav-footer:end -->
