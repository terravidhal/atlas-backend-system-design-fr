# B05 — Authentification de zéro

<!-- parcours-nav:start -->
> **Tu es ici : étape 30 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B05.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B04 terminé ·
> **Livrable** : une API où l'on se connecte avec un mot de passe, où une
> session serveur protège des routes, où l'on se déconnecte et où les essais de
> connexion sont limités.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre authentification et autorisation ;
- [ ] vérifier un mot de passe Argon2id sans le stocker en clair ;
- [ ] choisir entre session serveur et jeton JWT, et expliquer les risques ;
- [ ] créer un jeton aléatoire et n'en stocker que l'empreinte SHA-256 ;
- [ ] poser un cookie `HttpOnly`, `SameSite=Lax` et `Secure` en production ;
- [ ] écrire une garde NestJS qui protège une route ;
- [ ] fermer une session à la déconnexion ;
- [ ] limiter les essais de connexion avec une réponse `429` ;
- [ ] renvoyer un message qui ne dit pas si l'email existe ;
- [ ] tester le parcours complet en e2e contre un vrai PostgreSQL.

**Pourquoi ce chapitre existe.** B03 sait créer un compte et B04 sait mettre en
forme les réponses. Mais n'importe qui peut lire `GET /utilisateurs/:id`, et
personne ne peut prouver son identité. Sans authentification, une API ne peut
pas savoir qui demande quoi. B05 ajoute la brique de base : une connexion par
mot de passe, une session côté serveur et une garde sur les routes privées.

```mermaid
flowchart LR
    B04["B04<br/>réponses, sérialisation<br/>erreurs, pagination"] --> B05["B05<br/>connexion, session<br/>garde, déconnexion"]
    B05 --> B06["B06<br/>tests unitaires<br/>approfondis"]
```

**Ce que l'on ne fait pas encore.** On ne gère pas les rôles (B10), la
réinitialisation de mot de passe, la vérification d'email, le second facteur,
le jeton CSRF, la limite par adresse IP ni le nettoyage planifié des sessions.
On ne choisit pas JWT : on explique pourquoi, puis on garde la session serveur.
On n'ajoute aucune dépendance : `node:crypto` et `argon2` suffisent.

**Comment lire ce chapitre.** Le dossier est déjà complet et se lance seul. Lis
d'abord l'objectif et l'arborescence, puis rejoue les étapes. Les fichiers
`auth.service.ts`, `garde-session.ts` et `cookies.ts` méritent une lecture ligne
par ligne.

## 2. Arborescence

```text
B05-authentification/
  src/
    main.ts                             démarre Nest, branche la configuration
    app.module.ts                       module racine, importe AuthModule
    config/
      application.ts                    pipes, intercepteurs et filtre communs
      database.config.ts                lit DATABASE_URL, liste les entités
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    common/
      serialisation/
        utilisateur-reponse.ts          @Exclude / @Expose, jamais de hash
        utilisateur-reponse.spec.ts     prouve que le hash ne sort pas
      interception/
        enveloppe-reponse.interceptor.ts enveloppe { donnees, meta }
        temps-reponse.interceptor.ts     en-tête X-Reponse-Temps
      filtres/
        filtre-exceptions-http.ts        format RFC 9457, y compris 429
        filtre-exceptions-http.spec.ts
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts              table materiel
        emprunt.entity.ts               table emprunt
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    utilisateurs/
      utilisateurs.controller.ts        POST et GET /utilisateurs/:id
      utilisateurs.service.ts           création, unicité, lecture interne
      utilisateurs.service.spec.ts
      dto/creer-utilisateur.dto.ts      corps attendu et validation
      domain/
        depot-utilisateur.ts            contrat du dépôt, dont la lecture du hash
        hacheur-mot-de-passe.ts         contrat hacher / vérifier
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur TypeORM
        hacheur-argon2.ts               Argon2id, vérification et hash factice
    auth/
      auth.controller.ts                POST /sessions, GET /sessions/moi,
                                        DELETE /sessions
      auth.service.ts                   connexion, déconnexion, validation
      garde-session.ts                  garde NestJS des routes protégées
      auth.module.ts                    assemble le module
      dto/connexion.dto.ts              corps attendu à la connexion
      domain/
        depot-session.ts                contrat de stockage des sessions
        depot-tentative-connexion.ts    contrat du compteur d'échecs
        session.ts                      SessionActive et RequeteAuthentifiee
      infrastructure/
        depot-session.typeorm.ts        stockage des sessions
        depot-tentative-connexion.typeorm.ts  comptage des échecs
        generateur-jeton.ts             jeton 256 bits, SHA-256, empreinte email
        cookies.ts                      lecture et attributs du cookie
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              pagination et 404
      dto/pagination.dto.ts             page et taille validées
      domain/                           contrat du dépôt et types de page
      infrastructure/                   adaptateur TypeORM paginé
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent avec vrai hash
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e B02 et pagination B04
    utilisateurs.e2e-spec.ts            e2e B03 et sérialisation B04
    auth.e2e-spec.ts                    e2e du parcours d'authentification
    support/base-de-test.ts             démarre la base jetable
  docs/
    06-authentification.md              explications détaillées
    adr/0002-sessions-serveur.md        choix de la session serveur
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  vitest.config.ts                      tests unitaires
  vitest.config.e2e.ts                  tests e2e, exécutés un par un
  tsconfig.json                         configuration TypeScript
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

On part du **code final de B04**. Si tu ne l'as pas, copie le dossier
`B04-reponses-serialisation` sous le nom `B05-authentification`, sans
`node_modules`, `dist`, `coverage`, `.pgdata` ni `.env`.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B04 | tout le dossier | `npm ci` | `chore(b5): initialize chapter from b4` |
| 2 | Stocker sessions et tentatives | entités, migration, dépôts, générateur, cookies, config | `npm run typecheck` | `feat(b5): add server-side session and attempt storage` |
| 3 | Connexion, déconnexion, garde | service, contrôleur, garde, module, hasher, dépôt utilisateur | `npm run test:unit` | `feat(b5): add password login, logout and session guard` |
| 4 | Tester le parcours complet | tests unitaires et e2e | `npm test` | `test(b5): cover login, limiting and logout` |
| 5 | Écrire la documentation | `docs/`, `README.md`, `GUIDE.md`, `openapi.yaml`, ADR | `npm run lint && npm test && npm run build` | `docs(b5): add authentication chapter guide` |
| 6 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b5 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B04

**But.** Obtenir un projet identique à la fin de B04, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B05 réutilise `argon2@0.45.2`,
déjà présent depuis B03, et le module `node:crypto` fourni par Node.js.

**Vérification.**

```bash
npm test
```

Les tests de B04 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B05-authentification
git commit -m "chore(b5): initialize chapter from b4"
```

#### Étape 2 — Stocker sessions et tentatives

**But.** Ajouter les deux tables qui portent l'état de l'authentification.

**Ce qui change.**

- `src/base-de-donnees/entites/session-utilisateur.entity.ts` ;
- `src/base-de-donnees/entites/tentative-connexion.entity.ts` ;
- `migrations/1764850300000-AjouterSessionsEtTentatives.ts` ;
- les contrats `depot-session.ts` et `depot-tentative-connexion.ts` ;
- les adaptateurs TypeORM correspondants ;
- `generateur-jeton.ts` et `cookies.ts` ;
- `src/config/database.config.ts` déclare les deux nouvelles entités.

**Vérification.**

```bash
npm run typecheck
```

Puis, avec une base locale :

```bash
npm run migration:run
npm run migration:show
```

Les quatre migrations doivent être marquées `[X]`.

**Commit.**

```bash
git add B05-authentification
git commit -m "feat(b5): add server-side session and attempt storage"
```

#### Étape 3 — Connexion, déconnexion et garde

**But.** Vérifier un mot de passe, ouvrir une session, protéger une route et
fermer la session.

**Ce qui change.**

- le contrat `HacheurMotDePasse` reçoit `verifier` et `verifierFactice` ;
- `HacheurArgon2` implémente les deux méthodes ;
- `DepotUtilisateur` reçoit `trouverDetailParEmail` et `trouverVueParId` ;
- `AuthService` gère la connexion, la déconnexion et la validation ;
- `GardeSession` lit le cookie et pose la session sur la requête ;
- `AuthController` expose `POST /sessions`, `GET /sessions/moi` et
  `DELETE /sessions` ;
- `AuthModule` assemble le tout et l'exporte ;
- `AppModule` importe `AuthModule` ;
- `FiltreExceptionsHttp` connaît le titre du `429` et le champ
  `retry_after_secondes` ;
- `UtilisateursModule` exporte les jetons du dépôt et du hacheur.

**Vérification.**

```bash
npm run test:unit
```

Les tests unitaires existants passent encore. La suite complète est ajoutée à
l'étape 4.

**Commit.**

```bash
git add B05-authentification
git commit -m "feat(b5): add password login, logout and session guard"
```

#### Étape 4 — Tester le parcours complet

**But.** Prouver le comportement contre un vrai PostgreSQL.

**Ce qui change.** Ajout de `auth.service.spec.ts`, `garde-session.spec.ts`,
`connexion.dto.spec.ts`, `cookies.spec.ts`, `generateur-jeton.spec.ts` et
`test/auth.e2e-spec.ts`. Le test e2e parcourt :

1. création d'un compte ;
2. refus d'une route protégée sans cookie ;
3. connexion et lecture de la session ;
4. déconnexion et refus de l'ancien cookie ;
5. messages génériques pour un email inconnu et un mot de passe faux ;
6. compte suspendu ;
7. limitation des essais et réponse `429` ;
8. session expirée supprimée au passage.

**Vérification.**

```bash
npm test
```

**Commit.**

```bash
git add B05-authentification
git commit -m "test(b5): cover login, limiting and logout"
```

#### Étape 5 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu le
projet.

**Ce qui change.** Création de `docs/06-authentification.md` et de
`docs/adr/0002-sessions-serveur.md` ; mise à jour de `README.md`, `GUIDE.md`,
`openapi.yaml` et des documents de `docs/`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B05-authentification
git commit -m "docs(b5): add authentication chapter guide"
```

#### Étape 6 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B05 comme disponible ;
`docs/VERSIONS.md` note la vérification de B05.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b5 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une connexion

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant CT as AuthController
    participant S as AuthService
    participant T as DepotTentativeConnexion
    participant U as DepotUtilisateur
    participant H as HacheurArgon2
    participant D as DepotSession

    C->>CT: POST /sessions { email, mot_de_passe }
    CT->>S: connecter(dto)
    S->>T: compterEchecsRecents(empreinte email)
    alt 5 échecs ou plus
        S-->>CT: HttpException 429
        CT-->>C: application/problem+json
    else sous le seuil
        S->>U: trouverDetailParEmail(email)
        alt compte inconnu
            S->>H: verifierFactice(mot_de_passe)
        else compte connu
            S->>H: verifier(hash, mot_de_passe)
        end
        alt échec
            S->>T: enregistrerEchec
            S-->>CT: UnauthorizedException 401
            CT-->>C: message générique
        else succès
            S->>T: reinitialiser
            S->>D: creer(utilisateur_id, SHA-256(jeton), expire_le)
            S-->>CT: jeton + expiration
            CT->>CT: Set-Cookie HttpOnly
            CT-->>C: 201 + donnees
        end
    end
```

### `src/auth/auth.service.ts`

**Rôle.** C'est le cœur du chapitre : vérifier les identifiants, limiter les
essais, créer et fermer les sessions.

**Les lignes importantes.**

1. `normaliserEmail` évite de créer deux comptes pour la même adresse.
2. `empreinteEmail` transforme l'email en clé de comptage non réversible.
3. La limite est vérifiée **avant** de calculer un hash Argon2id.
4. `verifierFactice` est appelé quand l'email est inconnu.
5. Le même `401` part pour un email inconnu, un mot de passe faux et un compte
   suspendu.
6. En cas de succès, `reinitialiser` efface les échecs.
7. `creerJeton` produit 256 bits ; `hacherJeton` produit l'empreinte stockée.
8. `validerSession` supprime une session expirée et vérifie le statut du compte.

**À retenir.** Une erreur d'authentification doit être **indistinguable** d'une
autre du point de vue du client.

**Piège.** Si `trouverParEmail` est utilisé à la place de
`trouverDetailParEmail`, le service ne reçoit pas le hash et ne peut pas
vérifier le mot de passe.

### `src/auth/garde-session.ts`

**Rôle.** Refuser une route protégée si le cookie est absent ou si la session
n'est plus valide.

**Les lignes importantes.**

1. `switchToHttp().getRequest()` récupère la requête Express.
2. `lireCookie` lit uniquement le cookie `session`.
3. Sans jeton, on lève un `401` immédiatement.
4. `validerSession` vérifie l'expiration et recharge l'utilisateur.
5. `requete.sessionActive` est posé pour le contrôleur.
6. `return true` autorise la route.

**À retenir.** Une garde s'exécute **avant** le contrôleur : si elle refuse,
aucune règle métier n'est exécutée.

**Piège.** Une garde qui ne lit que la présence du cookie, sans vérifier la
base, laisse passer un jeton inventé.

### `src/auth/auth.controller.ts`

**Rôle.** Exposer les trois routes d'authentification.

**Les lignes importantes.**

1. `@Post()` sur `@Controller('sessions')` donne `POST /sessions`.
2. `@Res({ passthrough: true })` permet de poser un cookie tout en gardant les
   intercepteurs Nest.
3. `reponse.cookie(...)` ajoute `Set-Cookie` avec les bons attributs.
4. `@Get('moi')` et `@Delete()` sont protégés par `@UseGuards(GardeSession)`.
5. `@HttpCode(204)` donne une réponse sans corps à la déconnexion.
6. `sessionDe` évite d'écrire `!` partout et donne une erreur claire si le
   câblage change.

**À retenir.** `@Res()` sans `passthrough` court-circuite Nest : l'enveloppe et
la sérialisation ne s'appliquent plus.

**Piège.** Utiliser `import type { ConnexionDto }` dans ce fichier casse la
validation : le pipe reçoit `Object` au lieu de la classe et ne valide rien.

### `src/auth/dto/connexion.dto.ts`

**Rôle.** Décrire le corps attendu par `POST /sessions`.

**Les lignes importantes.**

1. `@Transform` normalise l'email (espaces retirés, minuscules).
2. `@IsEmail` refuse une adresse invalide.
3. Le mot de passe n'est **pas** transformé : ses espaces comptent.
4. `@MinLength(1)` refuse une chaîne vide sans imposer la règle de création.

**À retenir.** Le DTO de connexion n'impose pas la politique de mot de passe :
il vérifie seulement que la valeur est présente.

**Piège.** Couper les espaces d'un mot de passe à la connexion mais pas à la
création rend certains comptes impossibles à utiliser.

### `src/auth/infrastructure/cookies.ts`

**Rôle.** Lire un cookie et construire ses attributs.

**Les lignes importantes.**

1. `lireCookie` découpe l'en-tête `Cookie` sur `;`.
2. `indexOf('=')` garde les `=` présents dans la valeur.
3. `decodeURIComponent` décode une valeur encodée.
4. `optionsCookieSession` ajoute `HttpOnly`, `SameSite=Lax`, `Secure` en
   production, `Path=/` et `Expires`.
5. `optionsCookieEffacement` garde les mêmes attributs pour que le navigateur
   supprime le bon cookie.

**À retenir.** Un cookie `Secure` posé sur `http://localhost` n'est pas renvoyé
par certains navigateurs. En développement, on le laisse désactivé.

**Piège.** Effacer un cookie avec un `Path` différent laisse l'ancien cookie en
place.

### `src/auth/infrastructure/generateur-jeton.ts`

**Rôle.** Produire le jeton, son empreinte et la clé de comptage des échecs.

**Les lignes importantes.**

1. `randomBytes(32)` produit 256 bits.
2. `base64url` donne une chaîne sûre dans un cookie.
3. `createHash('sha256')` produit l'empreinte stockée.
4. `empreinteEmail` évite de stocker l'email en clair dans les tentatives.

**À retenir.** Le jeton est déjà aléatoire : un hash rapide suffit. Un mot de
passe, lui, a besoin d'un hash lent.

**Piège.** Utiliser `Math.random()` pour un jeton est dangereux : il n'est pas
cryptographiquement sûr.

### `src/base-de-donnees/entites/session-utilisateur.entity.ts`

**Rôle.** Décrire la table `session_utilisateur`.

**Les lignes importantes.**

1. `utilisateur_id` relie la session à un compte.
2. `jeton_hash` est unique : un jeton ne peut pas appartenir à deux sessions.
3. `expire_le` porte la date de fin.
4. `cree_le` garde la date de création.

**À retenir.** La table ne contient jamais le jeton en clair.

**Piège.** Oublier l'index unique sur `jeton_hash` laisse passer deux sessions
avec le même jeton si un bug réutilise la valeur.

### `src/base-de-donnees/entites/tentative-connexion.entity.ts`

**Rôle.** Compter les échecs de connexion.

**Les lignes importantes.**

1. `cle_email` est une empreinte, pas l'email.
2. `cree_le` permet de ne compter que la fenêtre récente.
3. Chaque ligne représente **un** échec.

**À retenir.** Un compteur en base fonctionne même après un redémarrage du
serveur.

**Piège.** Stocker l'email en clair dans cette table transforme une table
technique en journal de données personnelles.

### `migrations/1764850300000-AjouterSessionsEtTentatives.ts`

**Rôle.** Créer les deux tables et leurs index.

**Les lignes importantes.**

1. `ON DELETE CASCADE` supprime les sessions d'un compte effacé.
2. Les index accélèrent la recherche par utilisateur et par date.
3. `down` supprime les index puis les tables, dans l'ordre inverse.

**À retenir.** Une migration doit pouvoir être annulée sans laisser la base dans
un état inconnu.

**Piège.** Modifier une migration déjà appliquée en production change son
identité : crée une nouvelle migration.

### `src/auth/infrastructure/depot-session.typeorm.ts`

**Rôle.** Traduire le contrat de session en requêtes TypeORM.

**Les lignes importantes.**

1. `creer` convertit l'identifiant en chaîne pour le `bigint` PostgreSQL.
2. `trouverParJetonHash` cherche uniquement par empreinte.
3. `supprimerParJetonHash` rend le jeton inutilisable.

**À retenir.** Le dépôt ne décide pas de la durée de session : il enregistre ce
que le service lui donne.

**Piège.** Chercher par `jeton` alors que la base ne stocke que `jeton_hash` ne
renvoie jamais rien.

### `src/auth/infrastructure/depot-tentative-connexion.typeorm.ts`

**Rôle.** Compter, ajouter et effacer les échecs.

**Les lignes importantes.**

1. `MoreThanOrEqual(depuis)` limite au fenêtre récente.
2. `count` renvoie le nombre d'échecs.
3. `enregistrerEchec` insère une ligne.
4. `reinitialiser` efface les échecs d'un email après un succès.

**À retenir.** Le service décide du seuil ; le dépôt ne fait que compter.

**Piège.** Compter tous les échecs depuis toujours bloque un compte pour une
faute ancienne.

### `src/utilisateurs/domain/hacheur-mot-de-passe.ts`

**Rôle.** Ajouter `verifier` et `verifierFactice` au contrat du hachage.

**Les lignes importantes.**

1. `verifier(empreinte, motDePasse)` renvoie un booléen.
2. `verifierFactice(motDePasse)` ne renvoie rien : il sert uniquement à
   consommer du temps.
3. Le domaine ne connaît pas Argon2id.

**À retenir.** Un contrat qui ne dit pas « Argon2 » permet de changer
d'algorithme sans toucher au service.

**Piège.** Faire `hash === empreinte` ne marche pas : Argon2id utilise un sel
aléatoire à chaque calcul.

### `src/utilisateurs/infrastructure/hacheur-argon2.ts`

**Rôle.** Implémenter la vérification et le hash factice.

**Les lignes importantes.**

1. `argon2.verify` compare le mot de passe à l'empreinte.
2. `try/catch` transforme une empreinte illisible en `false`.
3. L'empreinte factice est calculée une seule fois par processus.
4. `verifierFactice` dépense le même temps qu'une vraie vérification.

**À retenir.** Une erreur de format ne doit pas produire un `500`.

**Piège.** Journaliser l'empreinte ou le mot de passe annule tout le bénéfice
du hachage.

### `src/utilisateurs/domain/depot-utilisateur.ts`

**Rôle.** Ajouter les lectures nécessaires à l'authentification.

**Les lignes importantes.**

1. `trouverDetailParEmail` renvoie le hash, pour la connexion uniquement.
2. `trouverVueParId` renvoie la vue publique, pour la garde.
3. `creer` reste inchangé.

**À retenir.** On sépare la vue publique de la vue interne : la garde ne charge
même pas le hash.

**Piège.** Renvoyer `UtilisateurDetail` depuis une route publique fait sortir le
hash si la sérialisation est oubliée.

### `src/common/filtres/filtre-exceptions-http.ts`

**Rôle.** Donner au `429` la même forme que les autres erreurs.

**Les lignes importantes.**

1. `TITRES[429]` vaut `Trop de tentatives`.
2. `champRetryAfter` recopie `retry_after_secondes` s'il existe.
3. Le champ est une extension autorisée par la RFC 9457.

**À retenir.** Un client peut traiter toutes les erreurs avec le même code.

**Piège.** Inventer un en-tête ou un champ non documenté rend le contrat
incohérent.

### `src/auth/auth.module.ts` et `src/utilisateurs/utilisateurs.module.ts`

**Rôle.** Assembler les dépendances.

**Les lignes importantes.**

1. `AuthModule` importe `UtilisateursModule` pour lire les comptes.
2. `UtilisateursModule` exporte `DEPOT_UTILISATEUR` et
   `HACHEUR_MOT_DE_PASSE`.
3. `AuthModule` exporte `AuthService` et `GardeSession` pour les chapitres
   suivants.
4. `AppModule` importe `AuthModule`.

**À retenir.** Un module exporte seulement ce que les autres doivent utiliser.

**Piège.** Si `UtilisateursModule` n'exporte pas les jetons, Nest ne peut pas
injecter le dépôt dans `AuthService`.

### `test/auth.e2e-spec.ts`

**Rôle.** Prouver le parcours complet contre un vrai PostgreSQL.

**Les lignes importantes.**

1. `demarrerBaseDeTest()` démarre PostgreSQL sur le port 55432.
2. `configurerApplication(app)` branche la même configuration que l'application.
3. `valeurCookie` garde seulement `session=...` pour le renvoyer.
4. Le parcours vérifie la création, la connexion, la session, la déconnexion et
   le refus de l'ancien cookie.
5. Les tests de limite utilisent un email dédié pour ne pas polluer les autres.
6. La session expirée est créée puis vieillie directement en SQL.

**À retenir.** Un test e2e qui ne vérifie que le code HTTP ne prouve pas grand
chose : on vérifie aussi le corps, le cookie et l'état en base.

**Piège.** Réutiliser le même email dans plusieurs tests de limite rend les
résultats dépendants de l'ordre d'exécution.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `POST /sessions` renvoie `401` avec le bon mot de passe | email non normalisé ou mauvais hash lu | utiliser `trouverDetailParEmail` et `normaliserEmail` |
| Le corps invalide n'est pas refusé | DTO importé avec `import type` | importer la classe comme valeur |
| `401` juste après la connexion | cookie non renvoyé | utiliser `curl -b cookies.txt` ou le même client HTTP |
| Le cookie n'apparaît pas | `@Res()` sans `passthrough` | ajouter `{ passthrough: true }` |
| `Secure` empêche le cookie en local | `NODE_ENV=production` sur HTTP | laisser `NODE_ENV` en développement |
| `relation "session_utilisateur" does not exist` | migrations non lancées | `npm run migration:run` |
| `Cannot find module ... argon2.node` | binaire natif absent | `npm rebuild argon2` |
| `429` alors que le mot de passe est bon | cinq échecs récents pour cet email | attendre 15 minutes ou vider `tentative_connexion` |
| `GET /sessions/moi` renvoie `401` avec un jeton valide | nom du cookie différent | vérifier `NOM_COOKIE_SESSION` |
| `Cannot set headers after they are sent` | cookie posé après l'envoi | poser le cookie avant de retourner la valeur |
| Le hash apparaît dans une réponse | contrôleur renvoie l'entité brute | renvoyer `UtilisateurReponse` |
| `ValidationPipe` ne valide rien | DTO importé en type seulement | importer la classe comme valeur |
| `Session absente` sur une route non protégée | garde posée au mauvais endroit | vérifier `@UseGuards(GardeSession)` |
| Le test e2e reste bloqué | port `55432` déjà utilisé | arrêter l'autre exécution |

### Pourquoi `import type` casse la validation

Un DTO est utilisé par `ValidationPipe` grâce aux métadonnées émises par
TypeScript. Si tu écris :

```ts
import type { ConnexionDto } from './dto/connexion.dto.js';
```

l'import disparaît à la compilation. Nest reçoit `Object` et ne sait pas quelle
classe valider. Le corps invalide passe alors jusqu'au service, qui renvoie un
`401` au lieu d'un `400`.

La correction est :

```ts
import { ConnexionDto } from './dto/connexion.dto.js';
```

C'est une vraie erreur rencontrée pendant l'écriture de ce chapitre.

### Voir la vraie forme d'une erreur de connexion

```bash
curl -s -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"inconnu@exemple.test","mot_de_passe":"mauvais-mot-de-passe"}'
```

```json
{
  "type": "https://exemple.test/problem/identifiants-invalides",
  "title": "Identifiants invalides",
  "status": 401,
  "detail": "Email ou mot de passe incorrect.",
  "instance": "/sessions"
}
```

Le message est identique pour un compte existant et un compte inconnu.

## 6. Exercice corrigé

### Énoncé

Ajoute une route protégée `DELETE /sessions/toutes` qui ferme **toutes** les
sessions de l'utilisateur connecté.

```text
DELETE /sessions/toutes
```

- la route exige une session valide ;
- elle supprime toutes les lignes `session_utilisateur` de cet utilisateur ;
- elle efface le cookie courant ;
- elle répond `204` ;
- un test unitaire et un test e2e couvrent le comportement.

### Contraintes

- [ ] `DepotSession` reçoit `supprimerPourUtilisateur(utilisateurId)` ;
- [ ] l'adaptateur TypeORM supprime par `utilisateur_id` ;
- [ ] `AuthService` expose `deconnecterToutes(utilisateurId)` ;
- [ ] le contrôleur utilise `GardeSession` ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

La garde pose déjà `requete.sessionActive.utilisateur.id`. Utilise cet
identifiant et `delete({ utilisateurId })` dans l'adaptateur.

### Correction

**1. Le contrat du dépôt.**

```ts
// src/auth/domain/depot-session.ts
export interface DepotSession {
  creer(donnees: NouvelleSession): Promise<void>;
  trouverParJetonHash(jetonHash: string): Promise<SessionEnregistree | null>;
  supprimerParJetonHash(jetonHash: string): Promise<void>;
  supprimerPourUtilisateur(utilisateurId: number): Promise<void>;
}
```

**2. L'adaptateur TypeORM.**

```ts
// src/auth/infrastructure/depot-session.typeorm.ts
async supprimerPourUtilisateur(utilisateurId: number): Promise<void> {
  await this.depot.delete({ utilisateurId: String(utilisateurId) });
}
```

**3. Le service.**

```ts
// src/auth/auth.service.ts
async deconnecterToutes(utilisateurId: number): Promise<void> {
  await this.sessions.supprimerPourUtilisateur(utilisateurId);
}
```

**4. Le contrôleur.**

```ts
// src/auth/auth.controller.ts
@Delete('toutes')
@UseGuards(GardeSession)
@HttpCode(HttpStatus.NO_CONTENT)
async deconnecterToutes(
  @Req() requete: RequeteAuthentifiee,
  @Res({ passthrough: true }) reponse: Response,
): Promise<void> {
  const session = sessionDe(requete);

  await this.auth.deconnecterToutes(session.utilisateur.id);
  reponse.clearCookie(NOM_COOKIE_SESSION, optionsCookieEffacement());
}
```

**5. Le test unitaire.**

```ts
// src/auth/auth.service.spec.ts
it('ferme toutes les sessions d’un utilisateur', async () => {
  const { service, sessions } = creerService();
  const premiere = await service.connecter(dto());
  const seconde = await service.connecter(dto());

  await service.deconnecterToutes(premiere.utilisateur.id);

  expect(sessions.sessions.size).toBe(0);
  await expect(service.validerSession(seconde.jeton)).resolves.toBeNull();
});
```

**6. Le test e2e.**

```ts
// test/auth.e2e-spec.ts
it('ferme toutes les sessions de l’utilisateur connecté', async () => {
  const email = 'toutes@exemple.test';
  await creerCompte(email);

  const premiere = await connecter(email);
  const seconde = await connecter(email);
  const cookie = valeurCookie(premiere);

  const reponse = await request(app.getHttpServer())
    .delete('/sessions/toutes')
    .set('Cookie', cookie);

  expect(reponse.status).toBe(204);

  const apres = await request(app.getHttpServer())
    .get('/sessions/moi')
    .set('Cookie', valeurCookie(seconde));
  expect(apres.status).toBe(401);
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et la deuxième session est bien refusée.

### Ce que l'exercice apprend

Une session n'est qu'une ligne en base. Fermer toutes les sessions d'un compte
consiste à supprimer ces lignes. La garde et le cookie ne changent pas : c'est
l'intérêt d'avoir séparé le stockage, le service et la route.

## 7. Pour aller plus loin

- **NestJS — Guards** — <https://docs.nestjs.com/guards> — le cycle d'une
  garde et la différence avec un middleware.
- **OWASP — Session Management Cheat Sheet** —
  <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>
  — entropie, cookie, expiration, déconnexion et fixation de session.
- **OWASP ASVS 5.0.0** — <https://asvs.owasp.org/> — les chapitres V2
  (Authentication) et V3 (Session Management).

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] PostgreSQL démarre avec Docker Compose ou `npm run db:start`.
- [ ] `npm run migration:show` affiche les quatre migrations.
- [ ] `POST /sessions` renvoie `201` et un cookie `HttpOnly`.
- [ ] La base ne contient que l'empreinte SHA-256 du jeton.
- [ ] `GET /sessions/moi` renvoie `401` sans cookie et `200` avec un cookie
      valide.
- [ ] `DELETE /sessions` renvoie `204` et l'ancien cookie ne fonctionne plus.
- [ ] Cinq échecs en quinze minutes donnent `429`.
- [ ] Un email inconnu et un mot de passe faux donnent le même message.
- [ ] Un compte suspendu donne le même message.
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

**Étape précédente :** [B04 — Réponses, sérialisation et erreurs](../B04-reponses-serialisation/GUIDE.md) · **Étape suivante :** [B06 — Tests unitaires approfondis](../B06-tests-unitaires/GUIDE.md)
<!-- parcours-nav-footer:end -->
