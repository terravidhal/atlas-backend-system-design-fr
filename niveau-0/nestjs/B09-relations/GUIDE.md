# B09 — Relations entre entités

<!-- parcours-nav:start -->
> **Tu es ici : étape 34 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B09.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B08 terminé ·
> **Livrable** : un catalogue qui renvoie le propriétaire et les catégories de
> chaque matériel, avec un chargement explicite et un N+1 mesuré puis corrigé.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre un-à-plusieurs et plusieurs-à-plusieurs ;
- [ ] dire quel côté possède la clé étrangère et quel côté porte `@JoinTable` ;
- [ ] ajouter `@ManyToOne` et `@OneToMany` sans changer le schéma existant ;
- [ ] ajouter un `@ManyToMany` avec une table de liaison et une migration ;
- [ ] charger une relation explicitement, sans `eager: true` ;
- [ ] reconnaître un problème N+1 et le corriger avec une jointure ;
- [ ] mesurer le nombre de requêtes avec un journal TypeORM ;
- [ ] filtrer le catalogue par catégorie sans perdre les autres catégories ;
- [ ] tester les relations et le N+1 contre un vrai PostgreSQL ;
- [ ] conserver les décisions de B05 et de B08 sans changement.

**Pourquoi ce chapitre existe.** B08 sait configurer l'application, mais le
catalogue ne renvoie encore que `proprietaire_id` et aucune catégorie. Pour
afficher le nom du propriétaire, un client devrait appeler
`GET /utilisateurs/:id` pour chaque matériel. Pour classer les objets, il
faudrait une nouvelle table. B09 apprend à décrire ces liens dans TypeORM, à les
charger au bon moment et à éviter la requête par ligne.

```mermaid
flowchart LR
    B07["B07<br/>tests d'intégration<br/>vraie base, isolation"] --> B08["B08<br/>configuration<br/>validation, secrets"]
    B08 --> B09["B09<br/>relations TypeORM<br/>chargement explicite, N+1"]
    B09 --> B10["B10<br/>droits<br/>admin et utilisateur"]
```

**Ce que l'on ne fait pas encore.** On n'implémente pas `POST /materiels` ni
les routes d'emprunt : elles arrivent en B10 avec les droits. On n'active ni
`eager` ni `lazy`. On ne crée pas d'entité de liaison avec des colonnes
supplémentaires : le besoin actuel est un simple classement. On ne met pas de
cache : la correction du N+1 suffit pour ce chapitre.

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
`src/base-de-donnees/entites/materiel.entity.ts`,
`src/catalogue/infrastructure/depot-materiel.typeorm.ts` et
`test/integration/relations.integration-spec.ts` méritent une lecture ligne par
ligne. Le reste du chapitre explique comment le catalogue consomme ces
relations.

## 2. Arborescence

```text
B09-relations/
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
      serialisation/utilisateur-reponse.ts  jamais de hash dans une réponse
      interception/                     enveloppe et temps de réponse
      filtres/filtre-exceptions-http.ts format RFC 9457 unique
    base-de-donnees/
      base-de-donnees.module.ts         TypeORM + ConfigService
      entites/
        utilisateur.entity.ts           OneToMany vers matériels et emprunts
        materiel.entity.ts              ManyToOne propriétaire, OneToMany emprunts,
                                        ManyToMany catégories avec @JoinTable
        emprunt.entity.ts               ManyToOne matériel et emprunteur
        categorie.entity.ts             NOUVEAU : ManyToMany inverse
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    utilisateurs/                       comptes, DTO, Argon2id
    auth/                               connexion, session, garde, déconnexion
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              pagination et 404
      dto/
        pagination.dto.ts               page et taille validées
        lister-materiels.dto.ts         NOUVEAU : filtre par slug
      domain/
        depot-materiel.ts               contrat + vues propriétaire et catégorie
        resultat-pagine.ts              forme commune des listes paginées
      infrastructure/
        depot-materiel.typeorm.ts       chargement explicite, filtre, N+1 corrigé
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent avec catégories
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts   NOUVEAU
  test/
    setup-environnement.ts              NODE_ENV=test + URL jetable
    support/base-de-test.ts             démarre PostgreSQL jetable
    base-de-donnees.e2e-spec.ts         e2e du catalogue et des contraintes
    utilisateurs.e2e-spec.ts            e2e des comptes
    auth.e2e-spec.ts                    e2e de l'authentification
    integration/
      catalogue-et-schema.integration-spec.ts
      connexion.integration-spec.ts
      erreurs-rfc9457.integration-spec.ts
      inscription.integration-spec.ts
      limite-essais.integration-spec.ts
      relations.integration-spec.ts     NOUVEAU : relations et N+1
      support/
        contexte.ts                     démarrage et nettoyage des tables
        fabriques.ts                    utilisateurs, matériels, catégories
        http.ts                         lecture du cookie de session
        compteur-requetes.ts            NOUVEAU : journal TypeORM qui compte
  docs/
    00-modele-de-donnees.md             modèle B09 avec catégories
    02-migrations.md                    cinq migrations
    03-seed.md                          données de démonstration
    10-relations.md                     NOUVEAU : relations et N+1
    adr/0004-relations.md               NOUVEAU : décision de B09
  scripts/postgres-embedded.mjs         option sans Docker
  docker-compose.yml                    option avec Docker
  .env.example                          noms et valeurs de développement
  openapi.yaml                          contrat d'API, version 0.5.0
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.integration.ts          tests d'intégration + setup
  vitest.config.e2e.ts                  tests e2e + setup
  package.json                          versions exactes
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B08. Les
autres fichiers ont été modifiés pour utiliser les relations.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B08**. Si tu ne l'as pas, copie le dossier
`B08-configuration` sous le nom `B09-relations`, sans `node_modules`, `dist`,
`coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape si tu le souhaites. Si tu suis le
dossier tel quel, passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B08 | tout le dossier | `npm ci` | `chore(b9): initialize chapter from b8` |
| 2 | Ajouter les relations un-à-plusieurs | `entites/utilisateur.entity.ts`, `materiel.entity.ts`, `emprunt.entity.ts` | `npm run typecheck` | `feat(b9): add one-to-many relations` |
| 3 | Ajouter catégories et table de liaison | `categorie.entity.ts`, migration `0005`, `database.config.ts` | `npm run test:integration` | `feat(b9): add categories and join table` |
| 4 | Charger explicitement dans le catalogue | `catalogue/domain`, `dto`, `infrastructure`, `controller`, `service` | `npm run test:unit` | `feat(b9): load relations in the catalogue` |
| 5 | Mesurer et corriger le N+1 | `relations.integration-spec.ts`, `compteur-requetes.ts` | `npm run test:integration` | `perf(b9): measure and fix the n+1 query` |
| 6 | Mettre à jour le seed et les tests | `seed/`, `fabriques.ts`, `contexte.ts`, e2e | `npm test` | `test(b9): cover relations, seed and e2e` |
| 7 | Écrire la documentation | `docs/10-*`, `docs/adr/0004-*`, `README.md`, `GUIDE.md`, `openapi.yaml` | `npm run lint && npm test && npm run build` | `docs(b9): add relations chapter guide` |
| 8 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b9 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B08

**But.** Obtenir un projet identique à la fin de B08, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B09 réutilise NestJS 12,
TypeORM 1.1.4, `@nestjs/config` et les outils de test de B08.

**Vérification.**

```bash
npm test
```

Les tests de B08 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B09-relations
git commit -m "chore(b9): initialize chapter from b8"
```

#### Étape 2 — Ajouter les relations un-à-plusieurs

**But.** Rendre navigables les clés étrangères déjà présentes depuis B02.

**Ce qui change.**

- `src/base-de-donnees/entites/utilisateur.entity.ts` reçoit
  `@OneToMany` vers `materiels` et `emprunts` ;
- `src/base-de-donnees/entites/materiel.entity.ts` reçoit
  `@ManyToOne` vers `proprietaire` et `@OneToMany` vers `emprunts` ;
- `src/base-de-donnees/entites/emprunt.entity.ts` reçoit `@ManyToOne` vers
  `materiel` et `emprunteur` ;
- les colonnes `proprietaire_id`, `materiel_id` et `emprunteur_id` restent
  présentes : `@JoinColumn` réutilise le même nom.

**Vérification.**

```bash
npm run typecheck
```

Aucune migration n'est nécessaire : le schéma ne change pas. Les relations
un-à-plusieurs lisent les clés étrangères créées en B02.

**Commit.**

```bash
git add B09-relations
git commit -m "feat(b9): add one-to-many relations"
```

#### Étape 3 — Ajouter catégories et table de liaison

**But.** Ajouter le plusieurs-à-plusieurs du catalogue et sa migration.

**Ce qui change.**

- `src/base-de-donnees/entites/categorie.entity.ts` ;
- `@ManyToMany` sur `Materiel.categories`, avec `@JoinTable` ;
- `@ManyToMany` inverse sur `Categorie.materiels` ;
- `migrations/1764850400000-AjouterCategoriesEtLiaisons.ts` ;
- `src/config/database.config.ts` ajoute `Categorie` à la liste des entités.

**Vérification.**

```bash
npm run test:integration
```

Les tests appliquent les cinq migrations dans une base jetable. Tu peux aussi
lancer, avec une base locale :

```bash
npm run migration:run
npm run migration:show
```

Les cinq migrations doivent être marquées `[X]`.

**Commit.**

```bash
git add B09-relations
git commit -m "feat(b9): add categories and join table"
```

#### Étape 4 — Charger explicitement dans le catalogue

**But.** Renvoyer le propriétaire et les catégories dans `GET /materiels` et
`GET /materiels/:id`, sans `eager`.

**Ce qui change.**

- `src/catalogue/domain/depot-materiel.ts` ajoute `ProprietaireVue`,
  `CategorieVue` et les champs correspondants dans `MaterielVue` ;
- `src/catalogue/dto/lister-materiels.dto.ts` ajoute le filtre `categorie` ;
- `src/catalogue/infrastructure/depot-materiel.typeorm.ts` utilise
  `leftJoinAndSelect`, `distinct(true)` et une jointure de filtre séparée ;
- `src/catalogue/catalogue.service.ts` transmet la catégorie ;
- `src/catalogue/catalogue.controller.ts` expose les nouveaux champs.

**Vérification.**

```bash
npm run test:unit
```

Les tests unitaires du catalogue passent avec les nouvelles vues. Les tests
d'intégration complets arrivent à l'étape 5.

**Commit.**

```bash
git add B09-relations
git commit -m "feat(b9): load relations in the catalogue"
```

#### Étape 5 — Mesurer et corriger le N+1

**But.** Prouver le coût d'un chargement naïf, puis montrer que le dépôt
corrigé garde un nombre de requêtes constant.

**Ce qui change.**

- `test/integration/support/compteur-requetes.ts` : journal TypeORM qui compte
  les requêtes ;
- `test/integration/relations.integration-spec.ts` : comparaison naïve et
  corrigée sur 3 puis 6 matériels.

**Vérification.**

```bash
npm run test:integration
```

Résultats réels du test :

| Matériels | Chargement naïf | Chargement corrigé |
|---|---|---|
| 3 | 10 requêtes | 2 requêtes |
| 6 | 19 requêtes | 2 requêtes |

**Commit.**

```bash
git add B09-relations
git commit -m "perf(b9): measure and fix the n+1 query"
```

#### Étape 6 — Mettre à jour le seed et les tests

**But.** Donner des catégories aux données de démonstration et couvrir les
routes e2e.

**Ce qui change.**

- `src/seed/donnees-demonstration.ts` crée Outillage, Cuisine, Jardin et les
  liaisons ;
- `src/seed/seed.ts` affiche le nombre de catégories ;
- `test/integration/support/fabriques.ts` ajoute `creerCategorie` et
  `categories` à `creerMateriel` ;
- `test/integration/support/contexte.ts` vide `categorie` et
  `materiel_categorie` ;
- `test/base-de-donnees.e2e-spec.ts` vérifie le propriétaire, les catégories et
  le filtre.

**Vérification.**

```bash
npm test
```

**Commit.**

```bash
git add B09-relations
git commit -m "test(b9): cover relations, seed and e2e"
```

#### Étape 7 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit
de relation TypeORM.

**Ce qui change.** Création de `docs/10-relations.md` et
`docs/adr/0004-relations.md` ; mise à jour de `docs/00-modele-de-donnees.md`,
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
git add B09-relations
git commit -m "docs(b9): add relations chapter guide"
```

#### Étape 8 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B09 comme disponible ;
`docs/VERSIONS.md` note la vérification de B09.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b9 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une requête catalogue

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant CT as CatalogueController
    participant S as CatalogueService
    participant D as DepotMaterielTypeOrm
    participant P as PostgreSQL

    C->>CT: GET /materiels?categorie=outillage
    CT->>S: listerMateriels({ page, taille, categorie })
    S->>D: listerVisibles(page, taille, categorie)
    D->>P: SELECT matériel + propriétaire + catégories
    D->>P: SELECT count(DISTINCT matériel)
    P-->>D: lignes + total
    D-->>S: MaterielVue[] avec propriétaire et catégories
    S-->>CT: elements + pagination
    CT-->>C: enveloppe { donnees, meta }
```

Deux requêtes suffisent, quel que soit le nombre de matériels.

### `src/base-de-donnees/entites/materiel.entity.ts`

**Rôle.** Décrire le matériel, son propriétaire, ses emprunts et ses
catégories.

**Les lignes importantes.**

1. `@Column({ name: 'proprietaire_id' })` garde la colonne existante.
2. `@ManyToOne(() => Utilisateur, ...)` décrit le lien vers le propriétaire.
3. `@JoinColumn({ name: 'proprietaire_id' })` réutilise la même colonne.
4. `@OneToMany(() => Emprunt, ...)` décrit les emprunts du matériel.
5. `@ManyToMany(() => Categorie, ...)` décrit le classement.
6. `@JoinTable({ name: 'materiel_categorie', ... })` possède la table de
   liaison.
7. `Relation<...>` évite de lire la classe au moment de la métadonnée de type.

**À retenir.** Le côté `@ManyToOne` possède la clé étrangère. Le côté
`@JoinTable` possède la table de liaison.

**Piège.** Mettre `@JoinTable` des deux côtés crée deux tables de liaison et
des données incohérentes.

### `src/base-de-donnees/entites/utilisateur.entity.ts`

**Rôle.** Décrire les collections d'un utilisateur.

**Les lignes importantes.**

1. `@OneToMany(() => Materiel, (materiel) => materiel.proprietaire)` ;
2. `@OneToMany(() => Emprunt, (emprunt) => emprunt.emprunteur)` ;
3. aucune de ces relations n'est `eager`.

**À retenir.** Un `@OneToMany` décrit le retour d'une relation dont la clé est
dans l'autre table.

**Piège.** Oublier le deuxième argument `(materiel) => materiel.proprietaire`
laisse TypeORM deviner le lien et produit une erreur de métadonnée.

### `src/base-de-donnees/entites/emprunt.entity.ts`

**Rôle.** Relier un emprunt à son matériel et à son emprunteur.

**Les lignes importantes.**

1. `@ManyToOne(() => Materiel, (materiel) => materiel.emprunts)` ;
2. `@JoinColumn({ name: 'materiel_id' })` ;
3. `@ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.emprunts)` ;
4. `@JoinColumn({ name: 'emprunteur_id' })`.

**À retenir.** Une table peut avoir plusieurs `@ManyToOne` ; chacun a sa
colonne.

**Piège.** Deux relations qui utilisent la même colonne sans le dire créent une
ambiguïté.

### `src/base-de-donnees/entites/categorie.entity.ts`

**Rôle.** Décrire une catégorie et son côté inverse.

**Les lignes importantes.**

1. `nom` et `slug` sont uniques ;
2. `@ManyToMany(() => Materiel, (materiel) => materiel.categories)` ;
3. pas de `@JoinTable` : le côté propriétaire est `Materiel.categories`.

**À retenir.** Le côté inverse ne crée rien ; il lit la table de liaison créée
par l'autre côté.

**Piège.** Ajouter `@JoinTable` ici duplique la table de liaison.

### `migrations/1764850400000-AjouterCategoriesEtLiaisons.ts`

**Rôle.** Créer `categorie` et `materiel_categorie`.

**Les lignes importantes.**

1. `categorie` a une clé primaire, un nom unique et un slug unique ;
2. `materiel_categorie` a une clé primaire composite ;
3. les deux clés étrangères utilisent `ON DELETE CASCADE` ;
4. un index sur `categorie_id` sert le sens inverse ;
5. `down` supprime l'index, la table de liaison puis la table `categorie`.

**À retenir.** Un plusieurs-à-plusieurs a besoin d'une table de liaison ; une
relation un-à-plusieurs n'en a pas besoin.

**Piège.** Oublier `ON DELETE CASCADE` laisse des lignes de liaison orphelines
quand une catégorie est supprimée.

### `src/catalogue/infrastructure/depot-materiel.typeorm.ts`

**Rôle.** Traduire le contrat du catalogue en une requête qui charge les
relations sans N+1.

**Les lignes importantes.**

1. `leftJoinAndSelect` charge le propriétaire et les catégories ;
2. `where('materiel.masqueLe IS NULL')` garde le catalogue public ;
3. `distinct(true)` évite les doublons quand un matériel a plusieurs
   catégories ;
4. `skip` et `take` paginent la requête ;
5. `innerJoin` avec l'alias `categorie_filtre` filtre sans cacher les autres
   catégories ;
6. `getManyAndCount` exécute la page et le comptage ;
7. `trouverVisibleParId` utilise `relations: { proprietaire: true, categories: true }` ;
8. `versVue` convertit les `bigint` et trie les catégories par nom.

**À retenir.** On filtre avec une jointure, on charge avec une autre. Les deux
sont dans la même requête, mais elles n'ont pas le même rôle.

**Piège.** Mettre la condition de catégorie sur l'alias de chargement
`categorie` réduit la réponse à la catégorie filtrée.

### `src/catalogue/domain/depot-materiel.ts`

**Rôle.** Décrire ce que le service attend du dépôt.

**Les lignes importantes.**

1. `ProprietaireVue` ne contient que `id` et `nom` ;
2. `CategorieVue` contient `id`, `nom` et `slug` ;
3. `MaterielVue` contient `proprietaire` et `categories` ;
4. `listerVisibles` reçoit un slug de catégorie facultatif.

**À retenir.** Le domaine ne connaît ni TypeORM ni la table de liaison.

**Piège.** Renvoyer l'email du propriétaire dans le catalogue public ajoute une
donnée personnelle sans besoin.

### `src/catalogue/dto/lister-materiels.dto.ts`

**Rôle.** Valider le filtre de catégorie.

**Les lignes importantes.**

1. le DTO étend `PaginationDto` ;
2. `@IsOptional()` rend le filtre facultatif ;
3. `@Transform` retire les espaces et passe en minuscules ;
4. `@Matches(/^[a-z0-9-]+$/)` refuse les caractères d'URL invalides ;
5. `@MaxLength(80)` borne la longueur.

**À retenir.** Un filtre d'URL est une entrée comme une autre : il se valide.

**Piège.** Accepter n'importe quelle chaîne laisse passer des requêtes
coûteuses ou incohérentes.

### `src/catalogue/catalogue.service.ts` et `catalogue.controller.ts`

**Rôle.** Paginer, calculer le nombre de pages et mettre la réponse au format
public.

**Les lignes importantes.**

1. le service transmet `page`, `taille` et `categorie` au dépôt ;
2. il calcule `nombre_pages` avec `Math.ceil` ;
3. le contrôleur mappe `MaterielVue` vers `MaterielReponse` ;
4. `proprietaire_id` reste présent pour compatibilité ;
5. `proprietaire` et `categories` sont ajoutés.

**À retenir.** La réponse n'est pas une entité : c'est un contrat choisi.

**Piège.** Renvoyer directement l'entité `Materiel` expose des relations
chargées par accident et casse le contrat.

### `src/seed/donnees-demonstration.ts`

**Rôle.** Créer des données de démonstration idempotentes, avec catégories.

**Les lignes importantes.**

1. trois catégories : Outillage, Cuisine, Jardin ;
2. `assurerCategorie` cherche par `slug` avant d'insérer ;
3. `assurerMateriel` charge les catégories existantes avec
   `relations: { categories: true }` ;
4. il complète seulement les catégories manquantes ;
5. le seed reste idempotent.

**À retenir.** Un seed qui ajoute une relation doit chercher l'existant, pas
réinsérer.

**Piège.** Réinsérer une catégorie à chaque exécution viole la contrainte
`UNIQUE (slug)`.

### `test/integration/relations.integration-spec.ts`

**Rôle.** Prouver le chargement explicite, les deux sens des relations, le
plusieurs-à-plusieurs et le N+1.

**Les lignes importantes.**

1. `demarrerIntegration()` démarre un vrai PostgreSQL et applique les
   migrations ;
2. un second `DataSource` pointe vers la même base avec un
   `CompteurRequetes` ;
3. le test vérifie qu'une relation non demandée est `undefined` ;
4. il charge un utilisateur avec ses matériels et ses emprunts ;
5. il charge une catégorie avec ses matériels ;
6. il compare le chargement naïf et le chargement corrigé ;
7. il vérifie que 3 et 6 matériels donnent 2 requêtes avec le dépôt corrigé.

**À retenir.** Un test de N+1 doit mesurer le nombre de requêtes, pas seulement
le résultat.

**Piège.** Compter les requêtes avec `console.log` à la main rend le test
fragile et illisible.

### `test/integration/support/compteur-requetes.ts`

**Rôle.** Implémenter le contrat `Logger` de TypeORM et compter les requêtes.

**Les lignes importantes.**

1. `logQuery` ajoute la requête au tableau ;
2. `logQueryError` et `logQuerySlow` font de même ;
3. `reinitialiser` vide le tableau ;
4. `nombre` donne le compte courant.

**À retenir.** TypeORM accepte un journal personnalisé dans les options du
`DataSource`.

**Piège.** Oublier `logging: ['query']` : le journal ne reçoit rien.

### `test/integration/support/fabriques.ts`

**Rôle.** Créer des utilisateurs, des catégories, des matériels et des
emprunts pour les tests.

**Les lignes importantes.**

1. `creerCategorie` crée une catégorie avec un nom et un slug ;
2. `creerMateriel` accepte `categories?: Categorie[]` ;
3. `creerEmprunt` reste inchangé ;
4. les fabriques utilisent les vraies entités et la vraie base.

**À retenir.** Une fabrique prépare un décor sans passer par les routes.

**Piège.** Créer les catégories après les matériels oblige à un second
`save` ; crée-les d'abord.

### `docs/10-relations.md` et `docs/adr/0004-relations.md`

**Rôle.** Approfondir les notions et garder la décision.

**Les lignes importantes.**

1. la note explique les quatre types de relations ;
2. elle montre la table de liaison et le chargement explicite ;
3. elle détaille le N+1 et sa mesure ;
4. l'ADR compare les relations explicites, `eager` et les jointures manuelles ;
5. l'ADR rappelle que les décisions de conception ne changent pas.

**À retenir.** Une décision de chargement doit être écrite une fois, puis
respectée par les chapitres suivants.

**Piège.** Ajouter `eager: true` « pour simplifier » annule la décision et rend
le N+1 invisible.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `materiel.proprietaire is undefined` | relation non demandée | ajouter `relations: { proprietaire: true }` ou `leftJoinAndSelect` |
| Le total de pagination double | jointure plusieurs-à-plusieurs sans `distinct` | ajouter `distinct(true)` |
| La réponse ne contient qu'une catégorie | condition posée sur l'alias de chargement | utiliser une jointure de filtre séparée |
| `Entity metadata for ... was not found` | entité absente de `database.config.ts` | ajouter `Categorie` à `entities` |
| `relation "materiel_categorie" does not exist` | migration 0005 non appliquée | `npm run migration:run` |
| `Cannot access 'Utilisateur' before initialization` | import circulaire et métadonnée lue trop tôt | typer la propriété avec `Relation<Utilisateur>` |
| `@JoinTable` en double | décorateur sur les deux côtés | garder `@JoinTable` uniquement sur `Materiel.categories` |
| Le seed échoue sur `categorie_slug_cle` | insertion répétée sans recherche | chercher par slug avant d'insérer |
| Le N+1 n'apparaît pas dans les logs | `logging` désactivé | activer `logging: ['query']` dans le DataSource de mesure |
| Le test de N+1 est instable | requêtes de métadonnées comptées | initialiser le DataSource avant de remettre le compteur à zéro |
| Le serveur ne démarre pas après l'ajout d'une relation | `@JoinColumn` pointe sur une colonne inexistante | vérifier le nom exact dans la migration |
| Les catégories ne sont pas triées | ordre d'insertion dépendant | trier dans `versVue` |
| Une catégorie supprimée laisse des liaisons | clé étrangère sans `ON DELETE CASCADE` | ajouter `ON DELETE CASCADE` dans la migration |
| `Cannot read properties of undefined` dans un test | `app` non initialisé ou base non démarrée | vérifier `beforeAll` et le port 55432 |

### Pourquoi le filtre sur l'alias de chargement cache les autres catégories

Si tu écris :

```ts
.leftJoinAndSelect('materiel.categories', 'categorie')
.andWhere('categorie.slug = :categorie', { categorie })
```

la condition s'applique à la jointure qui sert aussi à remplir
`materiel.categories`. Un matériel classé à la fois « outillage » et
« jardin » revient avec une seule catégorie : « outillage ».

La correction utilisée dans le dépôt sépare les rôles :

```ts
.leftJoinAndSelect('materiel.categories', 'categorie')
.innerJoin(
  'materiel.categories',
  'categorie_filtre',
  'categorie_filtre.slug = :categorie',
  { categorie },
)
```

La première jointure charge toutes les catégories. La seconde choisit les
matériels. C'est une vraie erreur rencontrée pendant l'écriture du chapitre.

### Voir les vraies mesures du N+1

Le test `relations.integration-spec.ts` affiche des assertions, pas des
messages. Pour retrouver les chiffres, lance :

```bash
npm run test:integration -- --reporter=verbose
```

Les assertions testent :

```text
3 matériels, chargement naïf : 10 requêtes
3 matériels, chargement corrigé : 2 requêtes
6 matériels, chargement naïf : 19 requêtes
6 matériels, chargement corrigé : 2 requêtes
```

## 6. Exercice corrigé

### Énoncé

Ajoute une route publique `GET /categories` qui renvoie chaque catégorie avec
le nombre de **matériels visibles** qu'elle contient.

```text
GET /categories
```

- réponse triée par nom ;
- une catégorie sans matériel visible renvoie `nombre_materiels: 0` ;
- les matériels masqués (`masque_le` non nul) ne sont pas comptés ;
- la route ne déclenche pas une requête par catégorie ;
- un test d'intégration couvre le résultat.

### Contraintes

- [ ] `Categorie` est déjà dans `TypeOrmModule.forFeature` du catalogue ;
- [ ] le dépôt utilise un QueryBuilder avec `leftJoin` et `COUNT` ;
- [ ] le contrôleur reste mince ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

La relation inverse s'appelle `Categorie.materiels`. Tu peux la joindre avec
`leftJoin('categorie.materiels', 'materiel', 'materiel.masqueLe IS NULL')`,
puis grouper par catégorie.

### Correction

**1. La vue du domaine.**

```ts
// src/catalogue/domain/depot-materiel.ts
export interface CategorieAvecCompteVue {
  id: number;
  nom: string;
  slug: string;
  nombreMateriels: number;
}
```

**2. Le contrat du dépôt.**

```ts
// src/catalogue/domain/depot-materiel.ts
export interface DepotMateriel {
  listerVisibles(
    page: number,
    taille: number,
    categorie?: string,
  ): Promise<PageMateriels>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
  listerCategories(): Promise<CategorieAvecCompteVue[]>;
}
```

**3. L'adaptateur TypeORM.**

Il faut injecter aussi le dépôt `Categorie` :

```ts
// src/catalogue/infrastructure/depot-materiel.typeorm.ts
constructor(
  @InjectRepository(Materiel)
  private readonly depot: Repository<Materiel>,
  @InjectRepository(Categorie)
  private readonly categories: Repository<Categorie>,
) {}

async listerCategories(): Promise<CategorieAvecCompteVue[]> {
  const lignes = await this.categories
    .createQueryBuilder('categorie')
    .leftJoin(
      'categorie.materiels',
      'materiel',
      'materiel.masqueLe IS NULL',
    )
    .select('categorie.id', 'id')
    .addSelect('categorie.nom', 'nom')
    .addSelect('categorie.slug', 'slug')
    .addSelect('COUNT(materiel.id)', 'nombre_materiels')
    .groupBy('categorie.id')
    .addGroupBy('categorie.nom')
    .addGroupBy('categorie.slug')
    .orderBy('categorie.nom', 'ASC')
    .getRawMany<{
      id: string;
      nom: string;
      slug: string;
      nombre_materiels: string;
    }>();

  return lignes.map((ligne) => ({
    id: Number(ligne.id),
    nom: ligne.nom,
    slug: ligne.slug,
    nombreMateriels: Number(ligne.nombre_materiels),
  }));
}
```

**4. Le service.**

```ts
// src/catalogue/catalogue.service.ts
async listerCategories(): Promise<CategorieAvecCompteVue[]> {
  return this.depot.listerCategories();
}
```

**5. Le contrôleur.**

```ts
// src/catalogue/categories.controller.ts
import { Controller, Get } from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type { CategorieAvecCompteVue } from './domain/depot-materiel.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get()
  lister(): Promise<CategorieAvecCompteVue[]> {
    return this.catalogue.listerCategories();
  }
}
```

**6. Le module.**

```ts
// src/catalogue/catalogue.module.ts
imports: [TypeOrmModule.forFeature([Materiel, Categorie])],
controllers: [CatalogueController, CategoriesController],
```

**7. Le test d'intégration.**

```ts
// test/integration/relations.integration-spec.ts
it('liste les catégories avec le nombre de matériels visibles', async () => {
  const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
    email: 'categories@exemple.test',
  });
  const outillage = await creerCategorie(contexte.base.dataSource, {
    nom: 'Outillage',
    slug: 'outillage',
  });
  const jardin = await creerCategorie(contexte.base.dataSource, {
    nom: 'Jardin',
    slug: 'jardin',
  });

  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: proprietaire.id,
    nom: 'Perceuse',
    categories: [outillage],
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: proprietaire.id,
    nom: 'Échelle',
    categories: [outillage, jardin],
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: proprietaire.id,
    nom: 'Appareil masqué',
    categories: [jardin],
    masqueLe: new Date('2026-12-01T10:00:00Z'),
  });

  const reponse = await request(contexte.app.getHttpServer()).get(
    '/categories',
  );

  expect(reponse.status).toBe(200);
  expect(reponse.body.donnees).toEqual([
    { id: jardin.id, nom: 'Jardin', slug: 'jardin', nombre_materiels: 1 },
    { id: outillage.id, nom: 'Outillage', slug: 'outillage', nombre_materiels: 2 },
  ]);
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et `GET /categories` renvoie deux catégories
avec leurs comptes. Le matériel masqué n'est pas compté.

### Ce que l'exercice apprend

Une relation inverse se lit aussi avec un QueryBuilder. `leftJoin` avec une
condition sur le matériel permet de compter seulement les lignes visibles,
sans une requête par catégorie. C'est la même idée que le N+1 : choisir la
bonne jointure au bon endroit.

## 7. Pour aller plus loin

- **TypeORM — Relations** — <https://typeorm.io/docs/relations/relations> —
  les quatre types de relations et leurs options.
- **TypeORM — Many-to-many relations** —
  <https://typeorm.io/docs/relations/many-to-many-relations> — `@JoinTable`,
  côté propriétaire et chargement.
- **TypeORM — Select using Query Builder** —
  <https://typeorm.io/docs/query-builder/select-query-builder> — les jointures,
  `getManyAndCount`, `skip` et `take`.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Les cinq migrations sont appliquées et `synchronize: false` reste vrai.
- [ ] `GET /materiels` renvoie `proprietaire` et `categories`.
- [ ] `GET /materiels/:id` renvoie aussi ces relations.
- [ ] `GET /materiels?categorie=outillage` filtre sans perdre les autres
      catégories du matériel.
- [ ] Une lecture sans `relations` ne charge pas la relation.
- [ ] Aucun `eager: true` dans les entités.
- [ ] Le N+1 est mesuré : 10 requêtes pour 3 matériels, 19 pour 6 en naïf.
- [ ] Le dépôt corrigé reste à 2 requêtes pour 3 et 6 matériels.
- [ ] Le seed crée trois catégories et reste idempotent.
- [ ] `npm run lint` passe.
- [ ] `npm run test:unit` passe (21 fichiers, 157 tests).
- [ ] `npm run test:integration` passe (6 fichiers, 27 tests).
- [ ] `npm test` passe (157 unitaires, 27 intégration, 30 e2e).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95` :
      statements 100 %, branches 93,05 %, functions 100 %, lines 100 %.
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
- [ ] Les décisions validées de B05 et B08 sont conservées sans changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B08 — Configuration par environnement](../B08-configuration/GUIDE.md) · **Étape suivante :** [B10 — Droits : admin et utilisateur](../B10-droits/GUIDE.md)
<!-- parcours-nav-footer:end -->
