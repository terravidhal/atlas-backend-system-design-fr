# B06 — Tests unitaires approfondis

<!-- parcours-nav:start -->
> **Tu es ici : étape 31 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B06.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B05 terminé ·
> **Livrable** : des tests unitaires lisibles sur les services, gardes, pipes et
> intercepteurs, une couverture mesurée avec un seuil, et une suite complète
> toujours verte.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre test unitaire, test d'intégration et test
      e2e ;
- [ ] choisir une doublure adaptée : dummy, stub, spy, mock ou fake ;
- [ ] écrire un test lisible en trois temps Arrange / Act / Assert ;
- [ ] tester un service sans base de données ;
- [ ] tester une garde, un pipe, un intercepteur et un filtre d'erreurs ;
- [ ] couvrir les cas limites et les erreurs, pas seulement le chemin heureux ;
- [ ] lire un rapport de couverture et poser un seuil qui échoue si la
      couverture baisse ;
- [ ] dire ce qu'un test unitaire ne doit **pas** tester ;
- [ ] rejouer `npm run test:cov` et `npm test` sans Docker.

**Pourquoi ce chapitre existe.** B05 a livré 69 tests unitaires et 28 tests e2e.
Ils prouvent le parcours d'authentification, mais plusieurs règles restent
testées seulement de loin : le contrôleur qui pose le cookie, le `ValidationPipe`
réel, les branches d'erreur du filtre, le cookie vide, le compte supprimé entre
l'ouverture et la validation d'une session. B06 ne change pas l'API : il
approfondit les tests pour que ces règles soient prouvées **isolément**, vite et
sans base de données.

```mermaid
flowchart LR
    B05["B05<br/>authentification<br/>session, garde, cookie"] --> B06["B06<br/>tests unitaires<br/>doublures, cas limites<br/>couverture"]
    B06 --> B07["B07<br/>tests d'intégration<br/>vraie base"]
```

**Ce que l'on ne fait pas encore.** On n'ajoute pas de route, on ne change pas
le comportement de l'API et on n'ajoute aucune dépendance. On ne teste pas les
migrations ni les requêtes SQL : c'est B07. On ne remplace pas les tests e2e de
B05 : ils restent la preuve du parcours complet. On ne teste pas Argon2id,
SHA-256, Express ou le conteneur Nest à la place de leurs auteurs.

**Décisions validées le 6 décembre 2026, conservées sans changement.** B06 ne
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
`vitest.config.ts`, `auth.controller.spec.ts`, `garde-session.spec.ts`,
`validation.spec.ts` et `filtre-exceptions-http.spec.ts` méritent une lecture
ligne par ligne.

## 2. Arborescence

```text
B06-tests-unitaires/
  src/
    main.ts                             démarre Nest, inchangé depuis B05
    app.module.ts                       module racine, inchangé
    config/
      application.ts                    pipes, intercepteurs, filtre communs
      database.config.ts                lit DATABASE_URL, liste les entités
      database.config.spec.ts           tests de lecture de configuration
      validation.ts                     pipe de validation commun
      validation.spec.ts                NOUVEAU : teste le vrai ValidationPipe
    common/
      serialisation/
        utilisateur-reponse.ts          @Exclude / @Expose, jamais de hash
        utilisateur-reponse.spec.ts     prouve que le hash ne sort pas
      interception/
        enveloppe-reponse.interceptor.ts enveloppe { donnees, meta }
        enveloppe-reponse.interceptor.spec.ts  ENRICHI : URL d'origine, primitives
        temps-reponse.interceptor.ts     en-tête X-Reponse-Temps
        temps-reponse.interceptor.spec.ts ENRICHI : erreur de la suite
      filtres/
        filtre-exceptions-http.ts        format RFC 9457, y compris 429
        filtre-exceptions-http.spec.ts   ENRICHI : 429, 418, erreurs non Error
    base-de-donnees/
      base-de-donnees.module.ts         câblage TypeORM, non testé en unitaire
      entites/                          entités TypeORM, vérifiées par B07
    utilisateurs/
      utilisateurs.controller.ts        POST et GET /utilisateurs/:id
      utilisateurs.controller.spec.ts   NOUVEAU : forme publique, hash retiré
      utilisateurs.service.ts           création, unicité, lecture interne
      utilisateurs.service.spec.ts      ENRICHI : erreurs non SQL, profil absent
      dto/creer-utilisateur.dto.ts      corps attendu et validation
      dto/creer-utilisateur.dto.spec.ts ENRICHI : bornes, types, champs absents
      domain/                           contrats et types
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur SQL, vérifié en B07
        hacheur-argon2.ts               Argon2id, vérification, hash factice
        hacheur-argon2.spec.ts          ENRICHI : cache du hash factice
    auth/
      auth.controller.ts                POST /sessions, GET /sessions/moi,
                                        DELETE /sessions
      auth.controller.spec.ts           NOUVEAU : cookie, corps, session courante
      auth.service.ts                   connexion, déconnexion, validation
      auth.service.spec.ts              ENRICHI : seuil, compte absent, jeton vide
      garde-session.ts                  garde NestJS des routes protégées
      garde-session.spec.ts             ENRICHI : cookie vide, nom proche, panne
      auth.module.ts                    assemble le module
      dto/connexion.dto.ts              corps attendu à la connexion
      dto/connexion.dto.spec.ts         ENRICHI : types, bornes, absence
      domain/                           contrats session et tentatives
      infrastructure/
        depot-session.typeorm.ts        stockage SQL, vérifié en B07
        depot-tentative-connexion.typeorm.ts  comptage SQL, vérifié en B07
        generateur-jeton.ts             jeton 256 bits, SHA-256
        generateur-jeton.spec.ts        jetons et empreintes
        cookies.ts                      lecture et attributs du cookie
        cookies.spec.ts                 ENRICHI : parties mal formées, effacement
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.controller.spec.ts      NOUVEAU : mapping public, pagination
      catalogue.service.ts              pagination et 404
      catalogue.service.spec.ts         pagination et 404
      dto/pagination.dto.ts             page et taille validées
      dto/pagination.dto.spec.ts        défauts, conversion, bornes
      domain/                           contrats et types
      infrastructure/                   adaptateur SQL, vérifié en B07
    sante/
      sante.controller.ts               GET /sante
      sante.controller.spec.ts          NOUVEAU : route triviale
    seed/                               script réel, exclu de la couverture
  test/
    auth.e2e-spec.ts                    e2e de B05, inchangé
    base-de-donnees.e2e-spec.ts         e2e de B02 et B04, inchangé
    utilisateurs.e2e-spec.ts            e2e de B03 et B04, inchangé
    support/base-de-test.ts             démarre la base jetable
  docs/
    06-authentification.md              notes de B05
    07-tests-unitaires.md               NOUVEAU : doublures, AAA, couverture
    adr/0002-sessions-serveur.md        décision de B05
  migrations/                           migrations de B02 à B05
  scripts/postgres-embedded.mjs         option sans Docker
  docker-compose.yml                    option avec Docker
  openapi.yaml                          contrat d'API du projet B
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.e2e.ts                  tests e2e, exécutés un par un
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  tsconfig.json                         configuration TypeScript
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` ou `ENRICHI` sont les seuls changements par
rapport à B05. Le code de production est identique : B06 est un chapitre de tests.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B05**. Si tu ne l'as pas, copie le dossier
`B05-authentification` sous le nom `B06-tests-unitaires`, sans `node_modules`,
`dist`, `coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape. Si tu suis le dossier tel quel,
passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B05 | tout le dossier | `npm ci && npm run test:unit` | `chore(b6): initialize chapter from b5` |
| 2 | Poser la couverture et le seuil | `vitest.config.ts` | `npm run test:cov` | `test(b6): add coverage threshold` |
| 3 | Tester services et contrôleurs | specs `*.service`, `*.controller` | `npm run test:unit` | `test(b6): cover services and controllers` |
| 4 | Tester gardes, pipes, intercepteurs et filtre | specs `garde`, `validation`, `interception`, `filtres` | `npm run test:unit` | `test(b6): cover guards pipes and interceptors` |
| 5 | Couvrir les cas limites et les erreurs | specs `dto`, `cookies`, `auth.service` | `npm run test:cov` | `test(b6): cover edge cases and errors` |
| 6 | Écrire la documentation | `docs/07-*`, `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(b6): add unit testing chapter guide` |
| 7 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b6 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B05

**But.** Obtenir un projet identique à la fin de B05, avec ses 69 tests
unitaires et ses 28 tests e2e.

**Commande.**

```bash
npm ci
npm run test:unit
```

**Ce qui change.** Aucune dépendance nouvelle. Le `package.json` change seulement
de nom et de description. Le code de production reste celui de B05.

**Vérification.** Les 15 fichiers et 69 tests unitaires de B05 passent.

**Commit.**

```bash
git add B06-tests-unitaires
git commit -m "chore(b6): initialize chapter from b5"
```

#### Étape 2 — Poser la couverture et le seuil

**But.** Mesurer le code qui porte une règle, pas seulement les fichiers
importés par hasard, et refuser une baisse silencieuse.

**Ce qui change.** `vitest.config.ts` reçoit un bloc `coverage` :

- fournisseur `v8` ;
- `include: ['src/**/*.ts']` ;
- des exclusions justifiées : démarrage, câblage, entités, adaptateurs SQL,
  seed, types ;
- seuils `95 / 90 / 95 / 95` (statements / branches / functions / lines).

**Vérification.**

```bash
npm run test:cov
```

Le rapport s'affiche. À ce stade, les contrôleurs et le pipe ne sont pas encore
testés : le seuil peut échouer. C'est normal, les étapes suivantes ajoutent les
tests manquants.

**Commit.**

```bash
git add B06-tests-unitaires/vitest.config.ts
git commit -m "test(b6): add coverage threshold"
```

#### Étape 3 — Tester services et contrôleurs

**But.** Prouver les règles des services et le mapping des contrôleurs sans
base de données.

**Ce qui change.**

- `src/auth/auth.controller.spec.ts` : cookie, corps de connexion, session
  courante, erreur de câblage ;
- `src/utilisateurs/utilisateurs.controller.spec.ts` : forme publique et hash
  retiré ;
- `src/catalogue/catalogue.controller.spec.ts` : mapping public et pagination ;
- `src/sante/sante.controller.spec.ts` : route de santé ;
- enrichissement de `auth.service.spec.ts` et `utilisateurs.service.spec.ts`.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B06-tests-unitaires/src
git commit -m "test(b6): cover services and controllers"
```

#### Étape 4 — Tester gardes, pipes, intercepteurs et filtre

**But.** Couvrir les briques Nest qui s'exécutent autour du contrôleur.

**Ce qui change.**

- `src/auth/garde-session.spec.ts` : cookie absent, vide, mal formé, nom
  proche, panne du service ;
- `src/config/validation.spec.ts` : le vrai `ValidationPipe`, champ inconnu,
  email invalide, politique de mot de passe ;
- specs des deux intercepteurs : URL d'origine, valeur primitive, erreur de la
  suite ;
- `src/common/filtres/filtre-exceptions-http.spec.ts` : `429`, statut inconnu,
  tableau de validation, erreurs non `Error`.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B06-tests-unitaires/src
git commit -m "test(b6): cover guards pipes and interceptors"
```

#### Étape 5 — Couvrir les cas limites et les erreurs

**But.** Ajouter les bords qui font les vrais bugs : cinquième échec, email
normalisé, jeton vide, compte supprimé, empreinte illisible, bornes des DTO.

**Ce qui change.** Enrichissement de `auth.service.spec.ts`,
`connexion.dto.spec.ts`, `creer-utilisateur.dto.spec.ts`,
`cookies.spec.ts` et `hacheur-argon2.spec.ts`.

**Vérification.**

```bash
npm run test:cov
```

Les seuils doivent passer. Le résultat réel du dossier livré est détaillé dans
la section 4.

**Commit.**

```bash
git add B06-tests-unitaires/src
git commit -m "test(b6): cover edge cases and errors"
```

#### Étape 6 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit de
test unitaire.

**Ce qui change.** Création de `docs/07-tests-unitaires.md` ; mise à jour de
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
git add B06-tests-unitaires
git commit -m "docs(b6): add unit testing chapter guide"
```

#### Étape 7 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B06 comme disponible ;
`docs/VERSIONS.md` note la vérification de B06.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b6 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'un test unitaire

```mermaid
flowchart LR
    A["Arrange<br/>données + doublures"] --> B["Act<br/>un appel"] --> C["Assert<br/>résultat observable"]
    C --> D["Rapport<br/>couverture + seuil"]
```

Un test unitaire ne démarre pas l'application. Il instancie la classe testée,
lui donne des doublures, appelle une méthode, puis vérifie un résultat ou une
interaction.

### `vitest.config.ts`

**Rôle.** Configurer les tests unitaires et la couverture.

**Les lignes importantes.**

1. `include: ['src/**/*.spec.ts']` garde les tests à côté du code.
2. `coverage.provider: 'v8'` mesure le code réellement exécuté.
3. `coverage.include` force la mesure de tout le code logique, même non importé.
4. `coverage.exclude` écarte le démarrage, le câblage, les entités, les
   adaptateurs SQL, le seed et les types.
5. `thresholds` fixe `95 / 90 / 95 / 95`.

**À retenir.** Une exclusion doit être justifiée par un autre type de test, pas
par la difficulté.

**Piège.** Mettre `include: ['src/**/*.ts']` sans exclure les fichiers de
démarrage fait chuter la couverture pour du code qui n'a pas de règle unitaire.

### `src/auth/auth.controller.spec.ts`

**Rôle.** Prouver que le contrôleur pose le bon cookie, renvoie la bonne forme
et ne laisse jamais sortir le hash.

**Les lignes importantes.**

1. `creerReponse()` fabrique une fausse réponse Express avec `cookie` et
   `clearCookie`.
2. `creerAuth()` fabrique un mock d'`AuthService` avec `vi.fn()`.
3. Le test de connexion vérifie `utilisateur_id` et `expire_le`, jamais le
   jeton dans le corps.
4. Le test de session courante ajoute volontairement un `motDePasseHash` dans
   l'objet pour prouver que `UtilisateurReponse` le retire.
5. Le test de déconnexion vérifie l'appel au service puis l'effacement du
   cookie avec le même chemin.
6. Le test sans `sessionActive` prouve que le contrôleur échoue clairement si la
   garde est mal branchée.

**À retenir.** Un contrôleur se teste par ses effets observables : arguments
transmis au service, cookie posé, corps renvoyé.

**Piège.** Vérifier seulement le code HTTP ne prouve pas le cookie ni la forme
du corps. Ici, on vérifie les deux sans lancer HTTP.

### `src/auth/auth.service.spec.ts`

**Rôle.** Prouver les règles de connexion, de session et de limitation.

**Les lignes importantes.**

1. `DepotUtilisateurFake` est un **fake** : il stocke des utilisateurs et
   implémente le contrat réel.
2. `DepotSessionFake` et `DepotTentativeFake` gardent l'état en mémoire.
3. `HacheurFactice` remplace Argon2id par une règle déterministe.
4. Le test du quatrième échec vérifie la **frontière** : 4 échecs passent, le
   cinquième bloque.
5. Le test de l'email normalisé prouve que la clé de comptage utilise
   `camille@exemple.test`, pas la casse saisie.
6. Le test du jeton vide couvre le retour immédiat de `validerSession`.
7. Le test du compte supprimé prouve que la session est supprimée au passage.
8. Le test de déconnexion inconnue prouve que l'opération est idempotente.

**À retenir.** Un cas limite se teste à la frontière exacte, pas seulement loin
du seuil.

**Piège.** Tester avec un faux hacheur qui accepte tout ne prouve pas qu'un
mauvais mot de passe est refusé. Le fake doit garder une règle réaliste.

### `src/auth/garde-session.spec.ts`

**Rôle.** Prouver qu'une route protégée est refusée avant le contrôleur quand
le cookie manque ou que la session est invalide.

**Les lignes importantes.**

1. `contexte()` fabrique un `ExecutionContext` minimal.
2. `authAvec()` est un **stub** : une seule méthode, une réponse préparée.
3. Le cookie absent ne doit **pas** appeler `validerSession`.
4. Le cookie vide et le cookie mal formé ne doivent pas non plus l'appeler.
5. Un cookie dont le nom ressemble à `session_id` ne doit pas être confondu.
6. Une panne du service remonte telle quelle : la garde ne l'avale pas.
7. Quand tout est valide, la session est posée sur la requête et la garde
   renvoie `true`.

**À retenir.** Une garde doit refuser tôt : moins de travail et moins de surface
d'attaque.

**Piège.** Une garde qui lit seulement la présence du cookie laisse passer un
jeton inventé. Le test vérifie que la validation réelle est appelée.

### `src/config/validation.spec.ts`

**Rôle.** Tester le vrai `ValidationPipe` de l'application, pas une copie de sa
configuration.

**Les lignes importantes.**

1. `ArgumentMetadata` décrit un corps avec `metatype: ConnexionDto`.
2. Un corps valide ressort en instance de DTO, avec l'email normalisé.
3. `forbidNonWhitelisted` transforme un champ inconnu en `400`.
4. Un email invalide est refusé avant le service.
5. Le DTO de création impose 12 caractères ; le DTO de connexion non.
6. Un corps sans métatype de classe traverse le pipe sans validation.

**À retenir.** Tester le pipe réel évite qu'un test accepte une entrée que
l'application refuse.

**Piège.** Tester seulement `class-validator` ne prouve pas la configuration
`whitelist`, `forbidNonWhitelisted` et `transform`.

### `src/common/interception/enveloppe-reponse.interceptor.spec.ts`

**Rôle.** Prouver que toute réponse réussie est enveloppée dans `donnees` avec
les métadonnées.

**Les lignes importantes.**

1. `suite()` fabrique un `CallHandler` avec `of(valeur)`.
2. Le contenu est placé dans `donnees` sans être modifié.
3. `meta.chemin` préfère `originalUrl` quand un préfixe est monté.
4. `meta.horodatage` respecte le format ISO 8601.
5. Une valeur primitive est enveloppée comme les autres.

**À retenir.** Un intercepteur se teste avec un flux RxJS minimal, sans HTTP.

**Piège.** Oublier `originalUrl` donne un chemin sans préfixe dans les
métadonnées.

### `src/common/interception/temps-reponse.interceptor.spec.ts`

**Rôle.** Prouver l'en-tête `X-Reponse-Temps` et le passage du corps.

**Les lignes importantes.**

1. La fausse réponse capture `setHeader`.
2. Le corps traverse l'intercepteur sans changement.
3. Le format de durée est `nombre ms`.
4. Si la suite échoue, aucun en-tête n'est posé et l'erreur remonte.

**À retenir.** Un intercepteur ne doit pas transformer une erreur en succès.

**Piège.** Poser l'en-tête dans le `map` signifie qu'il n'est posé que sur le
chemin heureux. C'est le comportement attendu ici, et le test le documente.

### `src/common/filtres/filtre-exceptions-http.spec.ts`

**Rôle.** Prouver que toutes les erreurs sortent au format RFC 9457.

**Les lignes importantes.**

1. `creerHote()` capture `status`, `type` et `json`.
2. Un `429` garde `retry_after_secondes`.
3. Un message texte devient `detail`.
4. Un problème partiel est complété, pas écrasé.
5. Un tableau de validation va dans `erreurs`.
6. Un statut inconnu reçoit le titre générique `Erreur HTTP`.
7. `originalUrl` manquant retombe sur `url`, puis sur une chaîne vide.
8. Une erreur qui n'est pas un objet `Error` est journalisée sans planter.
9. Une erreur inconnue devient un `500` neutre, sans fuite technique.

**À retenir.** Le filtre est le point unique où la forme d'erreur est décidée :
il mérite des tests de branches.

**Piège.** Tester seulement un `404` laisse les branches `429`, validation et
`500` sans preuve.

### `src/auth/infrastructure/cookies.spec.ts`

**Rôle.** Prouver la lecture d'un cookie et les attributs de sécurité.

**Les lignes importantes.**

1. Un cookie se trouve au milieu de plusieurs.
2. Un en-tête absent ou vide renvoie `null`.
3. Une partie sans `=` est ignorée.
4. Une valeur encodée est décodée.
5. Un `=` dans la valeur est conservé.
6. Les espaces autour du nom sont tolérés.
7. Le cookie est `HttpOnly`, `SameSite=Lax`, `Path=/`.
8. `Secure` suit `NODE_ENV`.
9. L'effacement garde le même chemin et n'ajoute pas d'expiration.

**À retenir.** Le chemin d'effacement doit être identique au chemin de pose.

**Piège.** Changer `NODE_ENV` dans un test sans le restaurer fausse les tests
suivants. Le fichier sauvegarde et restaure la valeur.

### `src/utilisateurs/utilisateurs.controller.spec.ts`

**Rôle.** Prouver que la réponse publique ne contient jamais le hash.

**Les lignes importantes.**

1. `creerService()` fabrique un mock de `UtilisateursService`.
2. `instanceToPlain` applique la sérialisation comme le ferait
   `ClassSerializerInterceptor`.
3. La création renvoie seulement les champs publics, avec `cree_le`.
4. La lecture reçoit un détail interne avec hash, mais le JSON ne le contient
   pas.
5. Le `404` du service remonte sans être transformé.

**À retenir.** La sérialisation est une barrière de sécurité : on la teste même
quand le service renvoie le hash.

**Piège.** Vérifier l'objet brut au lieu du JSON sérialisé peut laisser passer
une fuite.

### `src/utilisateurs/utilisateurs.service.spec.ts`

**Rôle.** Prouver la création, l'unicité et la lecture interne.

**Les lignes importantes.**

1. L'email et le nom sont normalisés avant l'enregistrement.
2. Le mot de passe en clair ne quitte jamais le service.
3. Un email existant est refusé **avant** le calcul du hash.
4. Une violation `23505` devient un `409`.
5. Une erreur textuelle ou `null` n'est pas transformée en conflit.
6. Un profil inconnu devient un `404`.
7. Le détail interne contient bien le hash : c'est la sérialisation qui le
   retire.

**À retenir.** Les erreurs de base se traduisent à la frontière du service, pas
dans le contrôleur.

**Piège.** Attraper toutes les erreurs et renvoyer `409` masque une vraie panne.

### `src/auth/dto/connexion.dto.spec.ts` et `creer-utilisateur.dto.spec.ts`

**Rôle.** Prouver les bornes et les transformations des DTO.

**Les lignes importantes.**

1. L'email est normalisé, le mot de passe ne l'est pas.
2. Un email invalide ou trop long est refusé.
3. Un mot de passe vide est refusé.
4. Un mot de passe d'un caractère est accepté à la connexion.
5. À la création, 12 caractères minimum sont exigés.
6. Un nom vide ou trop long est refusé.
7. Un champ non textuel est refusé.
8. Des champs obligatoires absents produisent une erreur par champ.

**À retenir.** Le DTO de connexion vérifie la présence, pas la politique de
création.

**Piège.** Imposer 12 caractères à la connexion empêcherait les comptes créés
avant un changement de politique de se connecter.

### `src/auth/infrastructure/hacheur-argon2.spec.ts`

**Rôle.** Prouver que le vrai Argon2id produit des hash vérifiables.

**Les lignes importantes.**

1. Le hash commence par `$argon2id$`.
2. Deux hash du même mot de passe diffèrent : le sel est aléatoire.
3. `argon2.verify` accepte le bon mot de passe et refuse l'autre.
4. Une empreinte illisible vaut `false`, pas une panne `500`.
5. Le hash factice se calcule une fois puis se réutilise.

**À retenir.** On teste notre usage de la bibliothèque, pas l'algorithme
lui-même.

**Piège.** Journaliser le mot de passe ou le hash annule le bénéfice du hachage.

### `docs/07-tests-unitaires.md`

**Rôle.** Approfondir les notions : doublures, AAA, couverture, frontières,
ce qu'un test unitaire ne doit pas tester.

**Les lignes importantes.**

1. Le tableau des doublures donne un exemple de B06 pour chaque rôle.
2. La règle de choix privilégie fake et stub, puis spy et mock.
3. La section couverture explique les quatre mesures et le seuil.
4. La section « ne doit pas tester » sépare unitaire, intégration et e2e.
5. La section erreurs fréquentes donne un symptôme, une cause et une correction.

**À retenir.** Un test unitaire prouve une règle, pas l'application entière.

**Piège.** Croire que 100 % de couverture signifie 0 bug. La couverture dit ce
qui a été exécuté, pas ce qui a été vérifié.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `vi is not defined` | `globals` désactivé et `vi` non importé | importer `vi` depuis `vitest`, ou activer `globals` |
| `Cannot find module '@vitest/coverage-v8'` | dépendance absente après une installation partielle | relancer `npm ci` |
| `Coverage threshold ... not met` | une branche ou une ligne n'est pas couverte | lire `coverage/index.html`, ajouter le cas manquant |
| Le test passe seul mais échoue en suite | `process.env` ou un mock partagé non restauré | sauvegarder puis restaurer dans `afterEach`, ou créer la doublure dans le test |
| `toHaveBeenCalledWith` échoue | l'objet attendu n'est pas la même référence | utiliser `expect.objectContaining` ou la même variable |
| Le test dépend de l'heure | `Date.now()` rend le résultat variable | fixer les dates des données ou injecter une horloge |
| `Cannot read properties of undefined` sur `getResponse` | l'erreur capturée n'est pas une `HttpException` | vérifier `toBeInstanceOf` avant |
| `[vitest] No test files found` | le motif `include` ne correspond pas | vérifier le nom `*.spec.ts` et le dossier |
| Le port `55432` est déjà utilisé | une autre suite e2e tourne | arrêter l'autre exécution |
| La couverture baisse après un ajout | le nouveau code n'a pas de test | ajouter un test ou justifier une exclusion |
| `ERR_MODULE_NOT_FOUND` sur un import `.js` | l'extension manque dans un import ESM | écrire `./fichier.js` dans l'import |

### Lire un échec de seuil de couverture

Le message ressemble à :

```text
ERROR: Coverage for branches (88.5%) does not meet global threshold (90%)
```

La correction n'est pas de baisser le seuil au hasard. Ouvre
`coverage/index.html`, repère le fichier et la ligne rouge, puis écris le test
du cas manquant. Si la ligne appartient à un fichier qui ne relève pas du
unitaire, justifie son exclusion dans `vitest.config.ts` et dans le guide.

### Un mock qui fuit d'un test à l'autre

```ts
const silence = vi.spyOn(Logger.prototype, 'error');
// ... test ...
silence.mockRestore();
```

Sans `mockRestore`, l'espion reste actif et peut masquer un log dans le test
suivant. Le même piège existe avec `process.env.NODE_ENV` : sauvegarde la valeur
avant, restaure-la après.

### `import type` et les valeurs de test

Un DTO importé avec `import type` disparaît à la compilation. Dans un test qui
utilise `ConnexionDto` comme `metatype` de pipe, importe la classe comme valeur :

```ts
import { ConnexionDto } from '../auth/dto/connexion.dto.js';
```

C'est la même règle qu'en B05, appliquée cette fois au test du pipe.

## 6. Exercice corrigé

### Énoncé

Ajoute deux tests unitaires, sans modifier le code de production :

1. `EnveloppeReponseInterceptor` doit laisser passer une erreur de la suite
   **sans l'envelopper** dans `donnees`.
2. `UtilisateursService.creer` ne doit créer aucun compte si le hachage du mot
   de passe échoue : l'erreur remonte et le dépôt n'est pas appelé pour créer.

```text
src/common/interception/enveloppe-reponse.interceptor.spec.ts
src/utilisateurs/utilisateurs.service.spec.ts
```

### Contraintes

- [ ] aucune nouvelle dépendance ;
- [ ] utiliser un flux RxJS en erreur pour l'intercepteur ;
- [ ] utiliser une doublure de hacheur qui rejette pour le service ;
- [ ] écrire les tests en Arrange / Act / Assert ;
- [ ] `npm run test:unit` et `npm run test:cov` passent.

### Indice

Pour l'intercepteur, `throwError(() => new Error('boum'))` fabrique un
`Observable` en erreur. Pour le service, remplace la méthode `hacher` du
`HacheurFactice` par une fonction qui rejette, puis vérifie que
`depot.creations` est resté vide.

### Correction

**1. Le test de l'intercepteur.**

```ts
// src/common/interception/enveloppe-reponse.interceptor.spec.ts
import { firstValueFrom, of, throwError } from 'rxjs';

it('laisse passer une erreur sans l’envelopper', async () => {
  // Arrange
  const interceptor = new EnveloppeReponseInterceptor();
  const suiteEnErreur: CallHandler = {
    handle: () => throwError(() => new Error('boum')),
  };

  // Act
  const resultat = await firstValueFrom(
    interceptor.intercept(contexte('/materiels', 'GET'), suiteEnErreur),
  ).catch((e: unknown) => e);

  // Assert
  expect(resultat).toBeInstanceOf(Error);
  expect((resultat as Error).message).toBe('boum');
  expect(resultat).not.toHaveProperty('donnees');
});
```

**2. Le test du service.**

```ts
// src/utilisateurs/utilisateurs.service.spec.ts
it('ne crée aucun compte si le hachage échoue', async () => {
  // Arrange
  const depot = new DepotUtilisateurFake();
  const hacheur = new HacheurFactice();
  const panne = new Error('hachage indisponible');
  hacheur.hacher = async () => {
    throw panne;
  };
  const service = new UtilisateursService(depot, hacheur);

  // Act
  const resultat = await service.creer(dtoValide()).catch((e: unknown) => e);

  // Assert
  expect(resultat).toBe(panne);
  expect(depot.creations).toHaveLength(0);
});
```

### Vérification

```bash
npm run test:unit
npm run test:cov
```

Résultat attendu : les deux nouveaux tests passent, le seuil de couverture
reste respecté et le comportement de l'API n'a pas changé.

### Ce que l'exercice apprend

Un intercepteur doit propager les erreurs, pas les transformer en succès. Un
service doit s'arrêter avant d'écrire quand une étape obligatoire échoue. Les
deux tests vérifient un **comportement** et utilisent des doublures simples,
sans base de données et sans HTTP.

## 7. Pour aller plus loin

- **Vitest — Coverage** — <https://vitest.dev/guide/coverage> — le fournisseur
  `v8`, les seuils, les inclusions et les exclusions.
- **Vitest — Mocking** — <https://vitest.dev/guide/mocking> — `vi.fn`,
  `vi.spyOn`, `vi.mock` et la restauration des doublures.
- **NestJS — Testing** — <https://docs.nestjs.com/fundamentals/testing> — le
  module de test, les doublures et la différence avec les tests e2e.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run test:unit` passe sans base de données.
- [ ] `npm run test:cov` passe et respecte les seuils `95 / 90 / 95 / 95`.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] `npm run lint` passe.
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

**Étape précédente :** [B05 — Authentification de zéro](../B05-authentification/GUIDE.md) · **Étape suivante :** [B07 — Tests d'intégration avec une vraie base](../B07-tests-integration/GUIDE.md)
<!-- parcours-nav-footer:end -->
