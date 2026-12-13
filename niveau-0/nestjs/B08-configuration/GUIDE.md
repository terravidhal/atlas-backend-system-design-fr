# B08 — Configuration par environnement

<!-- parcours-nav:start -->
> **Tu es ici : étape 33 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B08.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 4 à 6 h · **Prérequis** : B07 terminé ·
> **Livrable** : une API qui lit ses réglages dans l'environnement, refuse de
> démarrer si une variable obligatoire manque et ne stocke aucun secret dans
> Git.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer pourquoi la configuration doit sortir du code ;
- [ ] distinguer les environnements `development`, `test` et `production` ;
- [ ] choisir un fichier `.env` selon l'environnement, avec un ordre de
      priorité clair ;
- [ ] charger les variables avec `@nestjs/config` ;
- [ ] écrire un schéma de validation qui arrête le démarrage si une variable
      manque ou si sa valeur est invalide ;
- [ ] appliquer des valeurs par défaut sûres ;
- [ ] lire la configuration par domaine avec `ConfigService` ;
- [ ] garder les secrets hors du code et hors de Git ;
- [ ] tester la validation sans base de données ;
- [ ] vérifier que les tests unitaires, d'intégration et e2e de B07 restent
      verts.

**Pourquoi ce chapitre existe.** B07 prouve le code contre une vraie base. Mais
la configuration est encore dispersée : `database.config.ts` lit
`process.env.DATABASE_URL`, `cookies.ts` lit `process.env.NODE_ENV`, et
`main.ts` lit `process.env.PORT`. Si une variable manque, l'erreur arrive
tardivement et ne dit pas toujours quoi corriger. Si un secret est écrit dans le
code, il finit dans Git. B08 regroupe la configuration, la valide une seule fois
au démarrage et rend explicites les valeurs par défaut.

```mermaid
flowchart LR
    B06["B06<br/>tests unitaires<br/>doublures, couverture"] --> B07["B07<br/>tests d'intégration<br/>vraie base, isolation"]
    B07 --> B08["B08<br/>configuration<br/>validation, secrets"]
    B08 --> B09["B09<br/>relations<br/>entre entités"]
```

**Ce que l'on ne fait pas encore.** On n'ajoute aucune route et on ne change pas
le contrat OpenAPI de B05. On ne branche aucun gestionnaire de secrets externe
(Vault, Parameter Store, Secret Manager) : ce sera le travail du déploiement en
B12. On ne rend pas configurables les seuils de sécurité de B05 (session de
8 heures, 5 essais par 15 minutes) : une variable mal réglée ne doit pas pouvoir
affaiblir l'authentification. On ne touche ni aux relations de B09 ni aux droits
de B10.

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
`src/config/environnement.ts`, `src/config/configuration.ts` et
`src/config/environnement.spec.ts` méritent une lecture ligne par ligne. Le
reste du chapitre explique surtout comment le code existant consomme la
configuration.

## 2. Arborescence

```text
B08-configuration/
  src/
    main.ts                             démarre Nest, lit le port validé
    app.module.ts                       branche ConfigModule (global)
    config/
      environnement.ts                  NOUVEAU : environnements, fichiers,
                                         schéma class-validator, validation
      environnement.spec.ts             NOUVEAU : tests du schéma et des défauts
      configuration.ts                  NOUVEAU : configuration typée par domaine
      application.ts                    pipes, intercepteurs et filtre communs
      database.config.ts                options TypeORM à partir de la config
      data-source.ts                    DataSource CLI + chargement des .env
      validation.ts                     pipe de validation des DTO
      validation.spec.ts                tests du pipe de validation
    base-de-donnees/
      base-de-donnees.module.ts         TypeOrmModule + ConfigService
      entites/                          utilisateur, matériel, emprunt,
                                         session, tentative
    auth/
      auth.controller.ts                routes de session
      auth.service.ts                   connexion, déconnexion, validation
      garde-session.ts                  garde des routes protégées
      infrastructure/cookies.ts         cookie Secure selon l'environnement
    utilisateurs/                       création et lecture des comptes
    catalogue/                          routes et dépôt des matériels
    sante/                              GET /sante
    seed/                               données de démonstration
  test/
    setup-environnement.ts              NOUVEAU : NODE_ENV=test + URL jetable
    support/base-de-test.ts             démarre PostgreSQL et applique
                                         les migrations
    integration/                        tests d'intégration de B07
    auth.e2e-spec.ts                    e2e de B05
    base-de-donnees.e2e-spec.ts         e2e de B02 et B04
    utilisateurs.e2e-spec.ts            e2e de B03 et B04
  migrations/                           migrations de B02 à B05
  docs/
    06-authentification.md              notes de B05
    07-tests-unitaires.md               notes de B06
    08-tests-integration.md             notes de B07
    09-configuration.md                 NOUVEAU : priorité, validation, secrets
    adr/0003-configuration.md           NOUVEAU : décision de B08
  scripts/postgres-embedded.mjs         option sans Docker
  docker-compose.yml                    option avec Docker
  .env.example                          noms et valeurs de développement
  .gitignore                            ignore .env et .env.*
  openapi.yaml                          contrat d'API du projet B, inchangé
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.integration.ts          tests d'intégration + setup
  vitest.config.e2e.ts                  tests e2e + setup
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  tsconfig.json                         configuration TypeScript
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B07. Le
comportement de l'API ne change pas : B08 est un chapitre de configuration.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B07**. Si tu ne l'as pas, copie le dossier
`B07-tests-integration` sous le nom `B08-configuration`, sans `node_modules`,
`dist`, `coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape. Si tu suis le dossier tel quel,
passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B07 et ajouter `@nestjs/config` | `package.json`, `package-lock.json` | `npm ci` | `chore(b8): initialize chapter from b7` |
| 2 | Décrire les environnements et les fichiers | `config/environnement.ts` | `npm run test:unit` | `feat(b8): add environment selection and safe defaults` |
| 3 | Valider les variables au démarrage | `config/environnement.ts`, `config/environnement.spec.ts` | `npm run test:unit` | `feat(b8): validate environment variables at startup` |
| 4 | Charger une configuration typée | `config/configuration.ts`, `app.module.ts`, `main.ts` | `npm run build` | `feat(b8): load typed configuration with config module` |
| 5 | Brancher la base, la CLI et les cookies | `config/database.config.ts`, `config/data-source.ts`, `base-de-donnees.module.ts`, `cookies.ts` | `npm run test:integration` | `refactor(b8): read database and cookie settings from config` |
| 6 | Tester la validation sans base | `config/database.config.spec.ts`, `test/setup-environnement.ts`, `vitest.config.*` | `npm test` | `test(b8): cover configuration validation and test setup` |
| 7 | Écrire la documentation | `docs/09-*`, `docs/adr/0003-*`, `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(b8): add configuration chapter guide` |
| 8 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b8 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B07 et ajouter `@nestjs/config`

**But.** Obtenir un projet identique à la fin de B07, avec une seule dépendance
nouvelle pour la configuration.

**Commande.**

```bash
npm ci
```

**Ce qui change.** `package.json` passe de `b7-tests-integration` à
`b8-configuration` et ajoute `@nestjs/config@12.1.1`. Le `package-lock.json`
est régénéré et commité.

**Vérification.**

```bash
npm run test:unit
```

Les tests unitaires de B07 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B08-configuration
git commit -m "chore(b8): initialize chapter from b7"
```

#### Étape 2 — Décrire les environnements et les fichiers

**But.** Définir les trois environnements acceptés, la valeur par défaut et
l'ordre des fichiers `.env`.

**Ce qui change.** Création de `src/config/environnement.ts` avec :

- `ENVIRONNEMENTS` et `Environnement` ;
- `lireEnvironnement()` ;
- `fichiersEnvironnement()` ;
- `estEnProduction()`.

**Vérification.**

```bash
npm run test:unit
```

À cette étape, les tests existants passent. Les tests dédiés arrivent à l'étape
suivante.

**Commit.**

```bash
git add B08-configuration
git commit -m "feat(b8): add environment selection and safe defaults"
```

#### Étape 3 — Valider les variables au démarrage

**But.** Ajouter le schéma `class-validator`, les valeurs par défaut et les
tests qui prouvent le refus d'une configuration invalide.

**Ce qui change.**

- `VariablesEnvironnement` décrit `NODE_ENV`, `PORT`, `DATABASE_URL` et
  `DATABASE_LOGGING` ;
- `validerEnvironnement()` applique les défauts, convertit les chaînes et lève
  une erreur lisible ;
- `src/config/environnement.spec.ts` couvre les cas heureux et les cas
  d'erreur.

**Vérification.**

```bash
npm run test:unit
```

Les tests de configuration passent sans PostgreSQL et sans réseau.

**Commit.**

```bash
git add B08-configuration
git commit -m "feat(b8): validate environment variables at startup"
```

#### Étape 4 — Charger une configuration typée

**But.** Regrouper les valeurs par domaine et brancher `ConfigModule`.

**Ce qui change.**

- `src/config/configuration.ts` expose `Configuration`, `construireConfiguration()`
  et la fabrique `configuration` ;
- `AppModule` importe `ConfigModule.forRoot({ isGlobal: true, validate, load })` ;
- `main.ts` lit le port avec `ConfigService`, sans `process.env.PORT`.

**Vérification.**

```bash
npm run build
npm run typecheck
```

Tu peux aussi provoquer l'échec de démarrage :

```bash
node dist/main.js
```

Sans `DATABASE_URL`, la sortie contient :

```text
Configuration invalide : DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur. DATABASE_URL doit être une chaîne.
```

**Commit.**

```bash
git add B08-configuration
git commit -m "feat(b8): load typed configuration with config module"
```

#### Étape 5 — Brancher la base, la CLI et les cookies

**But.** Supprimer les lectures directes de `process.env` dans le reste du code.

**Ce qui change.**

- `database.config.ts` reçoit un objet `ConfigurationBaseDeDonnees` ;
- `data-source.ts` charge les fichiers `.env` de l'environnement puis construit
  le `DataSource` ;
- `BaseDeDonneesModule` injecte `ConfigService` dans `TypeOrmModule.forRootAsync` ;
- `cookies.ts` utilise `estEnProduction()` au lieu de comparer `NODE_ENV` à la
  main ;
- `test/support/base-de-test.ts` appelle `construireOptionsBase({ url, logging })`.

**Vérification.**

```bash
npm run test:integration
```

Les tests d'intégration de B07 passent avec la nouvelle configuration.

**Commit.**

```bash
git add B08-configuration
git commit -m "refactor(b8): read database and cookie settings from config"
```

#### Étape 6 — Tester la validation sans base

**But.** Prouver que la configuration est vérifiée avant tout démarrage et que
les suites qui importent `AppModule` préparent leur environnement.

**Ce qui change.**

- `src/config/database.config.spec.ts` vérifie les options TypeORM ;
- `test/setup-environnement.ts` pose `NODE_ENV=test` et l'URL de la base
  jetable ;
- `vitest.config.integration.ts` et `vitest.config.e2e.ts` déclarent
  `setupFiles`.

**Vérification.**

```bash
npm test
```

Les trois suites passent dans l'ordre : unitaires, intégration, e2e.

**Commit.**

```bash
git add B08-configuration
git commit -m "test(b8): cover configuration validation and test setup"
```

#### Étape 7 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais séparé
la configuration du code.

**Ce qui change.** Création de `docs/09-configuration.md` et
`docs/adr/0003-configuration.md` ; mise à jour de `README.md` et `GUIDE.md`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B08-configuration
git commit -m "docs(b8): add configuration chapter guide"
```

#### Étape 8 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B08 comme disponible ;
`docs/VERSIONS.md` note la vérification de B08 et la version de
`@nestjs/config`.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b8 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'un démarrage

```mermaid
sequenceDiagram
    autonumber
    participant N as NestFactory
    participant C as ConfigModule
    participant V as validerEnvironnement
    participant S as ConfigService
    participant D as TypeOrmModule
    participant A as Application

    N->>C: import de AppModule
    C->>C: lit .env.<environnement>.local, .env.<environnement>, .env.local, .env
    C->>V: validate(variables)
    alt variable absente ou invalide
        V-->>C: Error
        C-->>N: démarrage refusé
    else configuration valide
        V-->>C: valeurs + défauts
        C->>S: expose application.* et baseDeDonnees.*
        N->>S: getOrThrow('application.port')
        N->>D: forRootAsync injecte ConfigService
        D->>S: getOrThrow('baseDeDonnees.url')
        D-->>A: connexion PostgreSQL
        A-->>N: prêt à écouter
    end
```

La validation a lieu **avant** la connexion à la base. C'est le point important :
une URL absente ne doit pas produire une erreur SQL obscure, mais un message de
configuration immédiat.

### `src/config/environnement.ts`

**Rôle.** C'est le cœur du chapitre : décrire les environnements, l'ordre des
fichiers et le schéma de validation.

**Les lignes importantes.**

1. `ENVIRONNEMENTS` est un tableau `as const` : les valeurs autorisées et le
   type TypeScript viennent de la même source.
2. `estEnvironnementValide` vérifie qu'une valeur est bien l'une des trois
   chaînes attendues ; c'est un garde de type.
3. `lireEnvironnement` normalise les espaces et la casse, puis refuse une
   valeur inconnue avec un message qui liste les valeurs acceptées.
4. `fichiersEnvironnement` renvoie les quatre chemins dans l'ordre de priorité.
5. `estEnProduction` évite de répéter la comparaison `=== 'production'` dans le
   code des cookies.
6. `VariablesEnvironnement` porte les décorateurs `class-validator` :
   `@IsIn`, `@IsInt`, `@Min`, `@Max`, `@IsString`, `@IsNotEmpty`, `@IsBoolean`.
7. `@Transform` convertit `'TRUE'` en `true` et `'false'` en `false`, mais
   laisse une valeur inconnue telle quelle pour que `@IsBoolean` la refuse.
8. `validerEnvironnement` applique les défauts **avant** la validation, puis
   rassemble les messages d'erreur.
9. L'URL est vérifiée deux fois : par `class-validator` pour le type, puis par
   `new URL` pour le format et le protocole.
10. Le retour est un objet simple, pas une instance de classe : il peut être
    enregistré par `@nestjs/config` et lu par `ConfigService`.

**À retenir.** Un schéma de validation n'est pas un formulaire : c'est une
barrière au démarrage. Si la barrière est mal placée, l'application tourne avec
une configuration incomplète.

**Piège.** Écrire une valeur par défaut pour `DATABASE_URL` revient à cacher
une erreur. Une URL contient des credentials : elle doit venir de
l'environnement, jamais du code.

### `src/config/configuration.ts`

**Rôle.** Transformer les variables validées en une configuration typée, rangée
par domaine.

**Les lignes importantes.**

1. `ConfigurationApplication` contient le nom stable, l'environnement et le
   port.
2. `ConfigurationBaseDeDonnees` contient l'URL et le booléen de journalisation.
3. `construireConfiguration` reçoit un objet de variables ; elle est pure et
   testable.
4. La fonction appelle `validerEnvironnement` : impossible de construire une
   configuration non validée.
5. La fabrique `configuration` ne fait qu'appeler `construireConfiguration()`
   avec `process.env` ; c'est elle que `ConfigModule` enregistre via `load`.

**À retenir.** Le code métier ne connaît pas les noms des variables
d'environnement. Il connaît des clés typées comme `baseDeDonnees.url`.

**Piège.** Mettre la lecture des fichiers `.env` dans `construireConfiguration`
rendrait la fonction impure et les tests dépendants du disque. Le chargement
des fichiers appartient à `ConfigModule` et à `data-source.ts`.

### `src/app.module.ts`

**Rôle.** Brancher la configuration pour toute l'application.

**Les lignes importantes.**

1. `ConfigModule.forRoot` est importé en premier.
2. `isGlobal: true` évite de réimporter `ConfigModule` dans chaque module.
3. `cache: true` garde les valeurs lues en mémoire.
4. `envFilePath` reçoit `fichiersEnvironnement()`.
5. `validate: validerEnvironnement` est la barrière de démarrage.
6. `load: [configuration]` expose les clés `application` et `baseDeDonnees`.

**À retenir.** `forRoot` s'exécute au chargement de `AppModule`, pas au premier
appel HTTP. C'est pour cela que les tests d'intégration et e2e ont besoin d'un
`setupFiles` qui prépare `NODE_ENV` et `DATABASE_URL` avant l'import.

**Piège.** Oublier `load` donne un `ConfigService` qui connaît les variables
brutes, mais pas les clés imbriquées `application.port` et
`baseDeDonnees.url`.

### `src/main.ts`

**Rôle.** Démarrer Nest et écouter sur le port validé.

**Les lignes importantes.**

1. `import 'reflect-metadata'` reste nécessaire pour les décorateurs.
2. `app.get(ConfigService)` récupère le service global.
3. `getOrThrow<number>('application.port')` lève une erreur si la clé manque.
4. `app.listen(port)` ne lit plus `process.env` directement.

**À retenir.** Le point d'entrée ne décide d'aucune valeur : il demande la
valeur déjà validée.

**Piège.** Utiliser `config.get('application.port')` sans valeur de repli peut
passer `undefined` à `listen` et produire une erreur moins claire.

### `src/config/database.config.ts`

**Rôle.** Construire les options TypeORM à partir d'une configuration déjà
validée.

**Les lignes importantes.**

1. `construireOptionsBase` prend `ConfigurationBaseDeDonnees` en paramètre.
2. `synchronize: false` et `migrationsRun: false` restent inchangés.
3. Les entités et le dossier de migrations ne dépendent pas de
   l'environnement.
4. `optionsDepuisEnvironnement` sert à la CLI et au seed, qui ne passent pas par
   Nest.

**À retenir.** La fonction ne lit plus de variable globale ; elle reçoit ce dont
elle a besoin. C'est plus facile à tester et impossible à appeler avec une URL
non validée par erreur.

**Piège.** Garder un `process.env.DATABASE_URL` dans cette fonction recréerait
une seconde source de vérité, différente de celle de Nest.

### `src/config/data-source.ts`

**Rôle.** Fournir un `DataSource` à la CLI TypeORM et au script de seed.

**Les lignes importantes.**

1. `dotenv` est chargé explicitement, car la CLI ne passe pas par Nest.
2. `fichiersEnvironnement()` applique le même ordre de priorité que
   l'application.
3. `quiet: true` évite un message pour chaque fichier absent.
4. `optionsDepuisEnvironnement()` valide puis construit les options.

**À retenir.** Un outil en ligne de commande doit lire la même configuration que
l'application, sinon les migrations peuvent viser une autre base.

**Piège.** Utiliser `import 'dotenv/config'` seul ne lit que `.env` et ignore
`.env.production` ou `.env.test`.

### `src/base-de-donnees/base-de-donnees.module.ts`

**Rôle.** Brancher TypeORM dans Nest avec la configuration validée.

**Les lignes importantes.**

1. `ConfigModule` est importé pour rendre `ConfigService` disponible.
2. `TypeOrmModule.forRootAsync` attend que les dépendances soient prêtes.
3. `inject: [ConfigService]` demande le service global.
4. `getOrThrow` lit `baseDeDonnees.url` et `baseDeDonnees.logging`.
5. `construireOptionsBase` reçoit un objet propre, pas `process.env`.

**À retenir.** `forRootAsync` est le bon endroit pour construire une connexion
qui dépend d'une configuration chargée au démarrage.

**Piège.** Lire la configuration à l'import du module fige les valeurs avant que
les tests aient préparé leur base.

### `src/auth/infrastructure/cookies.ts`

**Rôle.** Poser et effacer le cookie de session avec les bons attributs.

**Les lignes importantes.**

1. `HttpOnly` et `SameSite=Lax` ne changent pas.
2. `secure: estEnProduction()` remplace la comparaison directe avec
   `process.env.NODE_ENV`.
3. `Path=/` et les attributs d'effacement restent identiques.
4. La fonction reste pure : elle ne lit pas de fichier et ne dépend pas de Nest.

**À retenir.** L'environnement validé est la seule source pour décider si un
cookie doit être `Secure`.

**Piège.** Activer `Secure` en développement sur `http://localhost` empêche
certains navigateurs de renvoyer le cookie. Le défaut `development` protège
contre cette erreur.

### `.env.example` et `.gitignore`

**Rôle.** Montrer les variables attendues sans versionner de secret.

**Les lignes importantes.**

1. `.env.example` contient `NODE_ENV`, `PORT`, `DATABASE_URL` et
   `DATABASE_LOGGING`.
2. Les variables `POSTGRES_*` servent uniquement à `docker compose`.
3. `.gitignore` ignore `.env` et `.env.*`, puis réautorise `.env.example`.
4. Aucun fichier `.env` réel n'est présent dans le dossier livré.

**À retenir.** Un exemple de configuration est un document : il doit être
complet, mais ne doit jamais contenir une valeur réelle.

**Piège.** Commiter un `.env` puis le supprimer ne suffit pas : le secret reste
dans l'historique Git et doit être révoqué.

### `test/setup-environnement.ts` et les configurations Vitest

**Rôle.** Préparer l'environnement avant l'import de `AppModule` dans les tests
d'intégration et e2e.

**Les lignes importantes.**

1. `NODE_ENV=test` évite de charger un fichier de production.
2. `DATABASE_URL` pointe vers le PostgreSQL jetable du port `55432`.
3. `??=` ne remplace pas une URL fournie par la CI.
4. `setupFiles` est déclaré dans `vitest.config.integration.ts` et
   `vitest.config.e2e.ts`.
5. Les tests unitaires n'utilisent pas ce fichier : ils ne chargent pas
   `AppModule`.

**À retenir.** `ConfigModule.forRoot` valide au chargement du module. Un test qui
importe `AppModule` doit donc avoir préparé ses variables avant cet import.

**Piège.** Croire que `beforeAll` suffit : il s'exécute après l'import du fichier
de test, donc après la validation de `ConfigModule`.

### `src/config/environnement.spec.ts`

**Rôle.** Prouver le schéma de validation sans base de données.

**Les lignes importantes.**

1. Chaque test sauvegarde et restaure `process.env`.
2. Les cas d'erreur vérifient le message, pas seulement le fait qu'une erreur
   est levée.
3. Les valeurs par défaut sont vérifiées sur un objet vide (sauf `DATABASE_URL`).
4. `PORT` est testé comme chaîne, comme nombre et hors bornes.
5. `DATABASE_LOGGING` accepte `true`, `false`, `'TRUE'` et `'false'`, et refuse
   le reste.
6. L'URL est testée avec un mauvais format, un mauvais protocole et le protocole
   `postgresql://`.
7. `construireConfiguration` est testé avec un objet explicite puis avec
   `process.env`.

**À retenir.** Un test de validation doit couvrir la frontière : la valeur juste
passe, la valeur voisine échoue.

**Piège.** Tester seulement `expect(() => ...).toThrow()` laisse passer un
message incompréhensible pour l'utilisateur.

### `docs/09-configuration.md` et `docs/adr/0003-configuration.md`

**Rôle.** Approfondir les notions et garder la décision.

**Les lignes importantes.**

1. La note explique la priorité des fichiers et la règle des secrets.
2. L'ADR compare `@nestjs/config`, `process.env` direct et Joi.
3. L'ADR rappelle que les seuils de sécurité ne sont pas configurables.
4. Les sources sont officielles ou libres.

**À retenir.** Une décision de configuration doit être écrite une fois, puis
respectée par les chapitres suivants.

**Piège.** Ajouter une variable sans documenter son défaut ni sa validation
transforme la configuration en liste de courses.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Configuration invalide : DATABASE_URL est obligatoire` | aucun `.env` et aucune variable dans le shell | `cp .env.example .env` |
| `NODE_ENV invalide : "dev"` | valeur non acceptée | écrire `development` |
| `PORT doit être un entier` | valeur vide, texte ou décimale | écrire un entier entre 1 et 65535 |
| `PORT doit être inférieur ou égal à 65535` | port hors bornes | choisir un port valide |
| `DATABASE_LOGGING doit valoir true ou false` | valeur `oui`, `1` ou vide | écrire `true` ou `false` |
| `DATABASE_URL doit commencer par postgres://` | URL MySQL ou `file:` | fournir une URL PostgreSQL |
| `DATABASE_URL est mal formée` | caractères manquants ou URL incomplète | recopier le modèle de `.env.example` |
| L'application écoute sur un autre port | `PORT` défini dans le shell | une variable d'environnement gagne sur le fichier |
| Les tests e2e échouent à l'import | `setupFiles` absent | ajouter `test/setup-environnement.ts` |
| `relation "utilisateur" does not exist` | migrations non appliquées | `npm run migration:run` |
| `Configuration key "baseDeDonnees.url" does not exist` | clé mal orthographiée ou `load` oublié | vérifier `Configuration` et `load: [configuration]` |
| `Cannot find module '@nestjs/config'` | dépendance non installée | `npm ci` |
| Un fichier `.env` apparaît dans `git status` | `.gitignore` incomplet | vérifier `.env` et `.env.*` |
| Le cookie n'est pas renvoyé en production | HTTPS absent ou `NODE_ENV` mal réglé | servir l'API en HTTPS |

### Voir le vrai message d'une variable absente

```bash
node dist/main.js
```

Sans `DATABASE_URL`, la sortie réelle contient :

```text
Configuration invalide : DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur. DATABASE_URL doit être une chaîne.
```

Le message est volontairement long : il dit quelle variable manque, comment la
créer et quel type est attendu.

### Voir le vrai message d'un `NODE_ENV` invalide

```bash
NODE_ENV=dev node dist/main.js
```

```text
NODE_ENV invalide : "dev". Valeurs acceptées : development, test, production.
```

Ce message vient de `lireEnvironnement()` : le choix du fichier `.env` échoue
avant même la validation du schéma. Si tu appelles `validerEnvironnement()`
directement, le message devient
`Configuration invalide : NODE_ENV doit valoir development, test, production.`
Les deux refusent la même valeur ; ils arrivent simplement à deux endroits
différents du démarrage.

### Pourquoi une variable du shell gagne sur le fichier

`dotenv` et `@nestjs/config` ne remplacent pas une variable déjà définie dans
`process.env` par défaut. C'est voulu : un conteneur ou une CI doit pouvoir
fournir `DATABASE_URL` sans écrire de fichier. Si tu veux qu'un fichier gagne,
il faut le dire explicitement avec `override`, mais ce n'est pas le choix de ce
chapitre : l'environnement réel reste prioritaire.

## 6. Exercice corrigé

### Énoncé

Ajoute une variable `LOG_NIVEAU` qui détermine le niveau de journalisation :

- valeurs acceptées : `debug`, `info`, `warn`, `error` ;
- valeur par défaut : `info` ;
- la casse et les espaces sont normalisés (` WARN ` devient `warn`) ;
- une valeur inconnue empêche le démarrage ;
- la valeur est exposée dans la configuration sous
  `application.niveauJournalisation` ;
- trois tests couvrent le défaut, la normalisation et le refus.

### Contraintes

- [ ] `LOG_NIVEAU` est optionnel et vaut `info` par défaut ;
- [ ] le schéma utilise `@IsIn` et `@Transform` ;
- [ ] `EnvironnementValide` et `ConfigurationApplication` sont mis à jour ;
- [ ] les tests existants qui comparent toute la configuration sont mis à jour ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

La conversion de casse est la même que pour `NODE_ENV`. Le type
`NiveauJournalisation` peut être dérivé d'un tableau `as const`, comme
`Environnement`.

### Correction

**1. Le type et le schéma.**

```ts
// src/config/environnement.ts
export const NIVEAUX_JOURNALISATION = [
  'debug',
  'info',
  'warn',
  'error',
] as const;

export type NiveauJournalisation = (typeof NIVEAUX_JOURNALISATION)[number];

export class VariablesEnvironnement {
  // ... NODE_ENV, PORT, DATABASE_URL, DATABASE_LOGGING

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(NIVEAUX_JOURNALISATION, {
    message: `LOG_NIVEAU doit valoir ${NIVEAUX_JOURNALISATION.join(', ')}.`,
  })
  LOG_NIVEAU: NiveauJournalisation = 'info';
}

export interface EnvironnementValide {
  NODE_ENV: Environnement;
  PORT: number;
  DATABASE_URL: string;
  DATABASE_LOGGING: boolean;
  LOG_NIVEAU: NiveauJournalisation;
}

export function validerEnvironnement(
  config: Record<string, unknown>,
): EnvironnementValide {
  const valeurs = {
    NODE_ENV: config.NODE_ENV ?? 'development',
    PORT: config.PORT ?? 3000,
    DATABASE_URL: config.DATABASE_URL,
    DATABASE_LOGGING: config.DATABASE_LOGGING ?? false,
    LOG_NIVEAU: config.LOG_NIVEAU ?? 'info',
  };

  // ... validation inchangée

  return {
    NODE_ENV: instance.NODE_ENV,
    PORT: instance.PORT,
    DATABASE_URL: url,
    DATABASE_LOGGING: instance.DATABASE_LOGGING,
    LOG_NIVEAU: instance.LOG_NIVEAU,
  };
}
```

**2. La configuration typée.**

```ts
// src/config/configuration.ts
import type {
  Environnement,
  NiveauJournalisation,
} from './environnement.js';

export interface ConfigurationApplication {
  nom: string;
  environnement: Environnement;
  port: number;
  niveauJournalisation: NiveauJournalisation;
}

export function construireConfiguration(
  variables: Record<string, unknown> = process.env,
): Configuration {
  const valide = validerEnvironnement(variables);

  return {
    application: {
      nom: NOM_APPLICATION,
      environnement: valide.NODE_ENV,
      port: valide.PORT,
      niveauJournalisation: valide.LOG_NIVEAU,
    },
    baseDeDonnees: {
      url: valide.DATABASE_URL,
      logging: valide.DATABASE_LOGGING,
    },
  };
}
```

**3. Les tests.**

```ts
// src/config/environnement.spec.ts
it('applique info comme niveau de journalisation par défaut', () => {
  const resultat = validerEnvironnement({ DATABASE_URL: URL_VALIDE });

  expect(resultat.LOG_NIVEAU).toBe('info');
});

it('normalise la casse et les espaces du niveau', () => {
  const resultat = validerEnvironnement({
    DATABASE_URL: URL_VALIDE,
    LOG_NIVEAU: ' WARN ',
  });

  expect(resultat.LOG_NIVEAU).toBe('warn');
});

it('refuse un niveau de journalisation inconnu', () => {
  expect(() =>
    validerEnvironnement({
      DATABASE_URL: URL_VALIDE,
      LOG_NIVEAU: 'verbeux',
    }),
  ).toThrow(/LOG_NIVEAU/);
});
```

Il faut aussi compléter les objets attendus dans les tests
`regroupe les valeurs par domaine` et `la fabrique lue par Nest lit process.env`
avec `niveauJournalisation: 'info'`.

### Vérification

```bash
npm run lint
npm run test:unit
npm run build
```

Résultat attendu : tout passe, et les trois nouveaux tests de
`environnement.spec.ts` sont verts.

### Ce que l'exercice apprend

Ajouter une variable ne se limite pas à lire `process.env` : il faut lui donner
un type, une valeur par défaut, un message de refus et un test. Une variable non
validée est une promesse non tenue.

## 7. Pour aller plus loin

- **NestJS — Configuration** — <https://docs.nestjs.com/techniques/configuration>
  — la documentation officielle de `ConfigModule`, des fichiers `.env` et des
  schémas de validation.
- **The Twelve-Factor App — III. Config** — <https://12factor.net/config> — la
  règle « stocker la configuration dans l'environnement » et le test qui
  consiste à rendre le dépôt public sans exposer de secret.
- **OWASP — Secrets Management Cheat Sheet** —
  <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>
  — cycle de vie, rotation et stockage des secrets en production.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Aucun fichier `.env` réel n'est présent ni commité.
- [ ] `NODE_ENV` accepte `development`, `test` et `production`, et rien d'autre.
- [ ] Sans `DATABASE_URL`, le démarrage échoue avec un message clair.
- [ ] `PORT` vaut `3000` par défaut et refuse une valeur hors bornes.
- [ ] `DATABASE_LOGGING` vaut `false` par défaut et refuse une valeur inconnue.
- [ ] `ConfigService` fournit `application.port` et `baseDeDonnees.url`.
- [ ] La base, la CLI et le seed lisent la même configuration.
- [ ] Le cookie reste `HttpOnly`, `SameSite=Lax` et `Secure` en production.
- [ ] `npm run lint` passe.
- [ ] `npm run test:unit` passe sans base de données.
- [ ] `npm run test:integration` passe avec un PostgreSQL réel.
- [ ] `npm test` passe (unitaires, intégration et e2e).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95`.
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
- [ ] Les décisions validées de B05 sont conservées sans changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B07 — Tests d'intégration avec une vraie base](../B07-tests-integration/GUIDE.md) · **Étape suivante :** [B09 — Relations entre entités](../B09-relations/GUIDE.md)
<!-- parcours-nav-footer:end -->
