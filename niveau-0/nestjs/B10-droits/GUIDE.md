# B10 — Droits : admin et utilisateur

<!-- parcours-nav:start -->
> **Tu es ici : étape 35 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B10.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B09 terminé ·
> **Livrable** : une API avec deux rôles, une garde de rôles, des matériels
> modifiables par leur propriétaire ou un administrateur, et des refus `403`
> au format RFC 9457.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre authentification et autorisation ;
- [ ] distinguer un refus `401` d'un refus `403` ;
- [ ] définir deux rôles, `utilisateur` et `admin`, et les protéger en base ;
- [ ] écrire un décorateur `@Roles(...)` qui pose une métadonnée ;
- [ ] écrire une garde qui lit cette métadonnée avec `Reflector` ;
- [ ] ordonner `GardeSession` et `GardeRoles` dans `@UseGuards` ;
- [ ] vérifier qu'une ressource appartient bien à l'utilisateur courant ;
- [ ] laisser un administrateur agir sur la ressource d'un autre compte ;
- [ ] renvoyer un `403` RFC 9457 avec `application/problem+json` ;
- [ ] tester les refus en unitaire et en intégration, pas seulement les succès ;
- [ ] conserver les décisions de conception sans changement.

**Pourquoi ce chapitre existe.** B05 sait qui parle : une session valide, un
cookie `HttpOnly`, un utilisateur courant. Mais toute session valide peut
encore modifier n'importe quel matériel. Une API réelle ne peut pas se contenter
de « connecté ». Elle doit répondre à deux questions :

1. **quel niveau** ? Un compte ordinaire ou un administrateur ?
2. **quelle ligne** ? Ce matériel appartient-il à la personne qui le demande ?

B10 ajoute ces deux règles. Il montre aussi comment un refus de droit devient
une réponse stable, lisible par un client, sans fuite d'information.

```mermaid
flowchart LR
    B08["B08<br/>configuration"] --> B09["B09<br/>relations<br/>N+1 corrigé"]
    B09 --> B10["B10<br/>droits<br/>rôles, propriété, 403"]
    B10 --> B11["B11<br/>requêtes<br/>avancées"]
```

**Ce que l'on ne fait pas encore.** On ne crée pas de rôle `moderateur` ni de
permission fine par action. On n'implémente pas les routes d'emprunt. On ne
révoque pas les sessions à la suspension d'un compte. On ne met pas de
row-level security PostgreSQL : la règle de propriété est dans le service, et
elle est testée. On ne change pas les décisions de sécurité de B05.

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
`src/auth/garde-roles.ts`, `src/catalogue/catalogue.service.ts` et
`test/integration/droits.integration-spec.ts` méritent une lecture ligne par
ligne. Le reste explique comment les routes branchent ces règles.

## 2. Arborescence

```text
B10-droits/
  src/
    main.ts                             démarre Nest et lit la configuration
    app.module.ts                       branche ConfigModule et les modules
    config/
      environnement.ts                  environnements et validation
      configuration.ts                  configuration typée par domaine
      database.config.ts                entités, migrations, synchronize: false
      data-source.ts                    DataSource pour la CLI et le seed
      application.ts                    pipes, intercepteurs et filtre communs
      validation.ts                     pipe de validation des DTO
    common/
      erreurs/acces-refuse.ts           NOUVEAU : fabrique un 403 RFC 9457
      serialisation/utilisateur-reponse.ts  jamais de hash dans une réponse
      interception/                     enveloppe et temps de réponse
      filtres/filtre-exceptions-http.ts format RFC 9457 unique
    base-de-donnees/
      base-de-donnees.module.ts         TypeORM + ConfigService
      entites/
        utilisateur.entity.ts           rôle typé, défaut `utilisateur`
        materiel.entity.ts              propriétaire, emprunts, catégories
        emprunt.entity.ts               matériel et emprunteur
        categorie.entity.ts             plusieurs-à-plusieurs inverse
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    utilisateurs/
      domain/
        role.ts                         NOUVEAU : ROLES, Role, estRole
        depot-utilisateur.ts            contrat, dont lister()
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur TypeORM, dont lister()
      dto/
        creer-utilisateur.dto.ts        création de compte
        lister-utilisateurs.dto.ts      NOUVEAU : pagination admin
      utilisateurs.controller.ts        POST, GET /:id, GET admin
      utilisateurs.service.ts           création, unicité, lecture, liste
      utilisateurs.module.ts            forwardRef vers AuthModule
    auth/
      decorators/roles.decorator.ts     NOUVEAU : @Roles(...)
      garde-roles.ts                    NOUVEAU : compare le rôle
      garde-session.ts                  vérifie cookie et session
      auth.controller.ts                POST/GET/DELETE /sessions
      auth.service.ts                   connexion, déconnexion, validation
      domain/session.ts                 SessionActive, RequeteAuthentifiee,
                                        sessionDe
      dto/connexion.dto.ts              corps de connexion
      infrastructure/                   dépôts, jeton, cookies
      auth.module.ts                    fournit et exporte les gardes
    catalogue/
      catalogue.controller.ts           GET, POST, PATCH, DELETE
      catalogue.service.ts              pagination, 404, droits de propriété
      dto/
        pagination.dto.ts               page et taille validées
        lister-materiels.dto.ts         filtre par slug
        creer-materiel.dto.ts           NOUVEAU : corps de POST
        modifier-materiel.dto.ts        NOUVEAU : corps de PATCH
      domain/depot-materiel.ts          vues, contrat, gestion et écritures
      infrastructure/
        depot-materiel.typeorm.ts       chargement explicite, création, retrait
      catalogue.module.ts               importe AuthModule pour la garde
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent, Morgan admin
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts
    1764850500000-AjouterRolesAdminEtUtilisateur.ts   NOUVEAU
  test/
    setup-environnement.ts              NODE_ENV=test + URL jetable
    support/base-de-test.ts             démarre PostgreSQL jetable
    base-de-donnees.e2e-spec.ts         e2e du catalogue et des contraintes
    utilisateurs.e2e-spec.ts            e2e des comptes
    auth.e2e-spec.ts                    e2e de l'authentification
    integration/
      catalogue-et-schema.integration-spec.ts
      connexion.integration-spec.ts
      droits.integration-spec.ts        NOUVEAU : rôles, propriété, refus
      erreurs-rfc9457.integration-spec.ts
      inscription.integration-spec.ts
      limite-essais.integration-spec.ts
      relations.integration-spec.ts
      support/
        contexte.ts                     démarrage et nettoyage des tables
        fabriques.ts                    utilisateurs, matériels, catégories
        http.ts                        lecture du cookie de session
        compteur-requetes.ts            journal TypeORM qui compte
  docs/
    00-modele-de-donnees.md             modèle B10 avec rôles
    11-droits.md                        NOUVEAU : rôles, propriété, 403
    adr/0005-droits.md                  NOUVEAU : décision de B10
  scripts/postgres-embedded.mjs         option sans Docker
  docker-compose.yml                    option avec Docker
  .env.example                          noms et valeurs de développement
  openapi.yaml                          contrat d'API, version 0.6.0
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.integration.ts          tests d'intégration + setup
  vitest.config.e2e.ts                  tests e2e + setup
  package.json                          versions exactes
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B09. Les
autres fichiers ont été modifiés pour brancher les rôles et la propriété.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B09**. Si tu ne l'as pas, copie le dossier
`B09-relations` sous le nom `B10-droits`, sans `node_modules`, `dist`,
`coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape si tu le souhaites. Si tu suis le
dossier tel quel, passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B09 | tout le dossier | `npm ci` | `chore(b10): initialize chapter from b9` |
| 2 | Ajouter les deux rôles et la migration | `role.ts`, entité, migration `0006`, dépôt, seed, tests de rôle | `npm run test:integration` | `feat(b10): add admin and user roles` |
| 3 | Ajouter le décorateur et la garde de rôles | décorateur, `garde-roles.ts`, `session.ts`, `auth.module.ts` | `npm run test:unit` | `feat(b10): add role guard` |
| 4 | Protéger les écritures du catalogue | DTO, domaine, dépôt, service, contrôleur | `npm run test:unit` | `feat(b10): enforce material ownership` |
| 5 | Réserver la liste des comptes aux admins | DTO, dépôt, service, contrôleur, `forwardRef` | `npm run test:unit` | `feat(b10): list users for admins` |
| 6 | Mettre à jour le seed et couvrir les refus | seed, fabriques, tests d'intégration | `npm test` | `test(b10): cover role and ownership refusals` |
| 7 | Écrire la documentation | `docs/11-*`, `docs/adr/0005-*`, `README.md`, `GUIDE.md`, `openapi.yaml` | `npm run lint && npm test && npm run build` | `docs(b10): add rights chapter guide` |
| 8 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b10 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B09

**But.** Obtenir un projet identique à la fin de B09, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B10 réutilise NestJS 12,
TypeORM 1.1.4, `@nestjs/config`, `class-validator` et les outils de test de B09.

**Vérification.**

```bash
npm test
```

Les tests de B09 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B10-droits
git commit -m "chore(b10): initialize chapter from b9"
```

#### Étape 2 — Ajouter les deux rôles et la migration

**But.** Passer de trois valeurs anciennes à deux rôles clairs, sans casser
les lignes existantes.

**Ce qui change.**

- `src/utilisateurs/domain/role.ts` définit `ROLES`, `Role` et `estRole` ;
- `src/base-de-donnees/entites/utilisateur.entity.ts` type `role` avec `Role`
  et met `utilisateur` par défaut ;
- `migrations/1764850500000-AjouterRolesAdminEtUtilisateur.ts` convertit les
  anciennes valeurs, remplace la contrainte et le défaut ;
- `src/utilisateurs/domain/depot-utilisateur.ts` utilise `Role` et ajoute
  `lister` ;
- `src/utilisateurs/infrastructure/depot-utilisateur.typeorm.ts` implémente
  `lister` et convertit le `bigint` à la frontière ;
- `src/seed/donnees-demonstration.ts` passe à `utilisateur` et `admin` ;
- les fabriques et les tests qui écrivaient `membre` attendent `utilisateur` ;
- les doublures de `DepotUtilisateur` implémentent `lister` ;
- le test de schéma attend six migrations.

**Vérification.**

```bash
npm run test:integration
```

Les tests appliquent les six migrations dans une base jetable. Tu peux aussi
lancer, avec une base locale :

```bash
npm run migration:run
npm run migration:show
```

Les six migrations doivent être marquées `[X]`.

**Commit.**

```bash
git add B10-droits
git commit -m "feat(b10): add admin and user roles"
```

#### Étape 3 — Ajouter le décorateur et la garde de rôles

**But.** Refuser une route quand le rôle de la session ne correspond pas à la
règle posée sur la route.

**Ce qui change.**

- `src/auth/decorators/roles.decorator.ts` pose la métadonnée `roles` ;
- `src/auth/garde-roles.ts` lit la métadonnée avec `Reflector` et compare ;
- `src/auth/domain/session.ts` exporte `sessionDe` pour les contrôleurs
  protégés ;
- `src/auth/auth.controller.ts` réutilise `sessionDe` ;
- `src/auth/auth.module.ts` fournit et exporte `GardeRoles`.

**Vérification.**

```bash
npm run test:unit
```

Les tests de `GardeRoles` couvrent : route sans règle, règle vide, admin
accepté, utilisateur refusé, session absente, priorité de la méthode sur la
classe et chemin de secours `url`.

**Commit.**

```bash
git add B10-droits
git commit -m "feat(b10): add role guard"
```

#### Étape 4 — Protéger les écritures du catalogue

**But.** Publier un matériel au nom de la session, puis réserver la
modification et le retrait au propriétaire ou à un administrateur.

**Ce qui change.**

- `src/catalogue/dto/creer-materiel.dto.ts` et
  `src/catalogue/dto/modifier-materiel.dto.ts` ;
- `src/catalogue/domain/depot-materiel.ts` ajoute `MaterielGestion`,
  `NouveauMateriel`, `ChangementsMateriel` et les méthodes d'écriture ;
- `src/catalogue/infrastructure/depot-materiel.typeorm.ts` crée, modifie,
  masque et recharge les relations ;
- `src/catalogue/catalogue.service.ts` vérifie la propriété avant toute
  écriture ;
- `src/catalogue/catalogue.controller.ts` expose `POST`, `PATCH` et `DELETE`,
  tous protégés par `GardeSession` ;
- `src/common/erreurs/acces-refuse.ts` fabrique le `403` RFC 9457 ;
- `src/catalogue/catalogue.module.ts` importe `AuthModule`.

**Vérification.**

```bash
npm run test:unit
```

Les tests prouvent la création au nom de la session, la modification par le
propriétaire, le refus `403` d'un autre utilisateur, l'autorisation d'un admin
et le `404` avant toute discussion de droit.

**Commit.**

```bash
git add B10-droits
git commit -m "feat(b10): enforce material ownership"
```

#### Étape 5 — Réserver la liste des comptes aux admins

**But.** Montrer une route qui n'a pas besoin de propriété : seule la garde de
rôles décide.

**Ce qui change.**

- `src/utilisateurs/dto/lister-utilisateurs.dto.ts` valide `page` et `taille` ;
- `DepotUtilisateur.lister` et l'adaptateur TypeORM paginent les vues ;
- `UtilisateursService.lister` transmet ;
- `UtilisateursController` ajoute `GET /utilisateurs` avec
  `@UseGuards(GardeSession, GardeRoles)` et `@Roles('admin')` ;
- `UtilisateursModule` et `AuthModule` utilisent `forwardRef` pour leur cycle.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B10-droits
git commit -m "feat(b10): list users for admins"
```

#### Étape 6 — Mettre à jour le seed et couvrir les refus

**But.** Donner un administrateur de démonstration et prouver les refus contre
un vrai PostgreSQL.

**Ce qui change.**

- `test/integration/droits.integration-spec.ts` couvre les refus.

**Vérification.**

```bash
npm test
```

Résultats réels du dossier :

```text
26 fichiers / 196 tests unitaires
7 fichiers / 38 tests d'intégration
3 fichiers / 30 tests e2e
```

**Commit.**

```bash
git add B10-droits
git commit -m "test(b10): cover role and ownership refusals"
```

#### Étape 7 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit
de règle de droits NestJS.

**Ce qui change.** Création de `docs/11-droits.md` et
`docs/adr/0005-droits.md` ; mise à jour de `docs/00-modele-de-donnees.md`,
`docs/02-migrations.md`, `docs/03-seed.md`, `README.md`, `GUIDE.md` et
`openapi.yaml`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B10-droits
git commit -m "docs(b10): add rights chapter guide"
```

#### Étape 8 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B10 comme disponible ;
`docs/VERSIONS.md` note la vérification de B10.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b10 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une requête protégée

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant GS as GardeSession
    participant GR as GardeRoles
    participant CT as CatalogueController
    participant S as CatalogueService
    participant D as DepotMaterielTypeOrm
    participant P as PostgreSQL

    C->>GS: PATCH /materiels/42 + cookie session
    GS->>P: lire la session et l'utilisateur
    alt session absente ou expirée
        GS-->>C: 401 application/problem+json
    else session valide
        GS->>GR: requete.sessionActive remplie
        alt rôle absent ou insuffisant
            GR-->>C: 403 application/problem+json
        else rôle autorisé
            GR->>CT: canActivate true
            CT->>S: modifierMateriel(42, utilisateur, dto)
            S->>D: trouverPourGestion(42)
            D->>P: SELECT id, proprietaire_id
            alt pas propriétaire et pas admin
                S-->>CT: ForbiddenException 403
            else propriétaire ou admin
                S->>D: modifier(42, changements)
                D->>P: UPDATE puis SELECT avec relations
                D-->>S: MaterielVue
            end
            S-->>CT: MaterielVue
            CT-->>C: enveloppe { donnees, meta }
        end
    end
```

Deux gardes, deux questions : « as-tu une session ? » puis « ton rôle
suffit-il ? ». La propriété, elle, dépend de la ligne : elle est vérifiée dans
le service.

### `src/utilisateurs/domain/role.ts`

**Rôle.** Définir les deux rôles une seule fois.

**Les lignes importantes.**

1. `ROLES` est un tableau `as const` : les valeurs sont connues à la
   compilation ;
2. `Role` est l'union des valeurs du tableau ;
3. `estRole` vérifie une valeur venue de l'extérieur.

**À retenir.** Un rôle est une valeur fermée. La base et TypeScript doivent
dire la même chose.

**Piège.** Écrire `role: string` partout laisse passer `administrateur` ou
`Admin` jusqu'à la base, qui refuse alors avec une erreur SQL peu lisible.

### `src/base-de-donnees/entites/utilisateur.entity.ts`

**Rôle.** Décrire la colonne `role` avec le bon type et le bon défaut.

**Les lignes importantes.**

1. `role!: Role` reprend le type du domaine ;
2. `default: 'utilisateur'` correspond au défaut de la migration `0006` ;
3. la contrainte `CHECK` reste dans la migration, pas dans l'entité.

**À retenir.** `synchronize: false` : TypeORM ne change pas la base. L'entité
décrit le code, la migration décrit le schéma.

**Piège.** Changer le défaut dans l'entité sans migration laisse deux vérités
différentes. Ici, les deux sont alignées.

### `migrations/1764850500000-AjouterRolesAdminEtUtilisateur.ts`

**Rôle.** Convertir les anciennes valeurs avant de poser la nouvelle
contrainte.

**Les lignes importantes.**

1. `DROP CONSTRAINT IF EXISTS utilisateur_role_check` retire l'ancienne règle ;
2. `UPDATE ... SET role = 'utilisateur' WHERE role IN ('membre', 'moderateur')`
   prépare les lignes ;
3. `SET DEFAULT 'utilisateur'` change le défaut ;
4. `ADD CONSTRAINT utilisateur_role_cle CHECK (role IN ('utilisateur', 'admin'))`
   protège la base ;
5. `down` remet `membre` comme défaut et rétablit l'ancienne liste.

**À retenir.** Une migration de données doit précéder la contrainte qui la
rend valide.

**Piège.** Ajouter la nouvelle contrainte avant de convertir les lignes
échoue sur les comptes existants.

### `src/auth/decorators/roles.decorator.ts`

**Rôle.** Attacher la liste des rôles autorisés à une route.

**Les lignes importantes.**

1. `ROLES_KEY` est la clé de métadonnée ;
2. `SetMetadata` ne fait aucun contrôle ;
3. `Roles` reçoit un nombre variable de rôles typés.

**À retenir.** Un décorateur décrit une intention ; la garde l'applique.

**Piège.** Croire qu'un décorateur bloque la requête tout seul : sans garde, il
ne se passe rien.

### `src/auth/garde-roles.ts`

**Rôle.** Comparer le rôle de la session avec la règle de la route.

**Les lignes importantes.**

1. `getAllAndOverride` lit la méthode puis la classe ;
2. une route sans règle, ou avec une règle vide, passe ;
3. `requete.sessionActive?.utilisateur` vient de `GardeSession` ;
4. sans session, la garde refuse quand même par un `403` ;
5. `roles.includes(utilisateur.role)` décide ;
6. `accesRefuse` fabrique l'erreur RFC 9457 avec le chemin.

**À retenir.** `GardeRoles` ne vérifie pas le cookie : elle suppose que
`GardeSession` s'est déjà exécutée. L'ordre dans `@UseGuards` est une règle de
câblage.

**Piège.** Mettre `@UseGuards(GardeRoles, GardeSession)` : la garde de rôles
voit une requête sans session et refuse tout le monde avec `403`.

### `src/auth/domain/session.ts`

**Rôle.** Décrire la session posée sur la requête et fournir `sessionDe`.

**Les lignes importantes.**

1. `SessionActive` contient le jeton, l'expiration et l'utilisateur ;
2. `RequeteAuthentifiee` étend `Request` avec un champ facultatif ;
3. `sessionDe` transforme l'absence en erreur claire, une seule fois.

**À retenir.** Un contrôleur protégé ne doit pas écrire `requete.sessionActive!`
partout.

**Piège.** Utiliser `sessionDe` sur une route sans `GardeSession` : l'erreur
est volontairement bruyante, car le câblage est faux.

### `src/auth/auth.module.ts` et `src/utilisateurs/utilisateurs.module.ts`

**Rôle.** Rendre les gardes disponibles dans les modules qui protègent des
routes.

**Les lignes importantes.**

1. `AuthModule` fournit et exporte `GardeSession` et `GardeRoles` ;
2. `UtilisateursModule` importe `AuthModule` avec `forwardRef` ;
3. `AuthModule` importe `UtilisateursModule` avec `forwardRef` ;
4. `CatalogueModule` importe simplement `AuthModule`.

**À retenir.** Un cycle de modules se déclare des deux côtés avec `forwardRef`.

**Piège.** N'importer `AuthModule` que d'un côté laisse Nest incapable de
résoudre `GardeSession`.

### `src/common/erreurs/acces-refuse.ts`

**Rôle.** Fabriquer un `403` avec la même forme que les autres erreurs.

**Les lignes importantes.**

1. le type est dédié : `https://exemple.test/problem/acces-refuse` ;
2. `title` vaut toujours `Accès refusé` ;
3. `detail` explique l'action refusée ;
4. `instance` est ajouté si l'appelant le connaît ;
5. le filtre global complète le reste.

**À retenir.** Un refus de droit n'est pas une erreur technique : c'est une
réponse métier stable.

**Piège.** Renvoyer un `500` ou un texte libre casse le contrat du client.

### `src/catalogue/catalogue.service.ts`

**Rôle.** Décider si l'utilisateur peut créer, modifier ou retirer un matériel.

**Les lignes importantes.**

1. `creerMateriel` prend le propriétaire dans la session, jamais dans le DTO ;
2. `verifierProprietaire` charge d'abord `{ id, proprietaireId }` ;
3. une ressource absente donne `404` ;
4. un rôle `admin` passe outre ;
5. un autre utilisateur reçoit `accesRefuse` ;
6. un corps de modification vide donne `400` après le contrôle des droits.

**À retenir.** L'ordre compte : on ne dit pas à un intrus si la ressource
existe avant de vérifier son droit.

**Piège.** Mettre le contrôle dans le contrôleur : un futur travailleur de
file ou un script contournerait la règle.

### `src/catalogue/infrastructure/depot-materiel.typeorm.ts`

**Rôle.** Traduire les écritures en requêtes, sans exposer les entités.

**Les lignes importantes.**

1. `trouverPourGestion` ne filtre pas `masque_le` : le propriétaire gère aussi
   un objet masqué ;
2. `creer` convertit le propriétaire en chaîne pour le `bigint` ;
3. `modifier` ne transmet que les champs fournis ;
4. `supprimer` remplit `masque_le` au lieu de supprimer la ligne ;
5. `chargerVue` recharge les relations pour garder la même forme qu'une
   lecture.

**À retenir.** Une écriture renvoie la même vue qu'une lecture. Le client n'a
pas à connaître deux formes.

**Piège.** Supprimer physiquement une ligne casse les emprunts passés qui la
référencent.

### `src/catalogue/dto/creer-materiel.dto.ts` et `modifier-materiel.dto.ts`

**Rôle.** Valider le corps des écritures.

**Les lignes importantes.**

1. `nom` est nettoyé puis borné à 120 caractères ;
2. `etat` appartient à `neuf`, `bon`, `use` ;
3. une description vide devient `null` ;
4. une description est bornée à 2000 caractères ;
5. tous les champs de `PATCH` sont facultatifs ;
6. le propriétaire n'est jamais dans le DTO.

**À retenir.** Le corps d'une requête ne choisit pas le propriétaire d'une
ressource.

**Piège.** Accepter `proprietaire_id` dans le corps permettrait de publier un
objet au nom de quelqu'un d'autre.

### `src/catalogue/catalogue.controller.ts`

**Rôle.** Exposer les quatre routes d'écriture et de lecture.

**Les lignes importantes.**

1. `@Post()` crée avec `GardeSession` ;
2. `@Patch(':id')` modifie avec `GardeSession` ;
3. `@Delete(':id')` retire et répond `204` ;
4. chaque route appelle `sessionDe` et transmet `session.utilisateur` ;
5. les réponses passent par `versReponse`, jamais par l'entité.

**À retenir.** Une route protégée ne lit pas le cookie elle-même : elle reçoit
la session déjà validée.

**Piège.** Déclarer une route statique comme `GET /materiels/mes` après
`@Get(':id')` fait interpréter `mes` comme un identifiant.

### `src/utilisateurs/utilisateurs.controller.ts`

**Rôle.** Ajouter la liste d'administration.

**Les lignes importantes.**

1. `@UseGuards(GardeSession, GardeRoles)` dans cet ordre ;
2. `@Roles('admin')` pose la règle ;
3. le service renvoie `UtilisateurVue`, jamais `UtilisateurDetail` ;
4. la pagination est calculée comme celle du catalogue ;
5. aucun hash ne peut sortir, même par accident.

**À retenir.** Certaines routes n'ont pas de propriétaire : le rôle suffit.

**Piège.** Réutiliser `trouverProfil` pour la liste chargerait le hash de
chaque compte pour rien.

### `src/utilisateurs/infrastructure/depot-utilisateur.typeorm.ts`

**Rôle.** Paginer les comptes sans le hash.

**Les lignes importantes.**

1. `findAndCount` renvoie la page et le total ;
2. le tri est stable : `creeLe` puis `id` ;
3. `versVue` convertit le `bigint` et omet le hash ;
4. `skip` et `take` évitent de charger toute la table.

**À retenir.** Une route d'administration reste une route publique pour le
code : elle doit limiter ce qu'elle charge.

**Piège.** Trier seulement par date peut faire changer l'ordre de deux comptes
créés à la même milliseconde.

### `test/integration/droits.integration-spec.ts`

**Rôle.** Prouver les rôles, la propriété et les refus contre un vrai
PostgreSQL.

**Les lignes importantes.**

1. `demarrerIntegration()` démarre la base et applique les six migrations ;
2. `connecter(email)` ouvre une vraie session et garde le cookie ;
3. les tests créent les comptes avec `creerUtilisateur` et les matériels avec
   `creerMateriel` ;
4. un utilisateur ordinaire reçoit `403` sur la ressource d'un autre ;
5. le propriétaire et l'admin réussissent ;
6. la liste des comptes est refusée en `403` à un utilisateur et acceptée à un
   admin ;
7. après un refus, la donnée n'a pas changé en base.

**À retenir.** Un test de droits doit vérifier le refus et l'absence d'effet
de bord, pas seulement le code HTTP.

**Piège.** Tester seulement le succès ne prouve pas que la règle existe.

### `docs/11-droits.md` et `docs/adr/0005-droits.md`

**Rôle.** Approfondir les notions et garder la décision.

**Les lignes importantes.**

1. la note distingue `401` et `403` ;
2. elle explique le rôle, la propriété et l'ordre des gardes ;
3. elle décrit la suppression logique ;
4. l'ADR compare la règle dans le service, dans la garde et dans le
   contrôleur ;
5. l'ADR rappelle que les décisions de conception ne changent pas.

**À retenir.** Une règle de droit doit être écrite une fois, puis respectée par
les chapitres suivants.

**Piège.** Ajouter une permission dans le contrôleur « pour aller vite » crée
une deuxième vérité.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `403` sur une route admin pour un admin | `GardeRoles` s'exécute avant `GardeSession` | mettre `GardeSession` en premier dans `@UseGuards` |
| `401` au lieu de `403` | session absente, pas rôle insuffisant | vérifier d'abord la connexion, puis le rôle |
| `Nest can't resolve dependencies of GardeSession` | module sans `AuthModule` | importer `AuthModule` ou `forwardRef` |
| `A circular dependency has been detected` | deux modules s'importent sans `forwardRef` | utiliser `forwardRef` des deux côtés |
| `GET /materiels/mes` renvoie `400` | route statique après `:id` | déclarer la route statique avant |
| Un intrus modifie un matériel | propriété non vérifiée dans le service | ajouter `verifierProprietaire` |
| `violates check constraint "utilisateur_role_cle"` | rôle `membre` encore présent | appliquer la migration `0006` |
| `invalid input syntax for type bigint` | identifiant non converti en chaîne | `String(id)` à la frontière du dépôt |
| Le hash apparaît dans la liste admin | dépôt renvoie l'entité brute | renvoyer `UtilisateurVue` |
| La modification vide passe | contrôle absent dans le service | refuser avant l'`UPDATE` |
| Un matériel supprimé reste visible | `masque_le` non rempli | utiliser `supprimer`, pas `delete` |
| Le cookie n'est pas envoyé par `curl` | option `-b` oubliée | `curl -b cookies.txt` |
| Le test d'intégration reste bloqué | port `55432` déjà utilisé | arrêter l'autre exécution |

### Pourquoi l'ordre des gardes change tout

Si tu écris :

```ts
@UseGuards(GardeRoles, GardeSession)
```

`GardeRoles` s'exécute en premier. Elle lit `requete.sessionActive`, qui est
encore vide, et refuse avec `403` même un administrateur connecté. La
correction est :

```ts
@UseGuards(GardeSession, GardeRoles)
```

`GardeSession` valide le cookie et pose la session ; `GardeRoles` peut alors
comparer le rôle. C'est une vraie erreur rencontrée pendant l'écriture.

### Voir la vraie forme d'un refus

```bash
curl -s -b cookies.txt -X DELETE http://localhost:3000/materiels/2
```

Avec le cookie d'un utilisateur qui n'est pas propriétaire :

```json
{
  "type": "https://exemple.test/problem/acces-refuse",
  "title": "Accès refusé",
  "status": 403,
  "detail": "Seul le propriétaire de ce matériel ou un administrateur peut effectuer cette action.",
  "instance": "/materiels/2"
}
```

Le même chemin sans cookie renvoie `401` avec le titre
`Authentification requise`.

### Pourquoi `forwardRef` entre deux modules

`AuthModule` a besoin de `UtilisateursModule` pour lire les comptes et
vérifier un mot de passe. `UtilisateursModule` a besoin de `AuthModule` pour
utiliser `GardeSession` et `GardeRoles` sur `GET /utilisateurs`. Les deux
imports forment un cycle. Nest accepte ce cycle si les deux côtés utilisent
`forwardRef` :

```ts
imports: [forwardRef(() => UtilisateursModule)]
```

```ts
imports: [forwardRef(() => AuthModule)]
```

Sans cela, le démarrage échoue avec un message de dépendance circulaire.

## 6. Exercice corrigé

### Énoncé

Ajoute une route protégée `GET /materiels/mes` qui liste **tous** les
matériels de l'utilisateur connecté, y compris ceux qui sont masqués du
catalogue public.

```text
GET /materiels/mes
```

- la route exige une session valide ;
- elle ne renvoie que les matériels dont `proprietaire_id` est celui de la
  session ;
- un objet masqué (`masque_le` non nul) est inclus ;
- les relations `proprietaire` et `categories` sont chargées explicitement ;
- un test unitaire et un test d'intégration couvrent le résultat.

### Contraintes

- [ ] `DepotMateriel` reçoit `listerPourUtilisateur(utilisateurId)` ;
- [ ] l'adaptateur TypeORM filtre sur `proprietaire_id` et charge les relations ;
- [ ] `CatalogueService` expose `listerMesMateriels(utilisateur)` ;
- [ ] le contrôleur utilise `GardeSession` et `sessionDe` ;
- [ ] la route statique `mes` est déclarée **avant** `@Get(':id')` ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

`versVue` attend les relations `proprietaire` et `categories`. Utilise
`this.depot.find({ where: { proprietaireId: String(utilisateurId) }, relations:
{ proprietaire: true, categories: true }, order: { creeLe: 'DESC', id: 'DESC'
} })`, puis `map(versVue)`.

### Correction

**1. Le contrat du dépôt.**

```ts
// src/catalogue/domain/depot-materiel.ts
export interface DepotMateriel {
  // ... méthodes existantes
  listerPourUtilisateur(utilisateurId: number): Promise<MaterielVue[]>;
}
```

**2. L'adaptateur TypeORM.**

```ts
// src/catalogue/infrastructure/depot-materiel.typeorm.ts
async listerPourUtilisateur(utilisateurId: number): Promise<MaterielVue[]> {
  // Aucun filtre sur `masqueLe` : le propriétaire voit aussi ses objets
  // retirés du catalogue public.
  const lignes = await this.depot.find({
    where: { proprietaireId: String(utilisateurId) },
    relations: { proprietaire: true, categories: true },
    order: { creeLe: 'DESC', id: 'DESC' },
  });

  return lignes.map(versVue);
}
```

**3. Le service.**

```ts
// src/catalogue/catalogue.service.ts
async listerMesMateriels(
  utilisateur: UtilisateurVue,
): Promise<MaterielVue[]> {
  return this.depot.listerPourUtilisateur(utilisateur.id);
}
```

**4. Le contrôleur.**

```ts
// src/catalogue/catalogue.controller.ts
@Get('mes')
@UseGuards(GardeSession)
async listerMes(
  @Req() requete: RequeteAuthentifiee,
): Promise<MaterielReponse[]> {
  const session = sessionDe(requete);

  return (await this.catalogue.listerMesMateriels(session.utilisateur)).map(
    versReponse,
  );
}
```

La route `@Get('mes')` doit être déclarée avant `@Get(':id')`. Sinon, Nest
essaie de convertir `mes` en nombre avec `ParseIntPipe` et répond `400`.

**5. Le test unitaire du service.**

```ts
// src/catalogue/catalogue.service.spec.ts
it('liste les matériels de l’utilisateur connecté', async () => {
  const depot = new DepotMaterielFake([
    perceuse,
    raclette, // appartient à un autre propriétaire
  ]);
  const service = new CatalogueService(depot);
  depot.listerPourUtilisateur = async (utilisateurId) =>
    [
      { ...perceuse, proprietaireId: utilisateurId },
    ];

  const vue = await service.listerMesMateriels(
    utilisateur({ id: perceuse.proprietaireId }),
  );

  expect(vue).toHaveLength(1);
  expect(vue[0].nom).toBe('Perceuse');
});
```

**6. Le test d'intégration.**

```ts
// test/integration/droits.integration-spec.ts
it('liste tous ses matériels, y compris masqués', async () => {
  const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
    email: 'proprietaire@exemple.test',
  });
  const autre = await creerUtilisateur(contexte.base.dataSource, {
    email: 'autre@exemple.test',
  });
  const visible = await creerMateriel(contexte.base.dataSource, {
    proprietaireId: proprietaire.id,
    nom: 'Perceuse',
  });
  const masque = await creerMateriel(contexte.base.dataSource, {
    proprietaireId: proprietaire.id,
    nom: 'Ancienne scie',
    masqueLe: new Date('2026-12-01T10:00:00Z'),
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: autre.id,
    nom: 'Machine à raclette',
  });

  const reponse = await request(contexte.app.getHttpServer())
    .get('/materiels/mes')
    .set('Cookie', await connecter(proprietaire.email));

  expect(reponse.status).toBe(200);
  expect(reponse.body.donnees.map((materiel: { nom: string }) => materiel.nom))
    .toEqual(expect.arrayContaining(['Perceuse', 'Ancienne scie']));
  expect(reponse.body.donnees.map((materiel: { nom: string }) => materiel.nom))
    .not.toContain('Machine à raclette');
  expect(reponse.body.donnees).toHaveLength(2);
  expect(visible.id).toBeDefined();
  expect(masque.id).toBeDefined();
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et `GET /materiels/mes` ne renvoie que les
objets de la personne connectée.

### Ce que l'exercice apprend

Une route protégée n'a pas toujours besoin d'une garde de rôle. Quand la
ressource est une collection personnelle, le filtre `proprietaire_id` vient de
la session, jamais de l'URL. La route statique doit être déclarée avant la
route paramétrée pour éviter un `400` trompeur.

## 7. Pour aller plus loin

- **NestJS — Guards** — <https://docs.nestjs.com/guards> — le cycle d'une
  garde, les métadonnées, `Reflector` et l'exemple de rôles.
- **NestJS — Authorization** — <https://docs.nestjs.com/security/authorization>
  — politiques, vérification ligne par ligne et différence entre `401` et
  `403`.
- **OWASP — Authorization Cheat Sheet** —
  <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
  — moindre privilège, refus par défaut et tests des règles.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Les six migrations sont appliquées et `synchronize: false` reste vrai.
- [ ] Les rôles en base sont seulement `utilisateur` et `admin`.
- [ ] `GET /utilisateurs` renvoie `401` sans session et `403` pour un
      utilisateur ordinaire.
- [ ] `GET /utilisateurs` renvoie la liste paginée pour un admin, sans hash.
- [ ] `POST /materiels` exige une session et utilise l'utilisateur courant
      comme propriétaire.
- [ ] `PATCH /materiels/:id` et `DELETE /materiels/:id` refusent un autre
      utilisateur avec `403`.
- [ ] Le propriétaire et un administrateur réussissent.
- [ ] Les refus sortent en `application/problem+json`.
- [ ] `DELETE /materiels/:id` masque la fiche et la lecture suivante donne
      `404`.
- [ ] `npm run lint` passe.
- [ ] `npm run test:unit` passe (26 fichiers, 196 tests).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95` :
      statements 100 %, branches 93,65 %, functions 100 %, lines 100 %.
- [ ] `npm run test:integration` passe (7 fichiers, 38 tests).
- [ ] `npm test` passe (196 unitaires, 38 intégration, 30 e2e).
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
- [ ] Les décisions validées de B05, B08 et B09 sont conservées sans changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B09 — Relations entre entités](../B09-relations/GUIDE.md) · **Étape suivante :** [B11 — Requêtes avancées](../B11-requetes-avancees/GUIDE.md)
<!-- parcours-nav-footer:end -->
