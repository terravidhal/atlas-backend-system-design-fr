# B07 — Tests d'intégration avec une vraie base

<!-- parcours-nav:start -->
> **Tu es ici : étape 32 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B07.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B06 terminé ·
> **Livrable** : une suite de tests d'intégration qui démarre un vrai
> PostgreSQL, applique les migrations, isole chaque test et prouve les parcours
> d'inscription, de connexion, de limitation et de déconnexion, ainsi que les
> erreurs RFC 9457.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre un test unitaire, un test d'intégration et
      un test e2e ;
- [ ] démarrer un PostgreSQL jetable sans Docker ;
- [ ] appliquer les migrations avant les tests, avec `synchronize: false` ;
- [ ] isoler les données de chaque test avec `TRUNCATE ... RESTART IDENTITY` ;
- [ ] écrire une fabrique de données qui respecte les vraies règles métier ;
- [ ] tester une route HTTP contre une vraie base, sans doublure ;
- [ ] vérifier une erreur `application/problem+json` conforme à la RFC 9457 ;
- [ ] distinguer un test qui passe seul d'un test qui passe en suite ;
- [ ] lire une suite où l'ordre des tests n'a plus d'importance ;
- [ ] rejouer `npm run test:integration` et `npm test` sans Docker.

**Pourquoi ce chapitre existe.** B06 a prouvé les règles isolément : services,
gardes, pipes, intercepteurs et filtre, avec des doublures et sans base de
données. Mais un faux dépôt ne prouve pas qu'une migration crée la bonne
contrainte, qu'un adaptateur TypeORM envoie la bonne requête ou qu'un
`ON DELETE CASCADE` supprime réellement les sessions d'un compte. B07 branche le
code réel sur un vrai PostgreSQL et vérifie ce que les doublures ne peuvent pas
voir.

```mermaid
flowchart LR
    B05["B05<br/>authentification<br/>session, garde, cookie"] --> B06["B06<br/>tests unitaires<br/>doublures, couverture"]
    B06 --> B07["B07<br/>tests d'intégration<br/>vraie base, isolation"]
    B07 --> B08["B08<br/>configuration<br/>par environnement"]
```

**Ce que l'on ne fait pas encore.** On n'ajoute aucune route, on ne change pas
le comportement de l'API et on n'ajoute aucune dépendance. On ne remplace pas
les tests unitaires de B06 : ils restent la boucle rapide. On ne teste pas
Argon2id, SHA-256, Express ou le conteneur Nest à la place de leurs auteurs. On
ne fait pas de test de charge, et on ne prépare pas encore le déploiement de
B12.

**Décisions validées le 6 décembre 2026, conservées sans changement.** B07 ne
touche à aucune de ces décisions :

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
`test/integration/support/contexte.ts`, `support/fabriques.ts`, et les cinq
fichiers `*.integration-spec.ts` méritent une lecture ligne par ligne.

## 2. Arborescence

```text
B07-tests-integration/
  src/                                     code de B06, inchangé
    auth/
      auth.controller.ts                   routes de session
      auth.service.ts                      connexion, déconnexion, validation
      garde-session.ts                     garde des routes protégées
    base-de-donnees/
      entites/                             utilisateur, matériel, emprunt,
                                           session, tentative
    catalogue/                             routes et dépôt des matériels
    config/
      application.ts                       pipes, intercepteurs, filtre
      database.config.ts                   DATABASE_URL, entités, migrations
      data-source.ts                       DataSource de la CLI et du seed
    utilisateurs/                          création et lecture des comptes
  test/
    auth.e2e-spec.ts                       e2e de B05, inchangé
    base-de-donnees.e2e-spec.ts            e2e de B02 et B04, inchangé
    utilisateurs.e2e-spec.ts               e2e de B03 et B04, inchangé
    support/base-de-test.ts                démarre PostgreSQL et applique
                                           les migrations
    integration/
      support/contexte.ts                  NOUVEAU : application + nettoyage
      support/fabriques.ts                 NOUVEAU : utilisateurs, matériels,
                                           emprunts
      support/http.ts                      NOUVEAU : lecture du cookie
      inscription.integration-spec.ts      NOUVEAU : inscription, hash,
                                           unicité, RFC 9457
      connexion.integration-spec.ts        NOUVEAU : connexion, session,
                                           déconnexion
      limite-essais.integration-spec.ts    NOUVEAU : 5 échecs, 429, fenêtre
      erreurs-rfc9457.integration-spec.ts  NOUVEAU : 400, 401, 404, 409
      catalogue-et-schema.integration-spec.ts  NOUVEAU : migrations,
                                           pagination, contraintes, cascade
  migrations/                              migrations de B02 à B05
  docs/
    06-authentification.md                 notes de B05
    07-tests-unitaires.md                  notes de B06
    08-tests-integration.md                NOUVEAU : périmètres, isolation,
                                           fabriques
    adr/0002-sessions-serveur.md           décision de B05
  scripts/postgres-embedded.mjs            option sans Docker
  docker-compose.yml                       option avec Docker
  openapi.yaml                             contrat d'API du projet B
  vitest.config.ts                         tests unitaires et couverture
  vitest.config.integration.ts             NOUVEAU : tests d'intégration
  vitest.config.e2e.ts                     tests e2e, un fichier à la fois
  package.json                             versions exactes et scripts
  package-lock.json                        verrou des dépendances
  tsconfig.json                            configuration TypeScript
  README.md                                démarrage rapide
  GUIDE.md                                 ce cours
  LICENSE                                  licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B06. Le code
de production est identique : B07 est un chapitre de tests.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B06**. Si tu ne l'as pas, copie le dossier
`B06-tests-unitaires` sous le nom `B07-tests-integration`, sans `node_modules`,
`dist`, `coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape. Si tu suis le dossier tel quel,
passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B06 | tout le dossier | `npm ci && npm run test:unit` | `chore(b7): initialize chapter from b6` |
| 2 | Poser le contexte et le nettoyage | `vitest.config.integration.ts`, `test/integration/support/contexte.ts`, `package.json` | `npm run test:integration` | `test(b7): add integration context and cleanup` |
| 3 | Ajouter les fabriques et les aides HTTP | `support/fabriques.ts`, `support/http.ts` | `npm run typecheck` | `test(b7): add data factories and http helpers` |
| 4 | Couvrir inscription et connexion | `inscription.integration-spec.ts`, `connexion.integration-spec.ts` | `npm run test:integration` | `test(b7): cover registration and login journeys` |
| 5 | Couvrir la limite et les erreurs | `limite-essais.integration-spec.ts`, `erreurs-rfc9457.integration-spec.ts` | `npm run test:integration` | `test(b7): cover attempt limit and rfc 9457 errors` |
| 6 | Couvrir le catalogue et le schéma | `catalogue-et-schema.integration-spec.ts` | `npm run test:integration` | `test(b7): cover catalogue and schema constraints` |
| 7 | Écrire la documentation | `docs/08-*`, `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(b7): add integration testing chapter guide` |
| 8 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b7 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B06

**But.** Obtenir un projet identique à la fin de B06, avec ses 126 tests
unitaires, ses 28 tests e2e et sa couverture.

**Commande.**

```bash
npm ci
npm run test:unit
```

**Ce qui change.** Aucune dépendance nouvelle. Le `package.json` change seulement
de nom et de description. Le code de production reste celui de B06.

**Vérification.** Les 20 fichiers et 126 tests unitaires de B06 passent.

**Commit.**

```bash
git add B07-tests-integration
git commit -m "chore(b7): initialize chapter from b6"
```

#### Étape 2 — Poser le contexte et le nettoyage

**But.** Démarrer PostgreSQL et l'application Nest une fois par fichier, puis
vider les tables avant chaque test.

**Ce qui change.**

- `vitest.config.integration.ts` : inclut `test/integration/**/*.integration-spec.ts`,
  exécute un fichier à la fois et laisse 120 secondes aux hooks ;
- `test/integration/support/contexte.ts` : `demarrerIntegration()` et
  `nettoyerBase()` ;
- `package.json` : ajoute `test:integration` et branche `npm test` sur les trois
  suites.

**Vérification.**

```bash
npm run test:integration
```

À ce stade, la suite ne contient encore aucun test : Vitest le signale sans
échouer. Le vrai contrôle arrive à l'étape 4.

**Commit.**

```bash
git add B07-tests-integration
git commit -m "test(b7): add integration context and cleanup"
```

#### Étape 3 — Ajouter les fabriques et les aides HTTP

**But.** Créer des données réelles sans repasser par HTTP, et lire un cookie de
session sans dupliquer le code dans cinq fichiers.

**Ce qui change.**

- `test/integration/support/fabriques.ts` : `creerUtilisateur`,
  `creerMateriel`, `creerEmprunt` ;
- `test/integration/support/http.ts` : `valeurCookie` et `enteteSetCookie`.

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add B07-tests-integration
git commit -m "test(b7): add data factories and http helpers"
```

#### Étape 4 — Couvrir inscription et connexion

**But.** Prouver les deux parcours qui manipulent le plus de code : l'inscription
et la connexion.

**Ce qui change.**

- `test/integration/inscription.integration-spec.ts` : création, normalisation,
  hash Argon2id, email déjà utilisé, corps invalide, doublon direct, lecture
  publique ;
- `test/integration/connexion.integration-spec.ts` : cookie, session en base,
  `/sessions/moi`, déconnexion, message générique, compte suspendu, session
  expirée, remise à zéro des échecs.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add B07-tests-integration
git commit -m "test(b7): cover registration and login journeys"
```

#### Étape 5 — Couvrir la limite et les erreurs

**But.** Prouver la limitation à cinq essais et la forme unique des erreurs.

**Ce qui change.**

- `test/integration/limite-essais.integration-spec.ts` : cinq échecs, sixième
  `429`, `retry_after_secondes`, fenêtre de quinze minutes ;
- `test/integration/erreurs-rfc9457.integration-spec.ts` : `400`, `401`, `404`,
  `409` et route inconnue, avec `application/problem+json`.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add B07-tests-integration
git commit -m "test(b7): cover attempt limit and rfc 9457 errors"
```

#### Étape 6 — Couvrir le catalogue et le schéma

**But.** Prouver les migrations, la pagination SQL, les matériels masqués, la
contrainte de chevauchement et le `ON DELETE CASCADE`.

**Ce qui change.** Ajout de
`test/integration/catalogue-et-schema.integration-spec.ts`.

**Vérification.**

```bash
npm run test:integration
```

**Commit.**

```bash
git add B07-tests-integration
git commit -m "test(b7): cover catalogue and schema constraints"
```

#### Étape 7 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit de
test d'intégration.

**Ce qui change.** Création de `docs/08-tests-integration.md` ; mise à jour de
`README.md` et `GUIDE.md`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B07-tests-integration
git commit -m "docs(b7): add integration testing chapter guide"
```

#### Étape 8 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B07 comme disponible ;
`docs/VERSIONS.md` note la vérification de B07.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b7 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'un test d'intégration

```mermaid
sequenceDiagram
    autonumber
    participant V as Vitest
    participant S as Support
    participant P as PostgreSQL
    participant A as Application Nest
    participant C as Client Supertest

    V->>S: beforeAll()
    S->>P: démarrer + runMigrations()
    S->>A: compiler AppModule + init()
    V->>S: beforeEach()
    S->>P: TRUNCATE ... RESTART IDENTITY
    V->>C: lancer le test
    C->>A: requête HTTP réelle
    A->>P: requêtes SQL réelles
    A-->>C: réponse HTTP
    V->>S: afterAll()
    S->>A: close()
    S->>P: stop() + supprimer le dossier
```

Un test d'intégration ne remplace pas le framework : il le fait tourner. Le
client Supertest envoie une vraie requête au serveur Nest, les pipes et les
gardes réels s'exécutent, et les adaptateurs TypeORM parlent au PostgreSQL
réel.

### `test/support/base-de-test.ts`

**Rôle.** Démarrer PostgreSQL, créer la base de test et appliquer les
migrations.

**Les lignes importantes.**

1. `rm(DOSSIER, ...)` laisse une base propre à chaque exécution.
2. `new EmbeddedPostgres(...)` fixe le dossier, l'utilisateur, le mot de passe
   de développement et le port `55432`.
3. `initialise()`, `start()` et `createDatabase()` préparent un serveur réel.
4. `runMigrations()` applique les quatre migrations versionnées.
5. `process.env.DATABASE_URL` est posé avant que Nest ne compile `AppModule`.

**À retenir.** Le schéma vient des migrations, pas de `synchronize`. Un test
d'intégration vérifie donc le même schéma qu'un déploiement.

**Piège.** Si tu oublies `runMigrations()`, les tables n'existent pas et le
premier test échoue sur `relation "utilisateur" does not exist`.

### `test/integration/support/contexte.ts`

**Rôle.** Ouvrir l'application Nest et fournir le nettoyage par test.

**Les lignes importantes.**

1. `demarrerIntegration()` réutilise `demarrerBaseDeTest()`.
2. `Test.createTestingModule({ imports: [AppModule] })` charge le vrai module
   racine, donc les vrais services et les vrais adaptateurs.
3. `configurerApplication(app)` branche les mêmes pipes, intercepteurs et filtre
   que `main.ts`.
4. `fermer()` ferme d'abord Nest, puis la base, pour ne pas laisser de connexion
   ouverte.
5. `nettoyerBase()` exécute un `TRUNCATE` sur les cinq tables métier.
6. `RESTART IDENTITY` remet les identifiants à 1 ; `CASCADE` gère les clés
   étrangères.

**À retenir.** Un test d'intégration doit utiliser la même configuration que
l'application. Une copie de la configuration dans le test finit toujours par
diverger.

**Piège.** `TRUNCATE` sans `CASCADE` échoue dès qu'une table référence une autre
table non listée. On liste toutes les tables métier et on garde `CASCADE` comme
filet de sécurité.

### `test/integration/support/fabriques.ts`

**Rôle.** Créer des utilisateurs, des matériels et des emprunts avec de vraies
valeurs.

**Les lignes importantes.**

1. `creerUtilisateur` normalise l'email comme le fait l'inscription.
2. Le mot de passe est haché par `hacherMotDePasse`, donc les comptes créés par
   une fabrique peuvent réellement se connecter.
3. `creerMateriel` convertit l'identifiant en chaîne pour le `bigint`.
4. `creerEmprunt` donne des dates par défaut lisibles et laisse le test décider
   du statut.
5. Aucune fabrique ne suppose qu'une autre ligne existe, sauf quand le test
   passe explicitement `proprietaireId`.

**À retenir.** Une fabrique sert à préparer le décor ; la route HTTP sert à
prouver le parcours. Si l'inscription passe par une fabrique, l'inscription
n'est plus testée.

**Piège.** Une fabrique qui utilise un faux hash rend les tests de connexion
impossibles. Utilise le vrai hacheur, même si c'est un peu plus lent.

### `test/integration/support/http.ts`

**Rôle.** Extraire le cookie de session d'une réponse Supertest.

**Les lignes importantes.**

1. `set-cookie` peut être une chaîne ou un tableau : on prend le premier
   élément.
2. On garde seulement la paire `session=...`, ce qu'un navigateur renverrait.
3. Une réponse sans cookie lève une erreur claire au lieu de renvoyer
   `undefined`.

**À retenir.** Un client HTTP de test doit renvoyer le cookie comme un vrai
client, pas comme une chaîne d'en-tête complète.

**Piège.** Renvoyer tout l'en-tête `Set-Cookie` avec ses attributs ne ressemble
pas à ce qu'un navigateur envoie dans `Cookie`.

### `test/integration/inscription.integration-spec.ts`

**Rôle.** Prouver l'inscription contre PostgreSQL.

**Les lignes importantes.**

1. `beforeAll` démarre le contexte, `beforeEach` vide la base.
2. Le premier test envoie des espaces et des majuscules : la réponse et la base
   montrent la normalisation.
3. La ligne en base contient un hash `$argon2id$` vérifiable, jamais le mot de
   passe.
4. Un email déjà pris, écrit avec une autre casse, donne `409`.
5. Le corps invalide donne `400` avec `application/problem+json` et la liste
   `erreurs`.
6. Un `INSERT` direct avec une autre casse prouve l'index fonctionnel
   `utilisateur_email_normalise_cle`.
7. La lecture publique ne laisse sortir ni `motDePasseHash` ni `$argon2id$`.

**À retenir.** Un test d'intégration vérifie à la fois la réponse HTTP et l'état
réel de la base. L'un sans l'autre ne prouve pas le parcours.

**Piège.** Comparer seulement `reponse.status` laisse passer une réponse qui ne
respecte pas le contrat. On vérifie aussi le corps et la ligne SQL.

### `test/integration/connexion.integration-spec.ts`

**Rôle.** Prouver le parcours complet et le stockage de la session.

**Les lignes importantes.**

1. Le parcours crée le compte par HTTP, puis se connecte par HTTP.
2. Le cookie contient `HttpOnly`, `SameSite=Lax` et `Path=/`.
3. Le jeton n'apparaît jamais dans le corps.
4. La base contient une seule ligne de session, et `jeton_hash` vaut exactement
   le SHA-256 du jeton.
5. L'expiration est supérieure à sept heures et inférieure à huit heures et une
   minute : on vérifie la décision de B05 sans dépendre de la milliseconde.
6. La déconnexion supprime la ligne ; l'ancien cookie est refusé.
7. Un email inconnu et un mauvais mot de passe donnent le même corps.
8. Les échecs sont stockés par empreinte, jamais avec l'email en clair.
9. Une session expirée est supprimée au passage.
10. Une connexion réussie efface les échecs précédents.

**À retenir.** On vérifie l'état après chaque étape : session créée, session
supprimée, échecs comptés, échecs effacés.

**Piège.** Chercher le jeton en clair dans la base échoue toujours : seule
l'empreinte SHA-256 est stockée.

### `test/integration/limite-essais.integration-spec.ts`

**Rôle.** Prouver la fenêtre de limitation avec la vraie table
`tentative_connexion`.

**Les lignes importantes.**

1. Cinq mauvais mots de passe donnent cinq `401`.
2. Le sixième essai donne `429`, `Trop de tentatives` et
   `retry_after_secondes: 900`.
3. Même le bon mot de passe attend la fin de la fenêtre.
4. Le sixième essai est refusé **avant** d'être enregistré : il reste cinq
   lignes.
5. Un ancien échec, inséré avec `now() - interval '20 minutes'`, ne compte pas.
6. La clé de comptage est l'empreinte SHA-256 de l'email normalisé.

**À retenir.** Un seuil se teste à la frontière exacte : cinq échecs passent,
le sixième bloque.

**Piège.** Compter tous les échecs depuis toujours bloquerait un compte pour une
faute ancienne. La fenêtre fait partie de la règle.

### `test/integration/erreurs-rfc9457.integration-spec.ts`

**Rôle.** Prouver que toutes les erreurs sortent avec la même forme.

**Les lignes importantes.**

1. `attendreProbleme()` vérifie le statut, le type de contenu et les cinq champs
   de la RFC 9457.
2. Une pagination invalide donne `400` et un tableau `erreurs`.
3. Une route protégée sans cookie donne `401` avec un message neutre.
4. Un matériel absent donne `404` avec `instance`.
5. Une route inconnue donne aussi `404`, sans fuite de pile d'appel.
6. Un email déjà utilisé donne `409` avec un `type` dédié.

**À retenir.** Le filtre d'erreurs est un contrat public : on le vérifie en HTTP,
pas seulement en unitaire.

**Piège.** Comparer toute la réponse casse au premier champ ajouté. On vérifie
les champs qui portent le contrat.

### `test/integration/catalogue-et-schema.integration-spec.ts`

**Rôle.** Prouver les migrations, les requêtes SQL et les contraintes.

**Les lignes importantes.**

1. `showMigrations()` vaut `false` : toutes les migrations sont appliquées.
2. La table `migrations` contient quatre lignes ; l'extension `btree_gist`
   existe.
3. Trois matériels visibles et un masqué donnent une pagination `total: 3`.
4. `page=2&taille=2` donne un élément et `nombre_pages: 2`.
5. Un matériel masqué donne `404`.
6. Deux emprunts actifs qui se chevauchent sont refusés par
   `pas_de_chevauchement`.
7. Un emprunt annulé ne bloque pas un nouvel emprunt actif.
8. Supprimer un utilisateur supprime ses sessions par `ON DELETE CASCADE`.

**À retenir.** Certaines règles ne vivent que dans PostgreSQL. Un test
d'intégration est le seul endroit où on peut les prouver.

**Piège.** Tester la contrainte avec deux emprunts qui ne se chevauchent pas ne
prouve rien. Il faut choisir des dates qui se recouvrent réellement.

### `vitest.config.integration.ts`

**Rôle.** Configurer la suite d'intégration.

**Les lignes importantes.**

1. `include` ne garde que `test/integration/**/*.integration-spec.ts`.
2. `fileParallelism: false` empêche deux fichiers de se disputer le port
   `55432`.
3. `testTimeout` et `hookTimeout` valent 120 000 ms, parce que PostgreSQL met
   plusieurs secondes à démarrer.

**À retenir.** Une suite d'intégration a besoin de plus de temps qu'une suite
unitaire, mais elle ne doit pas masquer une vraie panne en attendant
indéfiniment.

**Piège.** Laisser deux fichiers tourner en parallèle sur le même dossier
`.pgdata-test` produit des erreurs de port ou de dossier déjà supprimé.

### `docs/08-tests-integration.md`

**Rôle.** Approfondir les notions : périmètres, migrations, isolation,
fabriques, `TRUNCATE`, erreurs.

**Les lignes importantes.**

1. Le tableau des trois types de tests sépare clairement unitaire,
   intégration et e2e.
2. La section 4 compare la transaction par test et le `TRUNCATE`.
3. La section 5 donne les règles des fabriques.
4. La section 8 liste les erreurs réellement rencontrées.
5. Les sources sont toutes officielles ou libres.

**À retenir.** Le choix du `TRUNCATE` vient d'une contrainte technique : le pool
de connexions de l'application n'est pas celui du test, donc une transaction
ouverte par le test ne verrait pas les requêtes de l'application.

**Piège.** Croire qu'un `ROLLBACK` de test isole toujours : cela dépend de qui
possède la connexion.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `EADDRINUSE` sur `55432` | une autre suite e2e tourne encore | arrêter l'autre exécution, puis relancer |
| `relation "utilisateur" does not exist` | migrations non appliquées | appeler `runMigrations()` dans le support |
| Un test passe seul mais échoue en suite | donnée non nettoyée | vérifier `beforeEach` et la liste des tables |
| Les identifiants changent d'un test à l'autre | `RESTART IDENTITY` absent | l'ajouter au `TRUNCATE` |
| `TRUNCATE` échoue sur une clé étrangère | table oubliée ou `CASCADE` absent | lister toutes les tables métier, garder `CASCADE` |
| Le cookie n'est pas trouvé | `set-cookie` est un tableau | lire le premier élément, puis garder `session=...` |
| Le jeton en clair n'est pas en base | c'est volontaire | vérifier l'empreinte SHA-256, pas le jeton |
| Un `429` arrive trop tôt | la base n'a pas été vidée | vérifier `beforeEach` et la table `tentative_connexion` |
| Un `409` arrive au lieu d'un `400` | le corps est valide mais l'email existe | vérifier que le test a bien vidé la base |
| `showMigrations()` renvoie `true` | une migration manque | lire la sortie de `runMigrations()` |
| Le test reste bloqué | PostgreSQL n'a pas démarré | regarder les logs, supprimer `.pgdata-test`, relancer |
| Le test échoue sur une date | dépendance à l'heure courante | comparer une fenêtre, pas une valeur exacte |

### Vider la base au bon endroit

```ts
beforeEach(async () => {
  await nettoyerBase(contexte.base);
});
```

Si tu mets le nettoyage dans `beforeAll`, les données du premier test restent
pour le deuxième. Si tu le mets dans `afterEach`, le premier test de la suite
peut hériter d'un état laissé par une exécution précédente. `beforeEach` est le
choix le plus simple et le plus robuste.

### Un `TRUNCATE` incomplet

```sql
TRUNCATE TABLE utilisateur RESTART IDENTITY;
```

Cette commande échoue si `materiel` ou `emprunt` référence `utilisateur`.
`CASCADE` inclut les tables dépendantes, mais on préfère lister toutes les
tables métier pour rendre le nettoyage explicite :

```sql
TRUNCATE TABLE
  emprunt,
  materiel,
  session_utilisateur,
  tentative_connexion,
  utilisateur
RESTART IDENTITY CASCADE;
```

### Un test qui dépend de l'ordre

```ts
it('crée un compte', async () => {
  await request(app.getHttpServer()).post('/utilisateurs').send({ ... });
});

it('refuse le même email', async () => {
  // Suppose que le test précédent a créé le compte : fragile.
});
```

Avec `beforeEach`, le second test ne voit pas le compte du premier. Il doit le
créer lui-même. C'est plus long à écrire, mais le test peut être lancé seul et
dans n'importe quel ordre.

### Un cookie comparé au mauvais endroit

```ts
// Fragile : l'en-tête complet contient les attributs.
expect(reponse.headers['set-cookie']).toBe('session=...');

// Robuste : on garde la paire envoyée par un navigateur.
const cookie = valeurCookie(reponse);
expect(cookie.startsWith('session=')).toBe(true);
```

## 6. Exercice corrigé

### Énoncé

Ajoute un test d'intégration qui prouve que **deux sessions du même compte sont
indépendantes** :

1. crée un compte par la fabrique ;
2. ouvre deux sessions avec `POST /sessions` ;
3. déconnecte la première avec `DELETE /sessions` ;
4. vérifie que la seconde fonctionne encore sur `GET /sessions/moi` ;
5. vérifie qu'il reste exactement une ligne dans `session_utilisateur`.

```text
test/integration/connexion.integration-spec.ts
```

### Contraintes

- [ ] aucune modification du code de production ;
- [ ] deux connexions réellement distinctes, donc deux cookies différents ;
- [ ] la première déconnexion ne touche pas la seconde ;
- [ ] la base contient une seule session à la fin ;
- [ ] `npm run test:integration` passe.

### Indice

Deux appels à `POST /sessions` créent deux lignes et deux jetons différents.
`DELETE /sessions` ne supprime que l'empreinte du jeton envoyé dans le cookie.

### Correction

```ts
// test/integration/connexion.integration-spec.ts
it('garde la seconde session quand la première se déconnecte', async () => {
  // Arrange
  await creerUtilisateur(contexte.base.dataSource, {
    email: 'deux-sessions@exemple.test',
  });

  const premiere = await request(contexte.app.getHttpServer())
    .post('/sessions')
    .send({
      email: 'deux-sessions@exemple.test',
      mot_de_passe: MOT_DE_PASSE_FABRIQUE,
    });
  const seconde = await request(contexte.app.getHttpServer())
    .post('/sessions')
    .send({
      email: 'deux-sessions@exemple.test',
      mot_de_passe: MOT_DE_PASSE_FABRIQUE,
    });

  expect(premiere.status).toBe(201);
  expect(seconde.status).toBe(201);

  const cookiePremiere = valeurCookie(premiere);
  const cookieSeconde = valeurCookie(seconde);
  expect(cookiePremiere).not.toBe(cookieSeconde);

  // Act
  const deconnexion = await request(contexte.app.getHttpServer())
    .delete('/sessions')
    .set('Cookie', cookiePremiere);

  // Assert
  expect(deconnexion.status).toBe(204);

  const encoreLa = await request(contexte.app.getHttpServer())
    .get('/sessions/moi')
    .set('Cookie', cookieSeconde);
  expect(encoreLa.status).toBe(200);

  const sessions = contexte.base.dataSource.getRepository(SessionUtilisateur);
  await expect(sessions.count()).resolves.toBe(1);
});
```

### Vérification

```bash
npm run test:integration
```

Résultat attendu : les 23 tests existants passent, plus le nouveau test, soit
24 tests. La seconde session reste valide et la base ne contient qu'une ligne.

### Ce que l'exercice apprend

Une session n'est pas attachée au compte : c'est une ligne indépendante avec son
propre jeton. Fermer une session ne ferme pas les autres. Cette règle est
impossible à prouver avec un faux dépôt qui ne stocke qu'un seul jeton en
mémoire par utilisateur.

## 7. Pour aller plus loin

- **NestJS — Testing** — <https://docs.nestjs.com/fundamentals/testing> — le
  module de test, `createNestApplication()`, Supertest et la différence avec les
  tests unitaires.
- **TypeORM — Migrations, Setup** — <https://typeorm.io/docs/migrations/setup/>
  — `synchronize: false`, le dossier de migrations et `migrationsRun`.
- **PostgreSQL 18 — TRUNCATE** —
  <https://www.postgresql.org/docs/18/sql-truncate.html> — `RESTART IDENTITY`,
  `CASCADE` et le verrou pris par le nettoyage.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run test:unit` passe sans base de données.
- [ ] `npm run test:cov` passe et respecte les seuils `95 / 90 / 95 / 95`.
- [ ] `npm run test:integration` passe avec un PostgreSQL réel.
- [ ] `npm test` passe (unitaires, intégration et e2e).
- [ ] `npm run lint` passe.
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque fichier de test repart d'une base vide.
- [ ] Les migrations sont appliquées par `runMigrations()`.
- [ ] Les parcours inscription, connexion, limitation et déconnexion sont
      couverts.
- [ ] Les erreurs `400`, `401`, `404`, `409` et `429` sont vérifiées au format
      RFC 9457.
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

**Étape précédente :** [B06 — Tests unitaires approfondis](../B06-tests-unitaires/GUIDE.md) · **Étape suivante :** [B08 — Configuration par environnement](../B08-configuration/GUIDE.md)
<!-- parcours-nav-footer:end -->
