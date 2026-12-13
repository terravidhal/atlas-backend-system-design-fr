# Relations entre entités — notes du chapitre B09

> Ce document complète `GUIDE.md`. Il explique les types de relations TypeORM,
> le côté qui possède la clé étrangère, la table de liaison, le chargement
> explicite, le problème N+1 et la façon de le mesurer.

## 1. Pourquoi des relations

Depuis B02, les clés étrangères existent en base :

- `materiel.proprietaire_id` pointe vers `utilisateur.id` ;
- `emprunt.materiel_id` pointe vers `materiel.id` ;
- `emprunt.emprunteur_id` pointe vers `utilisateur.id`.

Mais le code manipule encore ces liens comme de simples colonnes
(`proprietaireId`, `materielId`, `emprunteurId`). Pour afficher le nom du
propriétaire dans le catalogue, il faudrait écrire une requête supplémentaire
pour chaque matériel.

Une relation TypeORM ajoute une **propriété navigable** à l'entité :

```ts
const materiel = await depot.findOne({
  where: { id: 1 },
  relations: { proprietaire: true },
});

console.log(materiel.proprietaire.nom); // Camille
```

La clé étrangère ne change pas. La relation est une vue sur cette clé.

## 2. Les quatre types de relations

| Type | Exemple dans le projet | Décorateur | Clé étrangère |
|---|---|---|---|
| un-à-un | pas encore utilisé | `@OneToOne` | dans l'une des deux tables |
| plusieurs-à-un | un matériel a un propriétaire | `@ManyToOne` | dans `materiel` |
| un-à-plusieurs | un utilisateur a plusieurs matériels | `@OneToMany` | dans `materiel`, côté `@ManyToOne` |
| plusieurs-à-plusieurs | un matériel a plusieurs catégories | `@ManyToMany` | dans une table de liaison |

Règle importante : `@OneToMany` ne peut pas exister seul. Il décrit le retour
d'une relation dont le côté `@ManyToOne` possède la clé étrangère.

## 3. Le côté propriétaire de la relation

Pour un un-à-plusieurs, le côté `@ManyToOne` est propriétaire de la clé :

```ts
// materiel.entity.ts
@ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.materiels)
@JoinColumn({ name: 'proprietaire_id' })
proprietaire: Relation<Utilisateur>;

// utilisateur.entity.ts
@OneToMany(() => Materiel, (materiel) => materiel.proprietaire)
materiels: Relation<Materiel[]>;
```

`@JoinColumn` indique le nom exact de la colonne. On le garde explicite pour
que la base reste lisible et pour réutiliser la colonne créée en B02.

Pour un plusieurs-à-plusieurs, il n'y a pas de clé étrangère dans les deux
tables. TypeORM utilise une **table de liaison**. Un seul côté porte
`@JoinTable` : c'est le côté propriétaire. L'autre côté utilise `mappedBy` (le
deuxième argument du décorateur) et ne porte pas `@JoinTable`.

## 4. La table de liaison

Le projet utilise une table nommée `materiel_categorie` :

```sql
CREATE TABLE materiel_categorie (
  materiel_id  BIGINT NOT NULL REFERENCES materiel (id) ON DELETE CASCADE,
  categorie_id BIGINT NOT NULL REFERENCES categorie (id) ON DELETE CASCADE,
  PRIMARY KEY (materiel_id, categorie_id)
);
```

Trois points à retenir :

1. La clé primaire composite `(materiel_id, categorie_id)` empêche d'insérer
   deux fois le même couple.
2. `ON DELETE CASCADE` nettoie la liaison quand un matériel ou une catégorie
   est supprimé. L'autre côté n'est pas supprimé.
3. Un index sur `categorie_id` accélère le sens inverse : « tous les matériels
   d'une catégorie ». La clé primaire commence par `materiel_id`, elle ne sert
   donc pas ce sens.

La migration `1764850400000-AjouterCategoriesEtLiaisons.ts` crée ces deux
tables. Les relations un-à-plusieurs, elles, ne demandent aucune migration :
leurs colonnes existent depuis B02.

## 5. Chargement explicite, pas de `eager`

TypeORM propose `eager: true` pour charger une relation automatiquement. Ce
chapitre ne l'utilise pas. Trois raisons :

- une relation `eager` se charge même quand on n'en a pas besoin ;
- elle peut déclencher des jointures coûteuses sans que le code le montre ;
- elle rend le comportement différent entre `find` et QueryBuilder.

À la place, chaque lecture demande ce dont elle a besoin :

```ts
// FindOptions
const materiel = await depot.findOne({
  where: { id: 1 },
  relations: { proprietaire: true, categories: true },
});

// QueryBuilder
const lignes = await depot
  .createQueryBuilder('materiel')
  .leftJoinAndSelect('materiel.proprietaire', 'proprietaire')
  .leftJoinAndSelect('materiel.categories', 'categorie')
  .getMany();
```

Une lecture sans `relations` ne charge pas la propriété. Les tests le
prouvent : `materiel.proprietaire` vaut `undefined` tant qu'on ne la demande
pas.

## 6. Le problème N+1

Le N+1 est un coût qui grandit avec le nombre de lignes :

1. une requête charge N matériels ;
2. pour chaque matériel, une ou plusieurs requêtes chargent ses relations ;
3. le total devient 1 + N, ou 1 + 2N, ou plus.

Version naïve :

```ts
const lignes = await materiels.find();
for (const ligne of lignes) {
  await utilisateurs.findOneBy({ id: ligne.proprietaireId });
  await materiels.findOne({
    where: { id: ligne.id },
    relations: { categories: true },
  });
}
```

Mesure réelle dans `test/integration/relations.integration-spec.ts` :

| Matériels | Chargement naïf | Chargement corrigé |
|---|---|---|
| 3 | 10 requêtes | 2 requêtes |
| 6 | 19 requêtes | 2 requêtes |

Le chargement corrigé utilise une seule requête de page avec ses jointures,
plus une requête de comptage. Le nombre reste constant.

## 7. Mesurer les requêtes

Pour compter les requêtes sans lire les logs à la main, le test utilise un
journal TypeORM :

```ts
class CompteurRequetes implements Logger {
  private readonly requetes: string[] = [];

  logQuery(query: string): void {
    this.requetes.push(query);
  }

  // ... autres méthodes du contrat Logger
}
```

Le `DataSource` de mesure active `logging: ['query']` et reçoit ce journal. Ce
DataSource pointe vers la même base que l'application, mais ne remplace pas sa
configuration. Le test peut donc comparer le nombre de requêtes avant et après
la correction.

## 8. Paginer avec des jointures

`leftJoinAndSelect` ajoute une ligne par catégorie. Sans précaution, un
matériel avec trois catégories peut apparaître trois fois et fausser le total.

Deux protections sont utilisées :

- `distinct(true)` évite de compter plusieurs fois le même matériel ;
- `skip` et `take` sont préférés à `limit` et `offset`, car TypeORM les gère
  mieux avec les jointures.

Le filtre par catégorie utilise une **jointure de filtre séparée** :

```ts
requete.innerJoin(
  'materiel.categories',
  'categorie_filtre',
  'categorie_filtre.slug = :categorie',
  { categorie },
);
```

Si on mettait la condition sur l'alias `categorie` utilisé pour le chargement,
TypeORM ne chargerait que la catégorie filtrée. La réponse perdrait les autres
catégories du matériel. Séparer les deux alias garde toutes les catégories.

## 9. Imports circulaires et type `Relation<T>`

Les entités se référencent entre elles : `Utilisateur` connaît `Materiel`, qui
connaît `Utilisateur`. En ESM, cette boucle peut poser problème au moment où
TypeScript émet la métadonnée `design:type`.

La solution utilisée est le type `Relation<T>` fourni par TypeORM :

```ts
import type { Relation } from 'typeorm';
import { Utilisateur } from './utilisateur.entity.js';

@ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.materiels)
proprietaire!: Relation<Utilisateur>;
```

Le décorateur reçoit une fonction `() => Utilisateur`, évaluée plus tard. La
propriété est typée `Relation<Utilisateur>`, ce qui évite de lire la classe au
moment de la définition. Le type reste vérifié par TypeScript.

## 10. Sources

Consultées le 6 décembre 2026.

- TypeORM — Relations : <https://typeorm.io/docs/relations/relations>
- TypeORM — Many-to-one / one-to-many relations :
  <https://typeorm.io/docs/relations/many-to-one-one-to-many-relations>
- TypeORM — Many-to-many relations :
  <https://typeorm.io/docs/relations/many-to-many-relations>
- TypeORM — Eager and Lazy Relations :
  <https://typeorm.io/docs/relations/eager-and-lazy-relations>
- TypeORM — Select using Query Builder :
  <https://typeorm.io/docs/query-builder/select-query-builder>
- TypeORM — Logging : <https://typeorm.io/docs/logging>
- TypeORM — Migrations, Setup : <https://typeorm.io/docs/migrations/setup/>
- PostgreSQL 18 — Constraints :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>
- NestJS — Database : <https://docs.nestjs.com/techniques/database>

Ces pages sont libres et ont été consultées pour ce chapitre. Aucun texte d'un
cours payant n'est repris.
