# C02 — Révision finale : le raccourcisseur d'URL

<!-- parcours-nav:start -->
> **Tu es ici : étape 39 sur 47 du parcours.** Bloc : TypeScript et révision, chapitre C02.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie plus lourde.** Ce chapitre utilise Docker et PostgreSQL 18. Compte environ 4 Go de mémoire libre. Si ta machine est faible, utilise GitHub Codespaces, ou lis sans exécuter Docker. Détails : [docs/AVANT-DE-COMMENCER.md](../../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Durée** : 12 à 18 h (c'est un projet de révision, pas un chapitre de
> découverte) · **Prérequis** : A01 à A05, B01 à B12, C01, et la lecture de
> [`projet-01`](../../projet-01/README.md) ·
> **Livrable** : une API NestJS complète de raccourcisseur d'URL, avec comptes,
> sessions, droits, recherche, migrations, Docker et trois niveaux de tests.

## 1. Objectif

À la fin de ce chapitre, tu sais, **seul** :

- [ ] repartir d'un cahier des charges déjà écrit (`projet-01`) et en déduire
      les modules, les DTO et le modèle de données ;
- [ ] créer un projet NestJS qui se lance avec `npm ci` ;
- [ ] écrire des entités TypeORM, des relations un-à-plusieurs et
      plusieurs-à-plusieurs, et six migrations versionnées ;
- [ ] implémenter l'inscription avec Argon2id et la connexion avec une session
      serveur de 8 heures ;
- [ ] protéger une route par session et une route par rôle ;
- [ ] vérifier la propriété d'une ressource et renvoyer `403` au format
      RFC 9457 ;
- [ ] écrire une recherche `LIKE` paramétrée, des filtres combinables, un tri,
      une pagination et des statistiques SQL ;
- [ ] justifier des index par un plan `EXPLAIN` ;
- [ ] construire une image Docker multi-étapes et un `docker compose` avec
      PostgreSQL ;
- [ ] compiler et appliquer les migrations au déploiement ;
- [ ] exposer une sonde de vie et une sonde de disponibilité ;
- [ ] écrire des tests unitaires, d'intégration et e2e, et les faire passer.

**Pourquoi ce chapitre existe.** Les chapitres A et B ont appris chaque brique
séparément. Savoir réciter une brique ne suffit pas : il faut savoir choisir,
assembler et vérifier. C02 est la répétition générale avant l'atlas. Le sujet est
volontairement le même que le projet 1, déjà conçu, pour que l'effort porte sur
la **construction** et non sur la découverte du besoin.

**Ce que l'on ne fait pas encore.** Pas de front-end, pas de cache, pas de file
de messages, pas de broker, pas de Kubernetes, pas de TLS, pas de gestionnaire
de secrets, pas de sauvegarde PostgreSQL. C02 ne change aucune décision du
6 décembre 2026.

```mermaid
flowchart LR
    P1["projet-01<br/>conception du raccourcisseur"] --> C02["C02<br/>API complète<br/>TypeORM, auth, droits,<br/>requêtes, Docker, tests"]
    B12["B12<br/>production"] --> C02
    C01["C01<br/>TypeScript"] --> C02
    C02 --> A0["Atlas N0<br/>mesure"]
```

**Décisions validées le 6 décembre 2026, conservées sans changement.**

| Sujet | Décision |
|---|---|
| Hachage | Argon2id, paramètres OWASP de B03 |
| Session | session serveur de 8 heures |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Secure` en production |
| Limitation | 5 essais par fenêtre de 15 minutes |
| Erreurs | RFC 9457, `application/problem+json` |
| ORM | TypeORM `1.1.4` |
| Compilateur | TypeScript `6.0.3` |
| Schéma | `synchronize: false`, migrations versionnées |

**Comment lire ce chapitre.** Le dossier est le **corrigé complet** : il se lance
seul. Lis d'abord l'objectif, le sujet et l'arborescence. Ensuite, essaie de
refaire les étapes **sans regarder** `src/` : ouvre seulement les fichiers quand
tu es bloqué. La section 6 donne la grille d'auto-évaluation et explique où
trouver chaque réponse.

> **Point de départ particulier.** C01 est un atelier TypeScript sans
> application : il ne peut pas servir de base à une API. Pour C02, le point de
> départ est donc le dossier [`projet-01`](../../projet-01/README.md) : sa
> conception, son contrat et son API en SQL direct. Tu ne recopies pas son code :
> tu réécris le même besoin avec TypeORM, l'authentification et les droits.
> C'est la seule exception au « code de départ = code final du chapitre
> précédent », et elle est imposée par le sujet de révision.

## 2. Arborescence

```text
C02-revision-raccourcisseur/
  Dockerfile                            image multi-étapes, non privilégié, healthcheck
  .dockerignore                         exclut node_modules, dist, .env, données
  docker-compose.yml                    PostgreSQL + API, ordre et durcissement
  docker/
    entrypoint.sh                       applique les migrations puis lance Node
    healthcheck.mjs                     sonde /sante/pret avec fetch
  tsconfig.migrations.json              compile migrations/ dans dist/migrations
  migrations/
    1765000000000-CreerSchemaInitial.ts utilisateur, lien, clic, contraintes
    1765000100000-AjouterEmailNormaliseUtilisateur.ts  unicité lower(email)
    1765000200000-AjouterSessionsEtTentatives.ts       sessions, tentatives
    1765000300000-AjouterEtiquettesEtLiaisons.ts       many-to-many
    1765000400000-AjouterRolesAdminEtUtilisateur.ts    deux rôles
    1765000500000-AjouterIndexRechercheEtStatistiques.ts pg_trgm, index
  src/
    main.ts                             démarrage et arrêt propre
    app.module.ts                       module racine, ordre des routes
    config/
      application.ts                    pipes, intercepteurs, filtre, journal
      configuration.ts                  configuration typée
      database.config.ts                entités et chemins de migrations
      data-source.ts                    DataSource pour la CLI et le seed
      environnement.ts                  validation des variables B08
      validation.ts                     pipe de validation commun
    common/
      erreurs/
        acces-refuse.ts                 403 RFC 9457
        erreur-champ.ts                 400 RFC 9457 avec pointeur
      filtres/filtre-exceptions-http.ts RFC 9457, dont 410 et 503
      interception/                     enveloppe et temps de réponse
      journalisation/                   journal d'accès sur stdout
      serialisation/                    jamais de hash dans une réponse
    base-de-donnees/
      base-de-donnees.module.ts         connexion TypeORM
      entites/
        utilisateur.entity.ts           compte, rôle, liens
        lien.entity.ts                  lien, propriétaire, clics, étiquettes
        clic.entity.ts                  une redirection
        etiquette.entity.ts             étiquette et retour many-to-many
        session-utilisateur.entity.ts   session serveur
        tentative-connexion.entity.ts   échec de connexion
    utilisateurs/                       inscription, Argon2id, liste admin
    auth/                               connexion, session, gardes, cookies
    liens/
      liens.module.ts                   module métier
      liens.controller.ts               /liens
      redirection.controller.ts         /{code}
      liens.service.ts                  cas d'usage et droits
      domain/
        code-court.ts                   format, codes réservés, génération
        url-originale.ts                validation d'URL
        expiration.ts                   date future
        lien.ts                         statut calculé
        depot-lien.ts                   contrat du dépôt
        url-courte.ts                   base publique
        resultat-pagine.ts              page et total
      dto/                              création, modification, liste
      infrastructure/
        depot-lien.typeorm.ts           SQL via TypeORM
    statistiques/                       agrégats SQL
    sante/                              vie et disponibilité
    seed/                               données de démonstration
  test/
    liens.e2e-spec.ts                   parcours HTTP complet
    auth.e2e-spec.ts                    session et limitation
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    integration/
      parcours.integration-spec.ts      inscription, lien, redirection
      droits.integration-spec.ts        propriétaire, admin, 403
      recherche-statistiques.integration-spec.ts  recherche, index, stats
    support/                            PostgreSQL jetable
  docs/                                 sujet, modèle, API, ADR
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Chaque ligne est commentée. Les fichiers marqués dans `docs/` ne sont pas du
code : ils expliquent les choix.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. La vérification de
ce chapitre a utilisé Node **24.22.1**.

```bash
node --version
npm --version
```

Lis d'abord ces documents de `projet-01` :

- `docs/00-projet.md` : le but et le périmètre ;
- `docs/01-exigences.md` : les routes et les erreurs attendues ;
- `docs/04-modele-donnees.md` : les entités, contraintes et index ;
- `docs/05-architecture.md` : les flux de création, redirection et statistiques.

Le corrigé est déjà complet. Les étapes ci-dessous montrent comment le rejouer
proprement, avec un commit par étape. Si tu suis le dossier tel quel, passe à la
lecture des fichiers et à la grille d'auto-évaluation.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Lire le sujet et créer le squelette | `package.json`, `tsconfig.json`, `nest-cli.json` | `npm ci` | `chore(c2): initialize revision project` |
| 2 | Brancher PostgreSQL et TypeORM | `config/`, `base-de-donnees/`, migration 0001 | `npm run migration:run` | `feat(c2): add typeorm and initial schema` |
| 3 | Inscrire un compte | `utilisateurs/`, migration 0002 | `npm run test:unit` | `feat(c2): add argon2 user registration` |
| 4 | Connecter et protéger | `auth/`, migration 0003, garde session | `npm run test:integration` | `feat(c2): add server session authentication` |
| 5 | Ajouter les droits | rôles, `GardeRoles`, migration 0005 | `npm run test:integration` | `feat(c2): add roles and ownership checks` |
| 6 | Créer le module liens | `liens/`, `/{code}`, DTO | `npm run test:e2e` | `feat(c2): add short link creation and redirect` |
| 7 | Ajouter les étiquettes | entités, migration 0004, many-to-many | `npm run test:integration` | `feat(c2): add many-to-many tags` |
| 8 | Rechercher, filtrer, trier | DTO de liste, dépôt, statistiques, migration 0006 | `npm run test:integration` | `feat(c2): add search filters and statistics` |
| 9 | Tester unitairement | `src/**/*.spec.ts` | `npm run test:cov` | `test(c2): cover services and controllers` |
| 10 | Tester l'intégration | `test/integration/` | `npm run test:integration` | `test(c2): cover database workflows` |
| 11 | Tester de bout en bout | `test/*.e2e-spec.ts` | `npm run test:e2e` | `test(c2): cover http journeys` |
| 12 | Préparer le déploiement | `Dockerfile`, `docker/`, Compose | `npm run build` | `feat(c2): add production image and probes` |
| 13 | Documenter et vérifier | `README.md`, `GUIDE.md`, `docs/` | `npm run lint && npm test && npm run build` | `docs(c2): write revision chapter` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Lire le sujet et créer le squelette

**But.** Obtenir un projet NestJS qui s'installe seul, sans règle métier.

**Commande.**

```bash
npm ci
```

**Ce qui change.** `package.json` fige NestJS 12, TypeORM 1.1.4, TypeScript
6.0.3, Vitest 5.1.2 et les outils de test. `tsconfig.json` active
`experimentalDecorators`, `emitDecoratorMetadata`, `strict` et le mode ESM
(`nodenext`).

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add package.json package-lock.json tsconfig.json nest-cli.json
git commit -m "chore(c2): initialize revision project"
```

#### Étape 2 — Brancher PostgreSQL et TypeORM

**But.** Lire la configuration validée, connecter TypeORM et créer le schéma par
migration.

**Ce qui change.**

- `src/config/environnement.ts` valide `NODE_ENV`, `PORT`, `DATABASE_URL` et
  `DATABASE_LOGGING` ;
- `src/config/database.config.ts` déclare les entités et
  `synchronize: false` ;
- `migrations/1765000000000-CreerSchemaInitial.ts` crée `utilisateur`, `lien`
  et `clic` avec leurs contraintes ;
- `src/base-de-donnees/entites/` décrit les trois tables.

**Vérification.**

```bash
cp .env.example .env
npm run db:start
npm run migration:run
npm run migration:show
```

**Commit.**

```bash
git add src/config src/base-de-donnees migrations
git commit -m "feat(c2): add typeorm and initial schema"
```

#### Étape 3 — Inscrire un compte

**But.** Créer un compte avec un email unique et un mot de passe haché par
Argon2id.

**Ce qui change.**

- `src/utilisateurs/dto/creer-utilisateur.dto.ts` valide l'email, le nom et le
  mot de passe (12 caractères minimum) ;
- `src/utilisateurs/utilisateurs.service.ts` normalise l'email et hache le mot
  de passe ;
- `migrations/1765000100000-AjouterEmailNormaliseUtilisateur.ts` ajoute
  l'index unique `lower(email)`.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add src/utilisateurs migrations
git commit -m "feat(c2): add argon2 user registration"
```

#### Étape 4 — Connecter et protéger

**But.** Ouvrir une session serveur, poser un cookie et refuser une route sans
session.

**Ce qui change.**

- `src/auth/auth.service.ts` vérifie Argon2id, crée un jeton aléatoire et
  enregistre seulement son empreinte SHA-256 ;
- `src/auth/infrastructure/cookies.ts` applique `HttpOnly`, `SameSite=Lax` et
  `Secure` en production ;
- `src/auth/garde-session.ts` lit le cookie et remplit `requete.sessionActive` ;
- `migrations/1765000200000-AjouterSessionsEtTentatives.ts` crée les tables de
  session et de limitation.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add src/auth migrations
git commit -m "feat(c2): add server session authentication"
```

#### Étape 5 — Ajouter les droits

**But.** Distinguer `utilisateur` et `admin`, et vérifier le propriétaire d'un
lien.

**Ce qui change.**

- `src/utilisateurs/domain/role.ts` ferme la liste des rôles ;
- `src/auth/decorators/roles.decorator.ts` et `src/auth/garde-roles.ts`
  composent la règle de rôle ;
- `migrations/1765000400000-AjouterRolesAdminEtUtilisateur.ts` convertit les
  anciens rôles ;
- `src/liens/liens.service.ts` refuse un autre propriétaire avec `403`.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add src/auth src/utilisateurs src/liens migrations
git commit -m "feat(c2): add roles and ownership checks"
```

#### Étape 6 — Créer le module liens

**But.** Créer un lien court, rediriger et compter un clic.

**Ce qui change.**

- `src/liens/domain/code-court.ts` valide le format, refuse les codes réservés
  et génère huit caractères Base36 ;
- `src/liens/domain/url-originale.ts` et `expiration.ts` appliquent les règles ;
- `src/liens/liens.service.ts` réessaie en cas de collision de code et compte
  le clic en best-effort ;
- `src/liens/redirection.controller.ts` répond `302` avec `no-store`.

**Vérification.**

```bash
npm run test:e2e
```

**Commit.**

```bash
git add src/liens
git commit -m "feat(c2): add short link creation and redirect"
```

#### Étape 7 — Ajouter les étiquettes

**But.** Relier plusieurs étiquettes à plusieurs liens sans `eager`.

**Ce qui change.**

- `etiquette.entity.ts` et `lien.entity.ts` décrivent la relation ;
- `migrations/1765000300000-AjouterEtiquettesEtLiaisons.ts` crée la table de
  liaison ;
- `depot-lien.typeorm.ts` charge les étiquettes explicitement et crée celles
  qui manquent.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add src/base-de-donnees src/liens migrations
git commit -m "feat(c2): add many-to-many tags"
```

#### Étape 8 — Rechercher, filtrer, trier

**But.** Répondre à une page filtrée et à des statistiques sans charger toute la
table.

**Ce qui change.**

- `src/liens/dto/lister-liens.dto.ts` valide `q`, `statut`, `etiquette` et
  `tri` ;
- `depot-lien.typeorm.ts` combine `LIKE` paramétré, filtres, tri et pagination ;
- `src/statistiques/` agrège en SQL ;
- `migrations/1765000500000-AjouterIndexRechercheEtStatistiques.ts` active
  `pg_trgm` et crée les index partiels.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add src/liens src/statistiques migrations
git commit -m "feat(c2): add search filters and statistics"
```

#### Étape 9 — Tester unitairement

**But.** Couvrir services, contrôleurs, DTO et domaine sans base de données.

**Ce qui change.** Ajout de `src/**/*.spec.ts`.

**Vérification.**

```bash
npm run test:cov
```

**Commit.**

```bash
git add src
git commit -m "test(c2): cover services and controllers"
```

#### Étape 10 — Tester l'intégration

**But.** Prouver les migrations, les relations, les droits et les index contre
un vrai PostgreSQL.

**Ce qui change.** Ajout de `test/integration/` et du support
`embedded-postgres`.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add test
git commit -m "test(c2): cover database workflows"
```

#### Étape 11 — Tester de bout en bout

**But.** Parcourir les routes HTTP réelles, y compris les cookies et les
redirections.

**Ce qui change.** Ajout de `test/liens.e2e-spec.ts`, en plus des tests e2e de
B05 et B04 repris.

**Vérification.**

```bash
npm run test:e2e
```

**Commit.**

```bash
git add test
git commit -m "test(c2): cover http journeys"
```

#### Étape 12 — Préparer le déploiement

**But.** Construire une image reproductible et démarrer PostgreSQL avec l'API.

**Ce qui change.**

- `Dockerfile` : étapes `construction` et `production`, `USER node` ;
- `docker/entrypoint.sh` : migrations compilées puis `exec node dist/main.js` ;
- `docker/healthcheck.mjs` : sonde `/sante/pret` avec `fetch` ;
- `docker-compose.yml` : `db` puis `api`, `service_healthy`, lecture seule ;
- `src/sante/sante.service.ts` : `SELECT 1` et `503` RFC 9457.

**Vérification.**

```bash
npm run build
npm run typecheck
```

Avec Docker sur une machine équipée :

```bash
docker build -t raccourcisseur:local .
docker compose up -d
curl -s http://localhost:3000/sante/pret
docker compose down
```

**Commit.**

```bash
git add Dockerfile .dockerignore docker-compose.yml docker src/sante
git commit -m "feat(c2): add production image and probes"
```

#### Étape 13 — Documenter et vérifier

**But.** Rendre le chapitre utilisable par une personne qui n'a pas suivi les
chapitres précédents.

**Ce qui change.** `README.md`, `GUIDE.md`, `docs/`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add README.md GUIDE.md docs
git commit -m "docs(c2): write revision chapter"
```

## 4. Explication fichier par fichier

### `src/liens/liens.service.ts`

**Rôle.** Orchestrer création, lecture, modification, suppression et
redirection.

**Les lignes importantes.**

1. `creer` valide l'URL et l'expiration **avant** de toucher la base.
2. Un alias fourni n'a qu'une tentative ; un code généré en a cinq.
3. `estViolationUnicite` distingue une collision de code d'une vraie panne.
4. `verifierProprietaire` laisse passer le propriétaire et l'`admin`, refuse
   les autres en `403`.
5. `rediriger` calcule le statut à la lecture, refuse `EXPIRE`/`SUPPRIME` en
   `410`, puis compte le clic dans un `try/catch`.

**À retenir.** Le contrôleur ne décide de rien : les droits et les règles sont
dans le service, donc testables sans HTTP.

**Piège.** Mettre le propriétaire dans le corps de la requête permettrait à un
client de créer un lien au nom d'un autre. Il vient toujours de la session.

### `src/liens/infrastructure/depot-lien.typeorm.ts`

**Rôle.** Traduire le contrat du domaine en requêtes TypeORM.

**Les lignes importantes.**

1. `lister` charge `proprietaire` et `etiquettes` avec `leftJoinAndSelect` :
   pas de `eager`, pas de N+1.
2. Le filtre par étiquette utilise une jointure séparée
   (`etiquette_filtre`) : la réponse garde toutes les étiquettes du lien.
3. La recherche échappe `%`, `_` et l'antislash, puis utilise `ESCAPE`.
4. `skip`/`take` paginent **après** les filtres.
5. `getManyAndCount` renvoie la page et le total en une seule opération.

**À retenir.** Un index ne sert à rien si la requête ne peut pas l'utiliser :
`lower(code)` doit correspondre à l'index `lower(code)`.

**Piège.** Concaténer `q` dans la chaîne SQL ouvre une injection. Le motif est
toujours un paramètre.

### `src/auth/auth.service.ts`

**Rôle.** Vérifier le mot de passe, limiter les essais et créer la session.

**Les lignes importantes.**

1. La limite de 5 essais est vérifiée avant le hachage Argon2id.
2. Un email inconnu dépense quand même le temps d'une vérification factice.
3. Le message d'échec ne distingue jamais email inconnu, mot de passe faux ou
   compte suspendu.
4. Le jeton aléatoire est remis au navigateur ; seule son empreinte SHA-256 est
   enregistrée.
5. La session expire au bout de 8 heures.

**À retenir.** Une session serveur se révoque : supprimer la ligne suffit, même
si le cookie a été copié.

**Piège.** Stocker le jeton en clair dans la base transforme une fuite de base
en vol de sessions.

### `src/auth/garde-session.ts` et `src/auth/garde-roles.ts`

**Rôle.** Décider si une route peut s'exécuter.

**Les lignes importantes.**

1. `GardeSession` lit le cookie, valide la session en base et pose
   `requete.sessionActive`.
2. `GardeRoles` lit la métadonnée `@Roles`, d'abord sur la méthode puis sur la
   classe.
3. Une route sans `@Roles` n'est pas concernée.
4. Les deux gardes sont ordonnées : session, puis rôle.

**À retenir.** `401` signifie « je ne sais pas qui tu es » ; `403` signifie « je
sais qui tu es, mais tu n'as pas le droit ».

**Piège.** Inverser les gardes fait renvoyer `403` à une requête sans session,
ce qui est faux et difficile à diagnostiquer.

### `src/base-de-donnees/entites/lien.entity.ts`

**Rôle.** Décrire la table `lien` et ses relations.

**Les lignes importantes.**

1. `@PrimaryGeneratedColumn('uuid')` rend l'identifiant non devinable.
2. `@ManyToOne` possède la clé `proprietaire_id`.
3. `@OneToMany` décrit les clics sans les charger par défaut.
4. `@ManyToMany` et `@JoinTable` décrivent `lien_etiquette`.
5. Les dates `expire_le` et `supprime_le` restent nullable.

**À retenir.** Une entité décrit la persistance, pas la réponse HTTP. Le
contrôleur choisit les champs publics.

**Piège.** Mettre `eager: true` pour éviter d'écrire les jointures charge des
relations inutiles et peut recréer un N+1.

### `src/statistiques/infrastructure/depot-statistiques.typeorm.ts`

**Rôle.** Calculer les agrégats en SQL.

**Les lignes importantes.**

1. `COUNT(*)`, `MIN` et `MAX` restent dans la base.
2. `leftJoin` garde une étiquette vide avec un total de zéro.
3. La condition de visibilité est dans la jointure, pas dans le `where`.
4. Les sept derniers jours sont calculés avec une date paramétrée.

**À retenir.** On ne rapatrie jamais toutes les lignes pour compter en
JavaScript.

**Piège.** Mettre `lien.supprimeLe IS NULL` dans le `where` transforme la
jointure externe en jointure interne et fait disparaître les étiquettes vides.

### `Dockerfile` et `docker/entrypoint.sh`

**Rôle.** Construire l'image de production et appliquer les migrations.

**Les lignes importantes.**

1. La construction installe toutes les dépendances et compile `src/` et
   `migrations/`.
2. L'image finale installe seulement les dépendances de production.
3. `USER node` abandonne les privilèges ; `HEALTHCHECK` appelle `/sante/pret`.
4. L'entrypoint applique les migrations compilées, puis `exec node dist/main.js`.
5. `MIGRATIONS_AU_DEMARRAGE=false` permet de confier les migrations à une tâche
   séparée.

**À retenir.** L'image finale ne contient ni TypeScript, ni la CLI NestJS, ni les
outils de test.

**Piège.** Sans `exec`, `docker stop` envoie le signal au shell, pas à Node :
Nest ne ferme pas proprement ses connexions.

### `test/integration/recherche-statistiques.integration-spec.ts`

**Rôle.** Prouver les requêtes avancées et les index contre un vrai PostgreSQL.

**Les lignes importantes.**

1. Le décor couvre actifs, expiré, supprimé, étiquettes vides et jokers.
2. Les tests vérifient la recherche, les filtres, le tri et la pagination.
3. Les statistiques sont vérifiées valeur par valeur.
4. 20 000 lignes sont insérées, puis `VACUUM (ANALYZE)`.
5. `SET LOCAL enable_seqscan = off` force le planificateur à montrer les index.

**À retenir.** Un index se justifie par un plan, pas par une intuition.

**Piège.** Lire un `EXPLAIN` sans données réalistes ne prouve rien : le
planificateur choisit un parcours séquentiel sur une table minuscule.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Nest can't resolve dependencies of the GardeSession` | `LiensModule` n'importe pas `AuthModule` | ajouter `AuthModule` dans `imports` |
| `new row violates check constraint "lien_expire_apres_creation"` | date de création postérieure à l'expiration | fournir une date de création antérieure ou une expiration future |
| `value too long for type character varying(12)` | code de plus de 12 caractères | utiliser un code de 4 à 12 caractères |
| `GET /liens` renvoie `200` au lieu du `404` attendu sur `liens` | la route de liste existe avant la redirection | tester un code réservé sans route, comme `docs` |
| `Cannot set headers after they are sent` sur une redirection | les intercepteurs écrivent après `redirect` | utiliser `passthrough` et ignorer l'enveloppe sur `302` |
| `relation "lien" does not exist` | migrations non appliquées | `npm run migration:run` ou `MIGRATIONS_AU_DEMARRAGE=true` |
| `password authentication failed` | URL de base mal formée | vérifier `DATABASE_URL`, encoder les caractères spéciaux |
| `api` reste `unhealthy` | `/sante/pret` échoue | `docker compose logs api` et état de `db` |
| `ECONNREFUSED db:5432` | l'API démarre avant PostgreSQL | garder `condition: service_healthy` |
| `extension "pg_trgm" is not available` | extension absente | installer `postgresql-contrib` ou utiliser `embedded-postgres` |
| `expected 200 to be 409` sur un second `POST` | l'alias a été supprimé logiquement et reste réservé | utiliser un autre code ou vérifier le statut |
| `0 migrations are already loaded` | base neuve | normal : les six migrations vont être appliquées |

### Le vrai piège de la contrainte de date

La contrainte SQL est :

```sql
CHECK (expire_le IS NULL OR expire_le > cree_le)
```

Si tu insères une expiration passée alors que `cree_le` vaut `now()`,
PostgreSQL refuse la ligne. Le seed crée donc le lien expiré avec une date de
création **antérieure** :

```ts
creeLe: new Date('2025-12-01T00:00:00Z'),
expireLe: new Date('2026-01-01T00:00:00Z'),
```

C'est une vraie erreur rencontrée pendant l'écriture de ce chapitre.

### Le vrai piège de la route `/:code`

`GET /liens` est une route de liste. Un code court nommé `liens` ne peut pas
être réservé par la redirection, puisque la liste gagne. Les codes réservés
servent surtout à `api`, `docs`, `sante`, `sessions`, `utilisateurs`,
`etiquettes` et `statistiques`. Le test e2e vérifie `docs` comme code réservé
sans route.

### Le vrai piège des intercepteurs sur `302`

Un contrôleur qui appelle `reponse.redirect()` en mode direct envoie la réponse
immédiatement. Les intercepteurs globaux s'exécutent ensuite et essaient encore
d'ajouter un en-tête : Node lève `Cannot set headers after they are sent`. Le
corrigé utilise `@Res({ passthrough: true })` et l'enveloppe ignore les
réponses `302`.

## 6. Exercice final — énoncé, grille et corrigé

### 6.1 Énoncé

En partant de la conception de [`projet-01`](../../projet-01/README.md), écris
seul une API NestJS complète de raccourcisseur d'URL. Tu dois :

1. créer un projet qui s'installe avec `npm ci` et se lance avec
   `npm run start:dev` ;
2. valider la configuration au démarrage et refuser une variable absente ;
3. créer les entités `utilisateur`, `lien`, `clic`, `etiquette`,
   `session_utilisateur` et `tentative_connexion` ;
4. écrire six migrations versionnées avec `synchronize: false` ;
5. implémenter l'inscription avec Argon2id et un email unique insensible à la
   casse ;
6. implémenter la connexion, la session de 8 heures, le cookie
   `HttpOnly`/`SameSite=Lax`, la déconnexion et la limite de 5 essais par
   15 minutes ;
7. protéger la création, la modification et la suppression d'un lien ;
8. vérifier la propriété et autoriser un administrateur ;
9. réserver la liste des comptes aux administrateurs ;
10. créer `POST /liens`, `GET /liens`, `GET /liens/{id}`, `PATCH /liens/{id}`,
    `DELETE /liens/{id}` et `GET /{code}` ;
11. ajouter les étiquettes en plusieurs-à-plusieurs ;
12. ajouter la recherche `q`, les filtres `statut` et `etiquette`, le tri
    `recent`/`ancien`/`code`, la pagination et les statistiques SQL ;
13. ajouter des index justifiés par un `EXPLAIN` ;
14. renvoyer toutes les erreurs en `application/problem+json` ;
15. écrire des tests unitaires, d'intégration et e2e ;
16. écrire un `Dockerfile` multi-étapes, un `docker compose` et une sonde
    `/sante/pret`.

### 6.2 Contraintes

- [ ] Aucune nouvelle dépendance npm au-delà de celles de B12.
- [ ] `npm run lint`, `npm run build`, `npm run typecheck` et `npm test`
      passent.
- [ ] Aucun secret réel, aucun `.env` versionné.
- [ ] Aucune décision du 6 décembre 2026 n'est changée.
- [ ] Le contrôleur reste mince ; les règles sont dans le service ou le
      domaine.
- [ ] Le domaine se teste sans NestJS ni base.
- [ ] Les tests d'intégration et e2e démarrent un PostgreSQL jetable, sans
      Docker.

### 6.3 Indices

- Pour la session, relis B05 : le jeton part dans le cookie, l'empreinte reste en
  base.
- Pour les droits, relis B10 : la garde vérifie le rôle, le service vérifie la
  propriété.
- Pour la recherche, relis B11 : `LIKE` paramétré, échappement de `%`, index
  trigramme.
- Pour Docker, relis B12 : deux étapes, `USER node`, `exec`, `service_healthy`.

### 6.4 Grille d'auto-évaluation

Compte 1 point par case cochée. Le total est sur 20.

| # | Critère | Points |
|---|---|---|
| 1 | `npm ci` puis `npm run start:dev` démarre sans erreur | 1 |
| 2 | La configuration refuse une variable absente | 1 |
| 3 | Six migrations s'appliquent sur une base neuve | 1 |
| 4 | `synchronize: false` est présent | 1 |
| 5 | Un compte est créé avec un hash Argon2id | 1 |
| 6 | L'email est unique à la casse près | 1 |
| 7 | La connexion pose un cookie `HttpOnly`/`SameSite=Lax` | 1 |
| 8 | La session dure 8 heures | 1 |
| 9 | 5 échecs renvoient `429` | 1 |
| 10 | La création d'un lien exige une session | 1 |
| 11 | Un autre utilisateur reçoit `403` en modification | 1 |
| 12 | Un administrateur peut modifier le lien d'un autre | 1 |
| 13 | Un lien expiré ou supprimé renvoie `410` | 1 |
| 14 | La redirection renvoie `302` et `no-store` | 1 |
| 15 | La recherche et les filtres se combinent | 1 |
| 16 | La pagination est calculée après les filtres | 1 |
| 17 | Les statistiques sont agrégées en SQL | 1 |
| 18 | Un test `EXPLAIN` montre au moins un index | 1 |
| 19 | Les tests unitaires, d'intégration et e2e passent | 1 |
| 20 | Le `Dockerfile` a deux étapes et tourne avec `USER node` | 1 |

**Lecture du score.**

- **18 à 20** : tu es prêt pour l'atlas.
- **14 à 17** : relis les chapitres des points manqués, puis refais seulement
  ces parties.
- **Moins de 14** : refais C02 en suivant les étapes dans l'ordre, sans copier
  `src/`.

### 6.5 Corrigé

Le corrigé complet est **ce dossier**. Il se lance avec :

```bash
cp .env.example .env
npm ci
npm run db:start          # ou docker compose up -d db
npm run migration:run
npm run seed
npm run start:dev
```

Les réponses sont dans :

| Sujet | Fichier |
|---|---|
| Squelette et configuration | `package.json`, `src/config/` |
| Entités et relations | `src/base-de-donnees/entites/` |
| Migrations | `migrations/` |
| Inscription et Argon2id | `src/utilisateurs/` |
| Session et cookies | `src/auth/` |
| Droits et propriété | `src/auth/garde-roles.ts`, `src/liens/liens.service.ts` |
| Module liens | `src/liens/` |
| Recherche et index | `src/liens/infrastructure/depot-lien.typeorm.ts`, migration `0006` |
| Statistiques | `src/statistiques/` |
| Docker et sondes | `Dockerfile`, `docker/`, `src/sante/` |
| Tests | `src/**/*.spec.ts`, `test/` |

Exemple de vérification manuelle :

```bash
# Créer un compte
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{"email":"camille@exemple.test","nom":"Camille","mot_de_passe":"un-mot-de-passe-solide-2026"}'

# Se connecter et garder le cookie
curl -s -c /tmp/cookies.txt -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"camille@exemple.test","mot_de_passe":"un-mot-de-passe-solide-2026"}'

# Créer un lien
curl -s -b /tmp/cookies.txt -X POST http://localhost:3000/liens \
  -H 'Content-Type: application/json' \
  -d '{"url_originale":"https://example.com/article","code":"monlien1","etiquettes":["equipe"]}'

# Rediriger
curl -sI http://localhost:3000/monlien1
```

### 6.6 Vérification

```bash
npm run lint
npm run build
npm run typecheck
npm test
npm run test:cov
```

Résultats réels de ce dossier, le 7 décembre 2026, avec Node 24.22.1 :

```text
npm ci              : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint        : OK, aucun avertissement
npm run build       : OK (application et migrations compilées)
npm run typecheck   : OK
npm test            : 37 fichiers / 250 tests unitaires
                      3 fichiers / 23 tests d'intégration
                      3 fichiers / 34 tests e2e
npm run test:cov    : 100 % statements (401/401)
                      92,47 % branches (209/226)
                      100 % functions (118/118)
                      100 % lines (398/398)
npm run migration:run:prod : 6 migrations trouvées, 6 appliquées
                              (PostgreSQL 18.7 jetable)
```

**Docker n'est pas disponible dans cet environnement.** `docker build` et
`docker compose up` restent à rejouer sur une machine équipée ; aucune sortie
Docker n'est inventée. Les tests d'intégration et e2e utilisent un PostgreSQL
18.7 jetable sur le port `55432`.

### 6.7 Ce que l'exercice apprend

Réaliser une API ne consiste pas à empiler des chapitres. Il faut choisir un
ordre, garder les décisions, vérifier chaque couche et savoir ce qui reste non
testé. C'est exactement le travail demandé par l'atlas.

## 7. Pour aller plus loin

- **Relations | TypeORM** — <https://typeorm.io/docs/relations/relations> —
  options des relations, `@JoinColumn`, `@JoinTable` et `eager`.
- **PostgreSQL: Documentation: 18: Chapter 11. Indexes** —
  <https://www.postgresql.org/docs/18/indexes.html> — types d'index, index
  partiels et index sur expressions.
- **Multi-stage builds** — <https://docs.docker.com/build/building/multi-stage/>
  — séparer construction et exécution, et ne copier que l'artefact utile.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Les six migrations sont appliquées et `synchronize: false` reste vrai.
- [ ] `npm run build` compile `dist/` et `dist/migrations/`.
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
- [ ] `npm run test:unit` passe (37 fichiers, 250 tests).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95` :
      statements 100 %, branches 92,47 %, functions 100 %, lines 100 %.
- [ ] `npm run test:integration` passe (3 fichiers, 23 tests).
- [ ] `npm run test:e2e` passe (3 fichiers, 34 tests).
- [ ] `npm test` passe (250 unitaires, 23 intégration, 34 e2e).
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais si tu rejoues le chapitre.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Les sources sont citées et libres.
- [ ] Les décisions validées de B05, B08, B09, B10, B11 et B12 sont conservées.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [C01 — TypeScript utile pour NestJS](../C01-typescript-pour-nestjs/GUIDE.md) · **Étape suivante :** [Guide du projet 01](../../projet-01/GUIDE.md)
<!-- parcours-nav-footer:end -->
