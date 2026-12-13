# ADR-0006 — QueryBuilder, index mesurés et statistiques SQL

> **Date** : 6 décembre 2026.
> **Statut** : proposé, à valider par le décideur.
> **Contexte** : chapitre B11, après B10 (droits) et B09 (relations).

## 1. Contexte

Le catalogue de B10 lit une page avec `find` et une jointure de filtre par
catégorie. Il ne sait pas chercher un mot, filtrer par état, trier par nom ni
afficher des chiffres. Ces besoins arrivent ensemble : une page de catalogue
réelle combine souvent recherche, filtre, tri et pagination dans la même
requête.

Ajouter un index sans requête mesurée est une erreur classique. Un index occupe
de l'espace, ralentit les écritures et peut ne jamais être choisi par le
planificateur. B11 doit donc relier chaque index à une requête et à un plan
`EXPLAIN`.

## 2. Décision

1. **Une seule méthode de dépôt** : `listerVisibles(filtres)` reçoit un objet
   `FiltresMateriels` (`page`, `taille`, `categorie`, `q`, `etat`, `tri`).
   Ajouter un filtre ne change pas l'ordre des paramètres.
2. **QueryBuilder pour la page** : la même requête porte les jointures de
   chargement, la jointure de filtre par catégorie, la recherche, le filtre
   d'état, le tri et la pagination.
3. **Recherche par `LIKE` paramétré** sur `lower(nom)` et
   `lower(description)`, avec échappement des jokers `%`, `_` et `\`. Une
   recherche de moins de deux caractères est refusée.
4. **`pg_trgm` et deux index GIN** pour les recherches non ancrées
   (`%mot%`). L'extension est créée par la migration `0007`.
5. **Deux index partiels B-tree** : `(cree_le DESC, id DESC)` pour le
   catalogue récent, `(etat, cree_le DESC, id DESC)` pour le filtre d'état.
   L'ancien index `materiel_visible_idx` est remplacé par le premier.
6. **Statistiques en SQL** : un module `statistiques` calcule les agrégats avec
   `GROUP BY` et `COUNT`. Les catégories sans matériel visible sont conservées
   avec un total de zéro grâce à une jointure externe.
7. **Chaque index est vérifié** par un test d'intégration qui lit un plan
   `EXPLAIN (FORMAT JSON)` sur une table de 20 000 lignes. Le test échoue si le
   plan n'utilise pas l'index attendu.
8. **`synchronize: false` reste vrai** : les index arrivent uniquement par
   migration.

## 3. Alternatives écartées

| Alternative | Pourquoi elle n'est pas retenue ici |
|---|---|
| Empiler les `find` et filtrer en JavaScript | charge toute la table et ne passe pas à l'échelle |
| Concaténer la recherche dans le SQL | risque d'injection et jokers non échappés |
| `to_tsvector('french', ...)` | utile pour de la recherche par mots, mais ne gère pas les sous-chaînes comme `%percussion%` sans configuration supplémentaire |
| Un index B-tree simple sur `nom` | inutile pour un motif qui commence par `%` |
| Un index GIN sans `pg_trgm` | ne sert pas `LIKE` ; il faudrait une autre expression |
| Calculer les statistiques en mémoire | coût linéaire et mémoire gaspillée |
| Ajouter un index « au cas où » | espace et écritures ralenties sans preuve d'usage |
| Trier par `lower(nom)` dans `orderBy` | TypeORM interprète mal l'expression comme un alias ; `nom` suffit et la collation décide |

## 4. Conséquences

- La recherche est insensible à la casse, mais **pas aux accents** :
  `echelle` ne trouve pas `Échelle`. Un chapitre ultérieur pourra ajouter
  `unaccent` avec une fonction `IMMUTABLE` et un index d'expression.
- Une recherche de un caractère est refusée : un trigramme a besoin de trois
  caractères pour être utile, et une recherche trop large ramènerait presque
  tout.
- Les index trigrammes accélèrent les recherches, mais alourdissent les
  insertions et mises à jour. Ils sont partiels (`masque_le IS NULL`) pour ne
  pas indexer les fiches retirées.
- `pg_trgm` est une extension : la migration `down` la supprime. Sur une base
  qui l'utiliserait déjà pour un autre besoin, il faudrait adapter ce `down`.
- Le test `EXPLAIN` force `enable_seqscan = off` pour prouver que l'index est
  disponible. Sur une petite table, le planificateur peut légitimement préférer
  un parcours séquentiel : ce n'est pas un défaut.
- Le tri par nom utilise la collation de la base, pas `lower(nom)`. Deux noms
  qui ne diffèrent que par la casse peuvent donc avoir un ordre inattendu.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## 5. Références

- TypeORM — Select using Query Builder :
  <https://typeorm.io/docs/query-builder/select-query-builder>.
- TypeORM — Indexes : <https://typeorm.io/docs/indexes>.
- PostgreSQL 18 — 14.1. Using EXPLAIN :
  <https://www.postgresql.org/docs/18/using-explain.html>.
- PostgreSQL 18 — 11.8. Partial Indexes :
  <https://www.postgresql.org/docs/18/indexes-partial.html>.
- PostgreSQL 18 — F.35. pg_trgm — support for similarity of text using
  trigram matching : <https://www.postgresql.org/docs/18/pgtrgm.html>.
- PostgreSQL 18 — 9.7. Pattern Matching :
  <https://www.postgresql.org/docs/18/functions-matching.html>.
- PostgreSQL 18 — 9.21. Aggregate Functions :
  <https://www.postgresql.org/docs/18/functions-aggregate.html>.
