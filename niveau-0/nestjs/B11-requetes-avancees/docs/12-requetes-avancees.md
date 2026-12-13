# Requêtes avancées — recherche, filtres, statistiques et index

> **Date** : 6 décembre 2026.
> **Périmètre** : chapitre B11. On part du catalogue paginé de B10 et on lui
> ajoute une recherche, des filtres combinables, un tri, des statistiques et
> quatre index prouvés par `EXPLAIN`.

## 1. Pourquoi une seule requête

Une page de catalogue répond à plusieurs questions à la fois :

- quels matériels sont visibles ?
- lesquels contiennent ce mot ?
- lesquels ont cet état ou cette catégorie ?
- dans quel ordre ?
- quelle page ?

Si on répond à ces questions avec plusieurs `find` puis des `filter` en
JavaScript, l'API charge toute la table pour n'afficher que dix lignes. Le coût
augmente avec le catalogue, pas avec la page.

`QueryBuilder` construit **une** requête SQL. La base fait le tri, le filtre, la
recherche, le comptage et la pagination. Le service ne reçoit que la page.

```ts
const requete = this.depot
  .createQueryBuilder('materiel')
  .leftJoinAndSelect('materiel.proprietaire', 'proprietaire')
  .leftJoinAndSelect('materiel.categories', 'categorie')
  .where('materiel.masqueLe IS NULL');
```

Les alias (`materiel`, `proprietaire`, `categorie`) sont les noms utilisés dans
le SQL généré. Les propriétés TypeORM (`masqueLe`, `creeLe`) sont traduites vers
les colonnes (`masque_le`, `cree_le`).

## 2. Un objet de filtres, pas sept paramètres

```ts
export interface FiltresMateriels {
  page: number;
  taille: number;
  categorie?: string;
  q?: string;
  etat?: EtatMateriel;
  tri: TriMateriel;
}
```

L'ancienne méthode `listerVisibles(page, taille, categorie)` devient
`listerVisibles(filtres)`. Ajouter `q`, `etat` ou `tri` ne casse pas l'ordre des
arguments et ne force pas à modifier chaque appelant.

Le DTO `ListerMaterielsDto` valide les paramètres d'URL avant le service :

- `q` : 2 à 80 caractères, nettoyé puis minuscule ;
- `etat` : `neuf`, `bon` ou `use` ;
- `tri` : `recent` (défaut) ou `nom` ;
- `categorie` : slug en minuscules, chiffres et tirets.

Un paramètre inconnu ou une valeur hors liste donne `400`. C'est le
`ValidationPipe` de B04 qui s'en charge.

## 3. Recherche et échappement des jokers

La recherche compare `lower(nom)` et `lower(description)` à un motif :
`%mot%`. Le mot vient d'une valeur paramétrée, jamais d'une concaténation.

```ts
const motif = `%${echapperLike(filtres.q)}%`;

requete.andWhere(
  "(lower(materiel.nom) LIKE :motif ESCAPE '\\' " +
    "OR lower(materiel.description) LIKE :motif ESCAPE '\\')",
  { motif },
);
```

`echapperLike` préfixe d'un antislash les caractères `\`, `%` et `_` :

```ts
function echapperLike(texte: string): string {
  return texte.replace(/[\\%_]/g, '\\$&');
}
```

Sans cet échappement, `q=100%` deviendrait `%100%%`, c'est-à-dire « tout ce qui
contient 100, suivi de n'importe quoi ». Avec `ESCAPE`, le `%` saisi reste un
caractère littéral. Le test d'intégration le prouve : `q=100%` ne renvoie que
`Rabais 100%`, pas `Rabais 200%`.

**Limite assumée.** La recherche ne replie pas les accents : `echelle` ne
trouve pas `Échelle`. `lower` change la casse, pas les diacritiques. Une
évolution possible est l'extension `unaccent` avec une fonction `IMMUTABLE` et
un index d'expression ; elle n'est pas dans B11.

## 4. Filtres et tri

Le filtre par catégorie utilise une jointure **de filtre** séparée de la
jointure de chargement :

```ts
requete.innerJoin(
  'materiel.categories',
  'categorie_filtre',
  'categorie_filtre.slug = :categorie',
  { categorie: filtres.categorie },
);
```

Si on mettait la condition sur l'alias de chargement `categorie`, TypeORM ne
chargerait que la catégorie filtrée. La réponse perdrait les autres catégories
du matériel. Le test vérifie qu'un matériel filtré sur `jardin` renvoie aussi
`outillage` dans `categories`.

Le filtre d'état est une égalité simple :

```ts
requete.andWhere('materiel.etat = :etat', { etat: filtres.etat });
```

Le tri reste borné à deux choix :

```ts
if (filtres.tri === 'nom') {
  requete.orderBy('materiel.nom', 'ASC').addOrderBy('materiel.id', 'ASC');
} else {
  requete
    .orderBy('materiel.creeLe', 'DESC')
    .addOrderBy('materiel.id', 'DESC');
}
```

`id` sert de départage. Sans lui, deux lignes créées à la même milliseconde
pourraient changer d'ordre entre deux pages.

**Piège TypeORM.** Écrire `orderBy('lower(materiel.nom)', 'ASC')` échoue :
TypeORM lit `lower(materiel` comme un alias. Pour trier sur une expression, il
faut passer par `addSelect` et un alias, ou trier sur la colonne et laisser la
collation faire son travail. B11 choisit la colonne `nom`.

## 5. Pagination

```ts
requete.skip((filtres.page - 1) * filtres.taille).take(filtres.taille);
```

`skip` et `take` sont préférés à `offset` et `limit` : avec des jointures,
TypeORM construit une sous-requête qui pagine les identifiants, puis recharge
les relations de la page. C'est le comportement attendu depuis B09.

Le total vient de `getManyAndCount()`. Il compte les lignes **après** les
filtres, pas seulement la page. Le service calcule :

```ts
nombre_pages: Math.ceil(total / filtres.taille)
```

## 6. Index et plans EXPLAIN

Un index n'est pas une décoration. B11 ajoute quatre index et vérifie chacun
par un plan. Les plans ci-dessous ont été obtenus sur PostgreSQL 18.7, avec
20 000 matériels visibles, après `VACUUM (ANALYZE)`, et avec
`SET LOCAL enable_seqscan = off` pour révéler l'index disponible. Sur une
petite table, un parcours séquentiel peut être légitime.

### 6.1 Catalogue trié par date

```sql
CREATE INDEX materiel_visible_cree_id_idx
  ON materiel (cree_le DESC, id DESC)
  WHERE masque_le IS NULL;
```

```sql
EXPLAIN (COSTS OFF)
SELECT id FROM materiel
 WHERE masque_le IS NULL
 ORDER BY cree_le DESC, id DESC
 LIMIT 10;
```

```text
Limit
  ->  Index Only Scan using materiel_visible_cree_id_idx on materiel
```

L'index partiel ne contient que les fiches visibles. Son ordre est exactement
celui du `ORDER BY`, donc PostgreSQL n'a pas besoin de trier. `Index Only Scan`
signifie que les colonnes demandées (`id`, `cree_le`) sont dans l'index.

### 6.2 Filtre par état

```sql
CREATE INDEX materiel_visible_etat_cree_idx
  ON materiel (etat, cree_le DESC, id DESC)
  WHERE masque_le IS NULL;
```

```sql
EXPLAIN (COSTS OFF)
SELECT id FROM materiel
 WHERE masque_le IS NULL AND etat = 'bon'
 ORDER BY cree_le DESC, id DESC
 LIMIT 10;
```

```text
Limit
  ->  Index Only Scan using materiel_visible_etat_cree_idx on materiel
        Index Cond: (etat = 'bon'::text)
```

La colonne d'égalité (`etat`) vient en premier. Les colonnes de tri suivent.
L'index sert à la fois le filtre et l'ordre.

### 6.3 Recherche trigramme

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX materiel_nom_recherche_trgm_idx
  ON materiel USING gin (lower(nom) gin_trgm_ops)
  WHERE masque_le IS NULL;

CREATE INDEX materiel_description_recherche_trgm_idx
  ON materiel USING gin (lower(description) gin_trgm_ops)
  WHERE masque_le IS NULL;
```

```sql
EXPLAIN (COSTS OFF)
SELECT id FROM materiel
 WHERE masque_le IS NULL
   AND (lower(nom) LIKE '%percussion%' ESCAPE '\'
        OR lower(description) LIKE '%percussion%' ESCAPE '\');
```

```text
Bitmap Heap Scan on materiel
  Recheck Cond: (((lower(nom) ~~ '%percussion%'::text) AND (masque_le IS NULL)) OR ((lower(description) ~~ '%percussion%'::text) AND (masque_le IS NULL)))
  ->  BitmapOr
        ->  Bitmap Index Scan on materiel_nom_recherche_trgm_idx
              Index Cond: (lower(nom) ~~ '%percussion%'::text)
        ->  Bitmap Index Scan on materiel_description_recherche_trgm_idx
              Index Cond: (lower(description) ~~ '%percussion%'::text)
```

`pg_trgm` découpe le texte en groupes de trois caractères. Un index GIN sait
retrouver les lignes qui contiennent les trigrammes du motif, même quand le
motif commence par `%`. C'est ce qu'un index B-tree ne sait pas faire.

`ILIKE` fonctionnerait aussi, mais la colonne est déjà mise en minuscules par
`lower`. Utiliser `LIKE` sur une expression `lower(...)` rend l'index
d'expression explicite et reproductible.

### 6.4 Filtre par catégorie

L'index existant depuis B09 sert la jointure :

```sql
CREATE INDEX materiel_categorie_categorie_id_idx
  ON materiel_categorie (categorie_id);
```

```sql
EXPLAIN (COSTS OFF)
SELECT m.id
  FROM materiel m
  JOIN materiel_categorie mc ON mc.materiel_id = m.id
  JOIN categorie c ON c.id = mc.categorie_id
 WHERE m.masque_le IS NULL AND c.slug = 'outillage';
```

```text
Nested Loop
  Join Filter: (mc.categorie_id = c.id)
  ->  Index Scan using categorie_pkey on categorie c
        Filter: (slug = 'outillage'::text)
  ->  Hash Join
        Hash Cond: (m.id = mc.materiel_id)
        ->  Index Only Scan using materiel_visible_cree_id_idx on materiel m
        ->  Hash
              ->  Index Scan using materiel_categorie_categorie_id_idx on materiel_categorie mc
```

Le plan dépend des statistiques et de la sélectivité. Ici, la catégorie
contient beaucoup de matériels : PostgreSQL choisit de parcourir la table des
liaisons par l'index de `categorie_id`, puis de rejoindre les matériels. Sur une
catégorie plus rare, il pourrait commencer par la catégorie.

### 6.5 Statistiques

Les statistiques n'ont pas besoin d'un index dédié. Le plan observé pour
`GROUP BY etat` utilise l'index partiel du catalogue visible :

```text
HashAggregate
  Group Key: etat
  ->  Bitmap Heap Scan on materiel
        Recheck Cond: (masque_le IS NULL)
        ->  Bitmap Index Scan on materiel_visible_cree_id_idx
```

Le chiffre est calculé par la base. Le jour où le catalogue sera très grand,
un index couvrant `(etat)` pourra permettre un `Index Only Scan` ; on ne
l'ajoute pas sans mesure.

## 7. Statistiques SQL

Le module `statistiques` sépare le contrat (`DepotStatistiques`), le service et
l'adaptateur TypeORM.

```ts
export interface StatistiquesMateriels {
  total_visibles: number;
  total_categories: number;
  par_etat: TotalParEtat[];
  par_categorie: TotalParCategorie[];
  sans_categorie: number;
  derniere_publication_le: string | null;
}
```

### Total par état

```ts
const lignes = await this.materiels
  .createQueryBuilder('materiel')
  .select('materiel.etat', 'etat')
  .addSelect('COUNT(*)::int', 'total')
  .where('materiel.masqueLe IS NULL')
  .groupBy('materiel.etat')
  .orderBy('materiel.etat', 'ASC')
  .getRawMany();
```

`COUNT(*)` renvoie un `bigint` en PostgreSQL. Le cast `::int` évite de manipuler
une chaîne dans la réponse.

### Total par catégorie, zéros compris

```ts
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
  .addSelect('COUNT(materiel.id)::int', 'total')
  .groupBy('categorie.id')
  .addGroupBy('categorie.nom')
  .addGroupBy('categorie.slug')
  .orderBy('categorie.nom', 'ASC')
  .getRawMany();
```

La condition `masqueLe IS NULL` est dans le `ON` de la jointure, pas dans un
`WHERE`. Dans un `WHERE`, elle supprimerait les catégories sans matériel visible
et la réponse perdrait les zéros.

### Matériels sans catégorie

```ts
return this.materiels
  .createQueryBuilder('materiel')
  .leftJoin('materiel.categories', 'categorie')
  .where('materiel.masqueLe IS NULL')
  .andWhere('categorie.id IS NULL')
  .getCount();
```

Une jointure externe suivie de `categorie.id IS NULL` compte les lignes sans
liaison.

### Dernière publication

```ts
const ligne = await this.materiels
  .createQueryBuilder('materiel')
  .select('MAX(materiel.creeLe)', 'derniere')
  .where('materiel.masqueLe IS NULL')
  .getRawOne();
```

`MAX` renvoie `NULL` quand le catalogue visible est vide. Le domaine expose
`null`, pas une date inventée.

## 8. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `"lower(materiel" alias was not found` | expression passée à `orderBy` | trier sur `materiel.nom` ou passer par `addSelect` |
| La recherche `100%` renvoie tout | jokers non échappés | échapper `\`, `%`, `_` et ajouter `ESCAPE` |
| L'index trigramme n'est pas utilisé | table trop petite ou `enable_seqscan` actif | garnir la table, `ANALYZE`, ou forcer pour le test |
| La catégorie filtrée perd ses autres catégories | condition posée sur l'alias de chargement | garder une jointure de filtre séparée |
| Une catégorie vide disparaît des statistiques | `WHERE` sur la table jointe | mettre la condition dans le `ON` |
| `COUNT` arrive en chaîne | `bigint` PostgreSQL | caster en `::int` |
| Le tri change entre deux pages | départage absent | ajouter `id` comme second critère |
| `operator does not exist: text ~~ ...` | index ou expression de type différent | aligner l'expression de l'index et celle de la requête |
| `extension "pg_trgm" is not available` | extension absente de l'installation | installer `postgresql-contrib` ou utiliser `embedded-postgres` |

## 9. Sources

Consultées le 6 décembre 2026.

- TypeORM — Select using Query Builder :
  <https://typeorm.io/docs/query-builder/select-query-builder>.
- TypeORM — Indexes : <https://typeorm.io/docs/indexes>.
- PostgreSQL 18 — 14.1. Using EXPLAIN :
  <https://www.postgresql.org/docs/18/using-explain.html>.
- PostgreSQL 18 — Chapter 11. Indexes :
  <https://www.postgresql.org/docs/18/indexes.html>.
- PostgreSQL 18 — 11.3. Multicolumn Indexes :
  <https://www.postgresql.org/docs/18/indexes-multicolumn.html>.
- PostgreSQL 18 — 11.8. Partial Indexes :
  <https://www.postgresql.org/docs/18/indexes-partial.html>.
- PostgreSQL 18 — F.35. pg_trgm — support for similarity of text using
  trigram matching : <https://www.postgresql.org/docs/18/pgtrgm.html>.
- PostgreSQL 18 — 9.7. Pattern Matching :
  <https://www.postgresql.org/docs/18/functions-matching.html>.
- PostgreSQL 18 — 9.21. Aggregate Functions :
  <https://www.postgresql.org/docs/18/functions-aggregate.html>.
