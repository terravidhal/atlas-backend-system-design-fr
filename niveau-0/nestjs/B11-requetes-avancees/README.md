# Chapitre B11 — Requêtes avancées

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B10 : authentification, session serveur, configuration validée,
migrations, relations TypeORM, droits `utilisateur`/`admin`, tests unitaires,
tests d'intégration et tests e2e. B11 ajoute une recherche dans le catalogue,
des filtres combinables, un tri, des statistiques agrégées et des index dont
l'usage est prouvé par `EXPLAIN`.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de requête,
d'index et de plan sont détaillées dans
[`docs/12-requetes-avancees.md`](docs/12-requetes-avancees.md). Le choix des
index et des statistiques est consigné dans
[`docs/adr/0006-requetes-et-index.md`](docs/adr/0006-requetes-et-index.md).

## Objectif

À la fin de ce chapitre :

- on écrit une requête `SELECT` avec `QueryBuilder` au lieu d'empiler des
  `find` ;
- on recherche un mot dans le nom et la description sans être sensible à la
  casse ;
- on combine recherche, état, catégorie, tri et pagination dans une seule
  requête ;
- on échappe les jokers `%` et `_` d'une recherche saisie par un utilisateur ;
- on expose `GET /statistiques/materiels` avec des agrégats calculés en SQL ;
- on explique chaque index ajouté par un plan `EXPLAIN` réel ;
- on garde `synchronize: false` : les index arrivent par migration ;
- les tests unitaires, d'intégration et e2e passent ;
- les décisions de conception restent inchangées.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B10**.
- Aucune base n'est nécessaire pour `npm run test:unit`. Les commandes
  `npm run test:integration`, `npm run test:e2e` et `npm test` démarrent un
  PostgreSQL jetable avec `embedded-postgres` ; Docker reste optionnel.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer

```bash
npm ci
```

B11 n'ajoute aucune dépendance npm. Il utilise `pg_trgm`, une extension fournie
avec PostgreSQL, et le `QueryBuilder` déjà présent dans TypeORM 1.1.4.

### 2. Préparer la configuration locale

```bash
cp .env.example .env
```

Le fichier `.env` est ignoré par Git. Seul `.env.example` est versionné, et il
ne contient que des valeurs de développement.

### 3. Démarrer PostgreSQL

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

### 4. Appliquer la migration et le seed

```bash
npm run migration:run
npm run seed
```

La septième migration active `pg_trgm` et crée les index de recherche et de
tri. Le seed crée trois catégories et quatre matériels, dont un masqué.

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal, essaie la recherche, les filtres et les statistiques :

```bash
curl -s 'http://localhost:3000/materiels?q=perceuse'
curl -s 'http://localhost:3000/materiels?etat=bon&categorie=outillage'
curl -s 'http://localhost:3000/materiels?tri=nom&page=1&taille=2'
curl -s 'http://localhost:3000/statistiques/materiels'
```

Avec le seed, la recherche `perceuse` renvoie la perceuse de Camille. Le filtre
`categorie=outillage` renvoie les objets classés dans cette catégorie, sans
perdre leurs autres catégories dans la réponse.

### 6. Lancer les tests

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

`npm test` exécute dans l'ordre les tests unitaires, les tests d'intégration et
les tests e2e. Le test d'intégration `recherche-statistiques` insère 20 000
lignes et lit de vrais plans `EXPLAIN` : c'est le test le plus long.

## Routes

| Méthode | Route | Accès | Réponse | Rôle |
|---|---|---|---|---|
| `GET` | `/sante` | public | enveloppe `{statut:"ok"}` | vérifier que l'API répond |
| `POST` | `/utilisateurs` | public | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs` | admin | page de comptes ou `401`/`403` | lister les comptes |
| `GET` | `/utilisateurs/{id}` | public | un compte ou `400`/`404` | lire un compte |
| `POST` | `/sessions` | public | une session ou `400`/`401`/`429` | se connecter |
| `GET` | `/sessions/moi` | session | la session courante ou `401` | route protégée |
| `DELETE` | `/sessions` | session | `204` ou `401` | se déconnecter |
| `GET` | `/materiels?page=&taille=&categorie=&q=&etat=&tri=` | public | page filtrée | lire le catalogue |
| `GET` | `/materiels/{id}` | public | une fiche ou `404` | lire une fiche |
| `POST` | `/materiels` | session | le matériel créé ou `401` | publier un matériel |
| `PATCH` | `/materiels/{id}` | propriétaire ou admin | le matériel modifié ou `401`/`403`/`404` | modifier |
| `DELETE` | `/materiels/{id}` | propriétaire ou admin | `204` ou `401`/`403`/`404` | retirer du catalogue |
| `GET` | `/statistiques/materiels` | public | agrégats du catalogue visible | lire les chiffres |

### Les paramètres du catalogue

| Paramètre | Valeurs | Effet |
|---|---|---|
| `page` | entier ≥ 1 | page demandée, défaut `1` |
| `taille` | entier de 1 à 50 | éléments par page, défaut `10` |
| `categorie` | slug en minuscules, chiffres et tirets | garde les matériels de cette catégorie |
| `q` | 2 à 80 caractères | cherche dans le nom et la description |
| `etat` | `neuf`, `bon` ou `use` | garde un état précis |
| `tri` | `recent` ou `nom` | trie par date décroissante ou par nom |

Les filtres se combinent. `GET /materiels?q=raclette&etat=neuf&tri=nom`
applique les trois dans la même requête SQL.

## Ce que B11 ajoute

### Recherche

La recherche utilise un motif paramétré et `LIKE` sur `lower(nom)` et
`lower(description)`. Les jokers `%`, `_` et l'antislash saisis par
l'utilisateur sont échappés : `q=100%` cherche le texte littéral `100%`, pas
« tout le catalogue ». Une recherche de moins de deux caractères est refusée en
`400`.

### Statistiques

`GET /statistiques/materiels` renvoie :

- le nombre de matériels visibles ;
- le nombre total de catégories ;
- le total par état ;
- le total par catégorie, y compris les catégories sans matériel visible ;
- le nombre de matériels sans catégorie ;
- la date de la dernière publication visible.

Les agrégats sont calculés par `GROUP BY` et `COUNT` en base. Aucune ligne n'est
chargée en mémoire pour compter.

### Index

La migration `0007` ajoute quatre index et remplace l'ancien index partiel
`materiel_visible_idx` :

| Index | Requête visée |
|---|---|
| `materiel_visible_cree_id_idx` | catalogue trié par date, ordre total stable |
| `materiel_visible_etat_cree_idx` | filtre par état puis tri par date |
| `materiel_nom_recherche_trgm_idx` | recherche `%mot%` dans le nom |
| `materiel_description_recherche_trgm_idx` | recherche `%mot%` dans la description |

Chaque index est vérifié par un test qui lit un plan `EXPLAIN (FORMAT JSON)`
sur une base garnie de 20 000 lignes. Les plans réels sont dans le `GUIDE.md`.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run build` | compile dans `dist/` |
| `npm run lint` | analyse le code |
| `npm test` | tests unitaires, puis intégration, puis e2e |
| `npm run test:unit` | tests unitaires seulement |
| `npm run test:cov` | tests unitaires avec couverture et seuils |
| `npm run test:integration` | tests d'intégration avec un PostgreSQL jetable |
| `npm run test:e2e` | tests e2e avec un PostgreSQL jetable |
| `npm run typecheck` | vérifie les types |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run migration:run` | applique les migrations |
| `npm run migration:revert` | annule la dernière migration |
| `npm run migration:create` | crée un fichier de migration vide |
| `npm run seed` | insère les données de démonstration |
| `npm run db:start` | démarre `embedded-postgres` |
| `npm run db:stop` | arrête la base démarrée par `db:start` |

## Structure

```text
B11-requetes-avancees/
  src/
    main.ts                             démarre Nest et branche la configuration
    app.module.ts                       module racine, importe StatistiquesModule
    config/                             environnements, base, validation
    common/                             erreurs, filtres, interception, sérialisation
    base-de-donnees/entites/            utilisateur, matériel, emprunt, catégorie, sessions
    utilisateurs/                       comptes et rôles
    auth/                               connexion, session, gardes
    catalogue/
      catalogue.controller.ts           GET avec filtres, POST, PATCH, DELETE
      catalogue.service.ts              pagination et droits
      dto/pagination.dto.ts             page et taille
      dto/lister-materiels.dto.ts       q, état, catégorie, tri
      domain/depot-materiel.ts          filtres typés et contrat du dépôt
      infrastructure/depot-materiel.typeorm.ts  QueryBuilder, recherche, tri
    statistiques/
      statistiques.controller.ts        GET /statistiques/materiels
      statistiques.service.ts           expose le contrat du dépôt
      domain/depot-statistiques.ts      types des agrégats
      infrastructure/depot-statistiques.typeorm.ts  GROUP BY et COUNT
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
    base-de-donnees.e2e-spec.ts         catalogue, migrations, contraintes
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    auth.e2e-spec.ts                    authentification
    integration/
      recherche-statistiques.integration-spec.ts   NOUVEAU : q, filtres, stats, EXPLAIN
      ...                               autres fichiers de B07 à B10
  docs/
    12-requetes-avancees.md             NOUVEAU : query builder, index, EXPLAIN
    adr/0006-requetes-et-index.md       NOUVEAU : décision de B11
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

## Versions

Les versions sont figées et vérifiées le 6 décembre 2026. B11 n'ajoute aucune
dépendance npm. `pg_trgm` est une extension de PostgreSQL 18.7, pas un paquet
Node.

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| Node.js utilisé pour la vérification | `24.22.1` |
| `@nestjs/core` | `12.6.3` |
| `typeorm` | `1.1.4` |
| `@nestjs/typeorm` | `12.0.3` |
| `pg` | `8.23.1` |
| `@nestjs/config` | `12.1.1` |
| `argon2` | `0.45.2` |
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
| `tsx` | `4.23.15` |
| Vitest | `5.1.2` |
| PostgreSQL | `18.7` |
| `embedded-postgres` (option locale) | `18.7.0-beta.19` |
| `pg_trgm` | extension fournie avec PostgreSQL 18.7 |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

Commandes rejouées dans ce dossier, avec Node **24.22.1** :

```text
npm ci              : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint        : OK
npm run test:unit   : 28 fichiers, 209 tests passés
npm run test:cov    : 100 % statements (328/328), 91,87 % branches (181/197),
                      100 % functions (101/101), 100 % lines (326/326)
npm run test:integration : 8 fichiers, 50 tests passés
npm run test:e2e    : 3 fichiers, 30 tests passés
npm test            : 28 fichiers / 209 tests unitaires,
                      8 fichiers / 50 tests d'intégration,
                      3 fichiers / 30 tests e2e
npm run build       : OK
npm run typecheck   : OK
```

Les tests d'intégration et e2e utilisent un PostgreSQL 18.7 jetable démarré par
`embedded-postgres` sur le port `55432`. Docker n'est pas nécessaire.

Les tests de B11 couvrent :

- la recherche insensible à la casse dans le nom et la description ;
- l'échappement du joker `%` ;
- les filtres `etat` et `categorie` ;
- la combinaison recherche + état + catégorie ;
- le tri par nom et la pagination après filtres ;
- les refus `400` d'un état, d'un tri ou d'une recherche invalides ;
- les statistiques exactes du catalogue visible ;
- une catégorie vide affichée avec un total de zéro ;
- les plans `EXPLAIN` des quatre index ajoutés.

## Décisions

- Le catalogue utilise une seule méthode de dépôt `listerVisibles(filtres)` :
  un objet de filtres évite les paramètres positionnels fragiles.
- La recherche est un `LIKE` paramétré sur `lower(nom)` et
  `lower(description)`, avec `ESCAPE` pour les jokers.
- `pg_trgm` et deux index GIN servent les recherches `%mot%`.
- Deux index partiels B-tree servent le tri récent et le filtre par état.
- Les statistiques sont calculées en SQL avec `GROUP BY`, jamais en mémoire.
- Les catégories sans matériel visible restent dans les statistiques avec zéro.
- La migration `0007` remplace `materiel_visible_idx` par un index composite.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B11 ne fait pas

- Aucune recherche plein texte avec dictionnaire français (`to_tsvector`) :
  B11 reste sur `LIKE` et `pg_trgm`.
- Aucune recherche insensible aux accents : `echelle` ne trouve pas `Échelle`.
- Aucun cache de statistiques : les agrégats sont recalculés à chaque appel.
- Aucun tri par pertinence : `tri` vaut seulement `recent` ou `nom`.
- Aucun filtre par propriétaire ni par plage de dates.
- Aucune pagination par curseur : on garde `page` et `taille` de B04.
- Aucune route d'emprunt : elle reste à venir.
- Aucun changement aux seuils de sécurité de B05.

## Sources

Consultées le 6 décembre 2026.

- TypeORM — Select using Query Builder :
  <https://typeorm.io/docs/query-builder/select-query-builder>
- TypeORM — Indexes : <https://typeorm.io/docs/indexes>
- PostgreSQL 18 — 14.1. Using EXPLAIN :
  <https://www.postgresql.org/docs/18/using-explain.html>
- PostgreSQL 18 — Chapter 11. Indexes :
  <https://www.postgresql.org/docs/18/indexes.html>
- PostgreSQL 18 — 11.3. Multicolumn Indexes :
  <https://www.postgresql.org/docs/18/indexes-multicolumn.html>
- PostgreSQL 18 — 11.8. Partial Indexes :
  <https://www.postgresql.org/docs/18/indexes-partial.html>
- PostgreSQL 18 — F.35. pg_trgm — support for similarity of text using
  trigram matching : <https://www.postgresql.org/docs/18/pgtrgm.html>
- PostgreSQL 18 — 9.7. Pattern Matching :
  <https://www.postgresql.org/docs/18/functions-matching.html>
- PostgreSQL 18 — 9.21. Aggregate Functions :
  <https://www.postgresql.org/docs/18/functions-aggregate.html>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
