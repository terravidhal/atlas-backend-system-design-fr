# B11 — Requêtes avancées

<!-- parcours-nav:start -->
> **Tu es ici : étape 36 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B11.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 6 à 8 h · **Prérequis** : B10 terminé ·
> **Livrable** : un catalogue qui cherche, filtre, trie, pagine et calcule des
> statistiques dans une seule requête SQL, avec des index prouvés par
> `EXPLAIN`.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] écrire une requête `SELECT` avec `QueryBuilder` ;
- [ ] passer un objet de filtres au lieu de paramètres positionnels ;
- [ ] chercher un mot dans le nom et la description sans tenir compte de la
      casse ;
- [ ] échapper les jokers `%`, `_` et `\` d'une recherche utilisateur ;
- [ ] combiner recherche, état, catégorie, tri et pagination ;
- [ ] calculer des statistiques avec `GROUP BY` et `COUNT` ;
- [ ] conserver une catégorie vide dans les statistiques avec un total zéro ;
- [ ] lire un plan `EXPLAIN` et reconnaître un `Index Scan`, un
      `Bitmap Index Scan` et un `Index Only Scan` ;
- [ ] relier chaque index à une requête précise ;
- [ ] ajouter des index par migration, sans `synchronize: true` ;
- [ ] tester la recherche, les filtres, les statistiques et les plans ;
- [ ] conserver les décisions de conception sans changement.

**Pourquoi ce chapitre existe.** B10 sait protéger une ressource, mais le
catalogue ne sait toujours que lire une page triée par date. Un vrai catalogue
doit répondre à « cherche une perceuse », « montre les objets neufs »,
« classe par nom » et « combien d'objets par catégorie ? ». Ces questions
arrivent ensemble et doivent rester dans la base, pas dans la mémoire de
l'API. B11 montre aussi comment ajouter un index sans deviner : on mesure avec
`EXPLAIN`.

```mermaid
flowchart LR
    B09["B09<br/>relations<br/>N+1 corrigé"] --> B10["B10<br/>droits<br/>rôles, propriété"]
    B10 --> B11["B11<br/>requêtes avancées<br/>recherche, stats, index"]
    B11 --> B12["B12<br/>mise en production"]
```

**Ce que l'on ne fait pas encore.** On ne fait pas de recherche plein texte
avec dictionnaire français. On ne replie pas les accents. On ne met pas de
cache sur les statistiques. On ne fait pas de pagination par curseur. On ne
touche pas aux routes d'emprunt. On ne change aucune décision de B05, B08, B09 ou
B10.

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
`src/catalogue/infrastructure/depot-materiel.typeorm.ts`,
`src/statistiques/infrastructure/depot-statistiques.typeorm.ts`,
`migrations/1764850600000-AjouterIndexRechercheEtStatistiques.ts` et
`test/integration/recherche-statistiques.integration-spec.ts` méritent une
lecture ligne par ligne.

## 2. Arborescence

```text
B11-requetes-avancees/
  src/
    main.ts                             démarre Nest et lit la configuration
    app.module.ts                       importe aussi StatistiquesModule
    config/                             environnements, base, validation
    common/                             erreurs, filtres, interception, sérialisation
    base-de-donnees/
      entites/                          utilisateur, matériel, emprunt, catégorie
    utilisateurs/                       comptes et rôles
    auth/                               connexion, session, gardes
    catalogue/
      catalogue.controller.ts           GET avec filtres, POST, PATCH, DELETE
      catalogue.service.ts              pagination et droits
      dto/
        pagination.dto.ts               page et taille
        lister-materiels.dto.ts         NOUVEAU : q, état, catégorie, tri
      domain/
        depot-materiel.ts               NOUVEAU : FiltresMateriels, tri typé
      infrastructure/
        depot-materiel.typeorm.ts       NOUVEAU : QueryBuilder complet
      catalogue.module.ts               assemble le catalogue
    statistiques/                       NOUVEAU module
      statistiques.controller.ts        GET /statistiques/materiels
      statistiques.service.ts           expose le contrat du dépôt
      domain/depot-statistiques.ts      types des agrégats
      infrastructure/
        depot-statistiques.typeorm.ts   GROUP BY et COUNT
      statistiques.module.ts            branche TypeORM et le dépôt
    seed/                               données de démonstration
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts
    1764850500000-AjouterRolesAdminEtUtilisateur.ts
    1764850600000-AjouterIndexRechercheEtStatistiques.ts   NOUVEAU
  test/
    setup-environnement.ts              NODE_ENV=test + URL jetable
    support/base-de-test.ts             démarre PostgreSQL jetable
    base-de-donnees.e2e-spec.ts         catalogue et contraintes
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    auth.e2e-spec.ts                    authentification
    integration/
      recherche-statistiques.integration-spec.ts   NOUVEAU : q, stats, EXPLAIN
      ...                               autres fichiers de B07 à B10
  docs/
    12-requetes-avancees.md             NOUVEAU : query builder, index, EXPLAIN
    adr/0006-requetes-et-index.md       NOUVEAU : décision de B11
    ...                                 docs de B01 à B10
  scripts/postgres-embedded.mjs         option sans Docker
  docker-compose.yml                    option avec Docker
  .env.example                          noms et valeurs de développement
  openapi.yaml                          contrat d'API, version 0.7.0
  vitest.config.ts                      tests unitaires et couverture
  vitest.config.integration.ts          tests d'intégration + setup
  vitest.config.e2e.ts                  tests e2e + setup
  package.json                          versions exactes
  package-lock.json                     verrou des dépendances
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Les fichiers marqués `NOUVEAU` sont les seuls ajouts par rapport à B10. Les
autres sont modifiés pour brancher les filtres et les statistiques.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B10**. Si tu ne l'as pas, copie le dossier
`B10-droits` sous le nom `B11-requetes-avancees`, sans `node_modules`, `dist`,
`coverage`, `.pgdata` ni `.env`.

Le dossier livré est déjà complet. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape si tu le souhaites. Si tu suis le
dossier tel quel, passe directement à la lecture des fichiers et à l'exercice.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B10 | tout le dossier | `npm ci` | `chore(b11): initialize chapter from b10` |
| 2 | Typer les filtres et le DTO | `depot-materiel.ts`, `lister-materiels.dto.ts`, tests | `npm run test:unit` | `feat(b11): add catalogue filters` |
| 3 | Étendre la requête du catalogue | adaptateur, service, tests | `npm run test:unit` | `feat(b11): add search and sort query builder` |
| 4 | Ajouter les statistiques | module `statistiques`, `app.module.ts`, tests | `npm run test:unit` | `feat(b11): add catalogue statistics` |
| 5 | Ajouter la migration et les index | migration `0007`, test de schéma | `npm run test:integration` | `feat(b11): add search indexes` |
| 6 | Tester recherche, filtres et EXPLAIN | test d'intégration | `npm test` | `test(b11): cover search, statistics and indexes` |
| 7 | Écrire la documentation | `docs/12-*`, `docs/adr/0006-*`, `README.md`, `GUIDE.md`, `openapi.yaml` | `npm run lint && npm test && npm run build` | `docs(b11): add advanced queries chapter guide` |
| 8 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b11 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B10

**But.** Obtenir un projet identique à la fin de B10, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B11 réutilise NestJS 12,
TypeORM 1.1.4, `@nestjs/config`, `class-validator` et les outils de test de B10.
`pg_trgm` est une extension PostgreSQL, pas un paquet npm.

**Vérification.**

```bash
npm test
```

Les tests de B10 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "chore(b11): initialize chapter from b10"
```

#### Étape 2 — Typer les filtres et le DTO

**But.** Décrire une page de catalogue avec un objet clair, puis valider les
paramètres d'URL.

**Ce qui change.**

- `src/catalogue/domain/depot-materiel.ts` ajoute `ETATS_MATERIEL`,
  `TRIS_MATERIEL`, `EtatMateriel`, `TriMateriel` et `FiltresMateriels` ;
- `DepotMateriel.listerVisibles` reçoit un seul objet `FiltresMateriels` ;
- `src/catalogue/dto/lister-materiels.dto.ts` ajoute `q`, `etat` et `tri` ;
- `src/catalogue/dto/pagination.dto.spec.ts` couvre les nouvelles valeurs.

**Vérification.**

```bash
npm run test:unit
```

Les tests refusent un état inconnu, un tri inconnu et une recherche de un
caractère.

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "feat(b11): add catalogue filters"
```

#### Étape 3 — Étendre la requête du catalogue

**But.** Appliquer la recherche, les filtres et le tri dans la même requête que
la pagination.

**Ce qui change.**

- `src/catalogue/infrastructure/depot-materiel.typeorm.ts` construit la requête
  avec `QueryBuilder` ;
- la recherche utilise `LIKE` sur `lower(nom)` et `lower(description)` ;
- `echapperLike` protège les jokers ;
- le filtre par état et le tri `nom` sont ajoutés ;
- `src/catalogue/catalogue.service.ts` transmet l'objet de filtres ;
- les doublures de `catalogue.service.spec.ts` suivent le nouveau contrat.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "feat(b11): add search and sort query builder"
```

#### Étape 4 — Ajouter les statistiques

**But.** Calculer des agrégats en SQL sans charger les lignes.

**Ce qui change.**

- `src/statistiques/domain/depot-statistiques.ts` décrit les nombres exposés ;
- `src/statistiques/infrastructure/depot-statistiques.typeorm.ts` calcule les
  totaux avec `GROUP BY`, `COUNT` et une jointure externe ;
- `src/statistiques/statistiques.service.ts` et
  `src/statistiques/statistiques.controller.ts` exposent
  `GET /statistiques/materiels` ;
- `src/statistiques/statistiques.module.ts` branche TypeORM ;
- `src/app.module.ts` importe le module ;
- des tests unitaires couvrent le service et le contrôleur.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "feat(b11): add catalogue statistics"
```

#### Étape 5 — Ajouter la migration et les index

**But.** Créer les index qui servent les requêtes mesurées, sans
`synchronize: true`.

**Ce qui change.**

- `migrations/1764850600000-AjouterIndexRechercheEtStatistiques.ts` active
  `pg_trgm` ;
- elle remplace `materiel_visible_idx` par
  `materiel_visible_cree_id_idx` ;
- elle ajoute `materiel_visible_etat_cree_idx` et les deux index GIN de
  recherche ;
- `test/integration/catalogue-et-schema.integration-spec.ts` attend sept
  migrations.

**Vérification.**

```bash
npm run test:integration
```

Avec une base locale :

```bash
npm run migration:run
npm run migration:show
```

Les sept migrations doivent être marquées `[X]`.

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "feat(b11): add search indexes"
```

#### Étape 6 — Tester recherche, filtres et EXPLAIN

**But.** Prouver le comportement contre un vrai PostgreSQL et vérifier chaque
index par un plan.

**Ce qui change.** Ajout de
`test/integration/recherche-statistiques.integration-spec.ts`. Il couvre :

1. recherche dans le nom, insensible à la casse ;
2. recherche dans la description ;
3. `%` traité comme un caractère littéral ;
4. filtre par état et exclusion des fiches masquées ;
5. filtre par catégorie sans perdre les autres catégories ;
6. combinaison recherche + état + catégorie ;
7. tri par nom ;
8. pagination après filtres ;
9. refus `400` des paramètres invalides ;
10. statistiques exactes ;
11. catégorie vide avec total zéro ;
12. plans `EXPLAIN` des quatre index.

**Vérification.**

```bash
npm test
```

Résultats réels du dossier :

```text
28 fichiers / 209 tests unitaires
8 fichiers / 50 tests d'intégration
3 fichiers / 30 tests e2e
```

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "test(b11): cover search, statistics and indexes"
```

#### Étape 7 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais lu un
plan `EXPLAIN`.

**Ce qui change.** Création de `docs/12-requetes-avancees.md` et de
`docs/adr/0006-requetes-et-index.md` ; mise à jour de
`docs/00-modele-de-donnees.md`, `docs/02-migrations.md`, `README.md`,
`GUIDE.md` et `openapi.yaml`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B11-requetes-avancees
git commit -m "docs(b11): add advanced queries chapter guide"
```

#### Étape 8 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B11 comme disponible ;
`docs/VERSIONS.md` note la vérification de B11.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b11 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une page filtrée

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant CT as CatalogueController
    participant S as CatalogueService
    participant D as DepotMaterielTypeOrm
    participant P as PostgreSQL

    C->>CT: GET /materiels?q=perceuse&etat=bon&tri=nom
    CT->>CT: ListerMaterielsDto valide et nettoie
    CT->>S: listerMateriels(filtres)
    S->>D: listerVisibles(filtres)
    D->>P: SELECT ... WHERE ... LIKE ... ORDER BY ... LIMIT
    P-->>D: page + total
    D-->>S: MaterielVue[]
    S-->>CT: { elements, pagination }
    CT-->>C: enveloppe { donnees, meta }
```

Une seule requête porte les filtres, la recherche, le tri et la pagination. Le
service calcule seulement `nombre_pages`.

### `src/catalogue/domain/depot-materiel.ts`

**Rôle.** Décrire les filtres et les valeurs acceptées, sans dépendre de
TypeORM.

**Les lignes importantes.**

1. `ETATS_MATERIEL` et `TRIS_MATERIEL` sont des tableaux `as const` ;
2. `EtatMateriel` et `TriMateriel` sont les unions correspondantes ;
3. `FiltresMateriels` regroupe `page`, `taille`, `categorie`, `q`, `etat` et
   `tri` ;
4. `DepotMateriel.listerVisibles` reçoit cet objet.

**À retenir.** Un objet de filtres évite les paramètres positionnels :
`listerVisibles(1, 10, undefined, 'perceuse')` est illisible et fragile.

**Piège.** Laisser `etat: string` partout fait passer `casse` jusqu'à SQL, où
la contrainte `CHECK` refuse la requête avec une erreur peu lisible.

### `src/catalogue/dto/lister-materiels.dto.ts`

**Rôle.** Valider les paramètres d'URL avant le service.

**Les lignes importantes.**

1. `@Transform` retire les espaces et met en minuscules ;
2. `@MinLength(2)` et `@MaxLength(80)` bornent `q` ;
3. `@IsIn([...ETATS_MATERIEL])` refuse un état inconnu ;
4. `@IsIn([...TRIS_MATERIEL])` refuse un tri inconnu ;
5. `tri` vaut `recent` par défaut ;
6. `categorie` garde sa validation de slug.

**À retenir.** Un DTO protège la base et le service : le dépôt peut supposer
que `etat` vaut déjà `neuf`, `bon` ou `use`.

**Piège.** Ne pas normaliser `q` : `LIKE` sur `lower(nom)` compare une valeur
minuscule à une recherche majuscule et ne trouve rien.

### `src/catalogue/infrastructure/depot-materiel.typeorm.ts`

**Rôle.** Traduire les filtres en une requête SQL complète.

**Les lignes importantes.**

1. `createQueryBuilder('materiel')` pose l'alias principal ;
2. `leftJoinAndSelect` charge le propriétaire et les catégories ;
3. `where('materiel.masqueLe IS NULL')` exclut les fiches retirées ;
4. `distinct(true)` évite de compter deux fois un matériel qui a deux
   catégories ;
5. la jointure `categorie_filtre` filtre sans remplacer la jointure de
   chargement ;
6. `etat` est ajouté avec un paramètre nommé ;
7. `q` devient un motif `%mot%` après `echapperLike` ;
8. `ESCAPE '\'` rend les jokers littéraux ;
9. `tri` choisit l'ordre et `id` départage ;
10. `skip` et `take` paginent, `getManyAndCount` renvoie la page et le total.

**À retenir.** Le SQL est construit avec des paramètres (`:etat`, `:motif`),
jamais par concaténation de valeurs.

**Piège.** `orderBy('lower(materiel.nom)', 'ASC')` échoue avec
`"lower(materiel" alias was not found`. TypeORM attend un alias et une
propriété. On trie sur `materiel.nom`.

### `src/catalogue/catalogue.service.ts`

**Rôle.** Transmettre les filtres et calculer la pagination.

**Les lignes importantes.**

1. `listerMateriels(pagination)` appelle `depot.listerVisibles(pagination)` ;
2. `total` vient du dépôt après filtres ;
3. `nombre_pages` utilise `Math.ceil(total / taille)` ;
4. les règles de propriété de B10 restent inchangées.

**À retenir.** Le service ne refait pas le filtrage : il ne charge jamais la
table. Il décide seulement de la forme de la page.

**Piège.** Calculer `total` avant les filtres donnerait un nombre de pages
faux.

### `src/statistiques/domain/depot-statistiques.ts`

**Rôle.** Décrire les agrégats exposés.

**Les lignes importantes.**

1. `TotalParEtat` contient `etat` et `total` ;
2. `TotalParCategorie` contient `id`, `nom`, `slug` et `total` ;
3. `StatistiquesMateriels` regroupe les six nombres de la réponse ;
4. `DEPOT_STATISTIQUES` est le jeton d'injection.

**À retenir.** Le domaine ne dit pas comment compter ; il dit seulement ce que
l'API promet.

**Piège.** Exposer directement une entité TypeORM ferait sortir des colonnes
internes et couplerait le contrat à la base.

### `src/statistiques/infrastructure/depot-statistiques.typeorm.ts`

**Rôle.** Calculer les agrégats en SQL.

**Les lignes importantes.**

1. `Promise.all` lance les six calculs en parallèle ;
2. `count({ where: { masqueLe: IsNull() } })` compte les fiches visibles ;
3. `compterParEtat` fait `GROUP BY etat` et `COUNT(*)::int` ;
4. `compterParCategorie` utilise `leftJoin` avec la condition
   `masqueLe IS NULL` dans le `ON` ;
5. `COUNT(materiel.id)` compte zéro pour une catégorie sans matériel ;
6. `compterSansCategorie` fait `leftJoin` puis `categorie.id IS NULL` ;
7. `trouverDernierePublication` utilise `MAX(creeLe)` et renvoie `null` si le
   catalogue est vide ;
8. les `bigint` sont convertis en nombres à la frontière.

**À retenir.** Pour garder les zéros, la condition d'exclusion va dans le `ON`
de la jointure externe, pas dans le `WHERE`.

**Piège.** Mettre `WHERE materiel.masque_le IS NULL` après un `leftJoin`
transforme la jointure externe en jointure interne et fait disparaître les
catégories vides.

### `src/statistiques/statistiques.service.ts` et `statistiques.controller.ts`

**Rôle.** Exposer `GET /statistiques/materiels`.

**Les lignes importantes.**

1. le service injecte `DEPOT_STATISTIQUES` et délègue ;
2. le contrôleur ne contient aucune règle de calcul ;
3. la route est publique : les agrégats ne contiennent aucune donnée
   personnelle ;
4. l'enveloppe `donnees`/`meta` s'applique automatiquement.

**À retenir.** Un contrôleur mince reste facile à tester et à lire.

**Piège.** Compter dans le contrôleur rendrait le calcul impossible à réutiliser
depuis un script ou un futur cache.

### `migrations/1764850600000-AjouterIndexRechercheEtStatistiques.ts`

**Rôle.** Créer les index de B11 et activer `pg_trgm`.

**Les lignes importantes.**

1. `CREATE EXTENSION IF NOT EXISTS pg_trgm` active les trigrammes ;
2. `DROP INDEX IF EXISTS materiel_visible_idx` remplace l'ancien index ;
3. `materiel_visible_cree_id_idx` couvre le tri récent ;
4. `materiel_visible_etat_cree_idx` couvre le filtre d'état puis le tri ;
5. les deux index GIN couvrent `lower(nom)` et `lower(description)` ;
6. tous les index sont partiels (`WHERE masque_le IS NULL`) ;
7. `down` recrée l'ancien index et supprime l'extension.

**À retenir.** Un index doit répondre à une requête. Le guide montre le plan
qui l'utilise.

**Piège.** Créer un index sur `nom` sans `lower` ne sert pas la requête qui
compare `lower(nom)`.

### `test/integration/recherche-statistiques.integration-spec.ts`

**Rôle.** Prouver la recherche, les filtres, les statistiques et les index
contre un vrai PostgreSQL.

**Les lignes importantes.**

1. `preparerCatalogue` crée deux propriétaires, trois catégories et huit
   matériels dont un masqué ;
2. les tests appellent les routes HTTP comme un client ;
3. `q=100%25` vérifie l'échappement du joker ;
4. les statistiques attendues sont exactes : 7 visibles, 5 `bon`, 1 `neuf`,
   1 `use`, 3 sans catégorie ;
5. le test de catégorie vide crée une catégorie sans matériel et attend un
   total de zéro ;
6. le test `EXPLAIN` insère 20 000 lignes, lance `VACUUM (ANALYZE)`, ouvre une
   transaction, force `enable_seqscan = off` et lit les plans JSON ;
7. chaque plan doit contenir le nom de l'index attendu.

**À retenir.** Un test d'index ne vérifie pas seulement que la requête marche :
il vérifie que le planificateur peut utiliser l'index.

**Piège.** Tester `EXPLAIN` sur trois lignes ne prouve rien : PostgreSQL
préfère un parcours séquentiel sur une petite table.

### `docs/12-requetes-avancees.md` et `docs/adr/0006-requetes-et-index.md`

**Rôle.** Approfondir les notions et garder la décision.

**Les lignes importantes.**

1. la note explique `QueryBuilder`, l'échappement, les index et `EXPLAIN` ;
2. elle montre les plans réels des quatre index ;
3. l'ADR compare `LIKE`, la recherche plein texte et les index ;
4. l'ADR rappelle que les décisions de conception ne changent pas.

**À retenir.** Une décision d'index doit être relue avec la requête et le plan,
pas seulement avec le nom de l'index.

**Piège.** Ajouter un index « pour aller plus vite » sans plan ni mesure crée
une dette cachée.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `"lower(materiel" alias was not found` | expression passée à `orderBy` | trier sur `materiel.nom` ou passer par `addSelect` |
| `q=100%` renvoie tout le catalogue | jokers non échappés | échapper `\`, `%`, `_` et ajouter `ESCAPE` |
| La recherche ne trouve rien en majuscules | `q` non normalisé | mettre `q` en minuscules dans le DTO |
| L'index trigramme n'apparaît pas dans le plan | table trop petite | garnir la table et `VACUUM (ANALYZE)` |
| `extension "pg_trgm" is not available` | extension absente | installer `postgresql-contrib` ou utiliser `embedded-postgres` |
| Le filtre par catégorie perd les autres catégories | condition sur l'alias de chargement | garder une jointure de filtre séparée |
| Une catégorie vide disparaît des stats | `WHERE` sur la table jointe | mettre la condition dans le `ON` |
| `COUNT` revient en chaîne | `bigint` PostgreSQL | caster en `::int` |
| Le total de pagination est faux | comptage avant filtres | compter après les `WHERE` |
| Les pages changent d'ordre | départage absent | ajouter `id` au tri |
| `operator does not exist: text ~~ ...` | expression d'index différente de la requête | aligner `lower(...)` des deux côtés |
| Le test `EXPLAIN` échoue sur un petit jeu | planificateur séquentiel légitime | insérer beaucoup de lignes et forcer `enable_seqscan = off` |
| `migrations` attend toujours 6 lignes | test de B10 non mis à jour | attendre 7 migrations |
| Le test d'intégration reste bloqué | port `55432` déjà utilisé | arrêter l'autre exécution |

### Pourquoi `orderBy('lower(...)')` échoue

TypeORM lit la chaîne `lower(materiel.nom)` comme un alias suivi d'une
propriété. Il cherche un alias nommé `lower(materiel`, ne le trouve pas et lève :

```text
TypeORMError: "lower(materiel" alias was not found. Maybe you forgot to join it?
```

La correction est de trier sur la colonne :

```ts
requete.orderBy('materiel.nom', 'ASC').addOrderBy('materiel.id', 'ASC');
```

C'est une vraie erreur rencontrée pendant l'écriture de ce chapitre.

### Voir un vrai plan

Avec une base locale qui contient les données de démonstration :

```bash
psql "$DATABASE_URL" -c "EXPLAIN (COSTS OFF)
SELECT id FROM materiel
 WHERE masque_le IS NULL
 ORDER BY cree_le DESC, id DESC
 LIMIT 10;"
```

Sur une petite table, la réponse peut être un `Seq Scan`. C'est normal. Le test
d'intégration garnit la table avec 20 000 lignes et force
`enable_seqscan = off` pour prouver que l'index existe.

### Pourquoi `pg_trgm` et pas un index B-tree

Un index B-tree sur `nom` sait chercher `LIKE 'perce%'` (préfixe). Il ne sait
pas chercher `LIKE '%percussion%'` (n'importe où). `pg_trgm` découpe le texte en
groupes de trois caractères et un index GIN retrouve les lignes qui contiennent
ces groupes. C'est ce qui rend la recherche non ancrée utilisable.

## 6. Exercice corrigé

### Énoncé

Ajoute une route publique `GET /statistiques/proprietaires` qui renvoie les
**cinq propriétaires** ayant le plus de matériels visibles.

```text
GET /statistiques/proprietaires
```

- la route ne compte que les matériels dont `masque_le` est nul ;
- elle renvoie `proprietaire_id`, `nom` et `total` ;
- elle trie par total décroissant, puis par nom croissant ;
- elle limite à cinq lignes ;
- un test unitaire et un test d'intégration couvrent le résultat.

### Contraintes

- [ ] `TotalParProprietaire` est ajouté au domaine des statistiques ;
- [ ] `DepotStatistiques` reçoit `listerProprietaires(limite)` ;
- [ ] l'adaptateur TypeORM utilise `innerJoin`, `groupBy` et `orderBy` ;
- [ ] `StatistiquesService` et `StatistiquesController` exposent la route ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

La jointure `materiel.proprietaire` existe depuis B09. Utilise
`COUNT(materiel.id)::int`, `groupBy('proprietaire.id')`,
`addGroupBy('proprietaire.nom')` et `limit(limite)`. L'index
`materiel_proprietaire_id_idx` existe déjà depuis B02.

### Correction

**1. Le domaine.**

```ts
// src/statistiques/domain/depot-statistiques.ts
export interface TotalParProprietaire {
  proprietaire_id: number;
  nom: string;
  total: number;
}

export interface DepotStatistiques {
  calculerMateriels(): Promise<StatistiquesMateriels>;
  listerProprietaires(limite: number): Promise<TotalParProprietaire[]>;
}
```

**2. L'adaptateur TypeORM.**

```ts
// src/statistiques/infrastructure/depot-statistiques.typeorm.ts
async listerProprietaires(
  limite: number,
): Promise<TotalParProprietaire[]> {
  const lignes = await this.materiels
    .createQueryBuilder('materiel')
    .innerJoin('materiel.proprietaire', 'proprietaire')
    .select('proprietaire.id', 'proprietaire_id')
    .addSelect('proprietaire.nom', 'nom')
    .addSelect('COUNT(materiel.id)::int', 'total')
    .where('materiel.masqueLe IS NULL')
    .groupBy('proprietaire.id')
    .addGroupBy('proprietaire.nom')
    .orderBy('COUNT(materiel.id)', 'DESC')
    .addOrderBy('proprietaire.nom', 'ASC')
    .limit(limite)
    .getRawMany<{
      proprietaire_id: string;
      nom: string;
      total: number;
    }>();

  return lignes.map((ligne) => ({
    proprietaire_id: Number(ligne.proprietaire_id),
    nom: ligne.nom,
    total: Number(ligne.total),
  }));
}
```

**3. Le service.**

```ts
// src/statistiques/statistiques.service.ts
listerProprietaires(): Promise<TotalParProprietaire[]> {
  return this.depot.listerProprietaires(5);
}
```

**4. Le contrôleur.**

```ts
// src/statistiques/statistiques.controller.ts
@Get('proprietaires')
async proprietaires(): Promise<TotalParProprietaire[]> {
  return this.statistiques.listerProprietaires();
}
```

**5. Le test unitaire.**

```ts
// src/statistiques/statistiques.service.spec.ts
it('demande les cinq premiers propriétaires', async () => {
  const listerProprietaires = vi
    .fn()
    .mockResolvedValue([
      { proprietaire_id: 1, nom: 'Camille', total: 3 },
    ]);
  const service = new StatistiquesService({
    calculerMateriels: vi.fn(),
    listerProprietaires,
  });

  await expect(service.listerProprietaires()).resolves.toHaveLength(1);
  expect(listerProprietaires).toHaveBeenCalledWith(5);
});
```

**6. Le test d'intégration.**

```ts
// test/integration/recherche-statistiques.integration-spec.ts
it('classe les propriétaires par nombre de matériels visibles', async () => {
  const camille = await creerUtilisateur(contexte.base.dataSource, {
    email: 'camille@exemple.test',
    nom: 'Camille',
  });
  const alex = await creerUtilisateur(contexte.base.dataSource, {
    email: 'alex@exemple.test',
    nom: 'Alex',
  });

  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Perceuse',
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Scie',
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Raclette',
  });
  await creerMateriel(contexte.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Fondue',
    masqueLe: new Date('2026-12-01T10:00:00Z'),
  });

  const reponse = await request(contexte.app.getHttpServer()).get(
    '/statistiques/proprietaires',
  );

  expect(reponse.status).toBe(200);
  expect(reponse.body.donnees).toEqual([
    { proprietaire_id: Number(camille.id), nom: 'Camille', total: 2 },
    { proprietaire_id: Number(alex.id), nom: 'Alex', total: 1 },
  ]);
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et le propriétaire dont tous les matériels sont
masqués n'apparaît pas.

### Ce que l'exercice apprend

Une statistique est une requête d'agrégation, pas une boucle JavaScript. La
jointure vers `proprietaire` existe déjà : on peut grouper dessus sans ajouter
de table. L'index `materiel_proprietaire_id_idx` de B02 sert déjà ce type de
requête.

## 7. Pour aller plus loin

- **TypeORM — Select using Query Builder** —
  <https://typeorm.io/docs/query-builder/select-query-builder> — les alias, les
  paramètres, `skip`/`take`, `groupBy` et les résultats bruts.
- **PostgreSQL 18 — 14.1. Using EXPLAIN** —
  <https://www.postgresql.org/docs/18/using-explain.html> — lire un plan, les
  nœuds de scan et les options `ANALYZE`/`BUFFERS`.
- **PostgreSQL 18 — F.35. pg_trgm** —
  <https://www.postgresql.org/docs/18/pgtrgm.html> — les trigrammes, les
  opérateurs et les index GiST/GIN pour `LIKE` et `ILIKE`.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `cp .env.example .env` suffit à préparer une machine de développement.
- [ ] Les sept migrations sont appliquées et `synchronize: false` reste vrai.
- [ ] `GET /materiels?q=perceuse` cherche dans le nom et la description.
- [ ] `q=100%` traite le pourcentage comme un caractère littéral.
- [ ] `GET /materiels?etat=bon` filtre sans afficher les fiches masquées.
- [ ] `GET /materiels?categorie=jardin` garde les autres catégories de la fiche.
- [ ] `GET /materiels?tri=nom` trie par nom avec `id` comme départage.
- [ ] La pagination compte le total après les filtres.
- [ ] `GET /statistiques/materiels` renvoie les six agrégats.
- [ ] Une catégorie vide apparaît avec un total de zéro.
- [ ] Les quatre index sont utilisés dans les plans `EXPLAIN` du test.
- [ ] `npm run lint` passe.
- [ ] `npm run test:unit` passe (28 fichiers, 209 tests).
- [ ] `npm run test:cov` respecte les seuils `95 / 90 / 95 / 95` :
      statements 100 %, branches 91,87 %, functions 100 %, lines 100 %.
- [ ] `npm run test:integration` passe (8 fichiers, 50 tests).
- [ ] `npm run test:e2e` passe (3 fichiers, 30 tests).
- [ ] `npm test` passe (209 unitaires, 50 intégration, 30 e2e).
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
- [ ] Les décisions validées de B05, B08, B09 et B10 sont conservées sans
      changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B10 — Droits : admin et utilisateur](../B10-droits/GUIDE.md) · **Étape suivante :** [B12 — Mise en production](../B12-mise-en-production/GUIDE.md)
<!-- parcours-nav-footer:end -->
