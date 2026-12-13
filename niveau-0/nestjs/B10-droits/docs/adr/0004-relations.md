# ADR-0004 — Relations TypeORM explicites et catégories plusieurs-à-plusieurs

- **Statut** : proposé, à valider par le décideur
- **Date** : 2026-12-06
- **Décideurs** : toi
- **Remplacé par** : aucun
- **Reprise de** : aucun

## Contexte

Depuis B02, les trois entités métier (`utilisateur`, `materiel`, `emprunt`)
existent avec leurs clés étrangères. Depuis B08, la configuration est validée au
démarrage. Le catalogue sait paginer les matériels visibles, mais il ne peut
pas afficher le nom du propriétaire ni les catégories sans requêtes
supplémentaires.

B09 doit :

- rendre les liens navigables dans le code ;
- ajouter un plusieurs-à-plusieurs utile au catalogue ;
- éviter de charger les relations par surprise ;
- montrer et corriger le problème N+1 ;
- ne pas changer les décisions de conception validées (Argon2id, session de
  8 heures, cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes,
  RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3, `synchronize: false`).

## Décision

Utiliser les décorateurs de relation TypeORM :

- `@ManyToOne` sur `Materiel.proprietaire`, `Emprunt.materiel` et
  `Emprunt.emprunteur` ;
- `@OneToMany` sur `Utilisateur.materiels`, `Utilisateur.emprunts` et
  `Materiel.emprunts` ;
- `@ManyToMany` entre `Materiel` et `Categorie`, avec `@JoinTable` sur
  `Materiel.categories` ;
- le côté inverse `Categorie.materiels` ne porte pas `@JoinTable`.

Le chargement reste **explicite** :

- aucun `eager: true` ;
- `relations: { ... }` dans les `FindOptions` ;
- `leftJoinAndSelect` dans le QueryBuilder ;
- une jointure de filtre séparée pour ne pas perdre les catégories non filtrées.

La table `materiel_categorie` et la table `categorie` sont créées par la
migration `1764850400000-AjouterCategoriesEtLiaisons.ts`. Les clés étrangères
un-à-plusieurs existantes ne changent pas.

Le type `Relation<T>` de TypeORM est utilisé pour les propriétés de relation
afin d'éviter les problèmes d'import circulaire avec la métadonnée
`design:type`.

Le problème N+1 est mesuré par un journal TypeORM qui compte les requêtes. Le
test compare un chargement naïf et le chargement corrigé :

| Matériels | Naïf | Corrigé |
|---|---|---|
| 3 | 10 requêtes | 2 requêtes |
| 6 | 19 requêtes | 2 requêtes |

Ce choix est **proposé, à valider par le décideur**. Il pourra être remplacé par un
nouvel ADR si le projet change de contraintes.

## Alternatives considérées

### 1. Garder les colonnes de clé étrangère et écrire les jointures à la main — non retenu

**Points forts**

- aucune découverte de l'API relations ;
- contrôle total du SQL.

**Pourquoi il n'est pas retenu**

- le code répète les mêmes jointures dans chaque service ;
- les types ne décrivent pas le lien entre objets ;
- le N+1 revient dès qu'un développeur oublie une jointure ;
- les tests doivent connaître les noms de colonnes SQL.

### 2. Activer `eager: true` sur les relations — non retenu

**Points forts**

- une relation est toujours disponible ;
- moins de paramètres à écrire dans les lectures simples.

**Pourquoi il n'est pas retenu**

- une relation est chargée même quand on n'en a pas besoin ;
- le coût des jointures devient invisible dans le code appelant ;
- le comportement change entre `find` et QueryBuilder ;
- cela masque le N+1 au lieu de l'apprendre.

### 3. Charger les relations en plusieurs requêtes (`relationLoadStrategy: 'query'`) — non retenu comme défaut

**Points forts**

- évite les jointures très larges ;
- peut être utile pour de gros graphes d'objets.

**Pourquoi il n'est pas retenu**

- ce chapitre veut montrer une jointure explicite et mesurable ;
- le mode `query` ajoute des requêtes par relation et brouille la mesure du
  N+1 ;
- il reste disponible par requête si un cas réel le justifie.

### 4. Créer une entité de liaison avec deux `@ManyToOne` — reporté

Un plusieurs-à-plusieurs avec des colonnes supplémentaires (ordre, date
d'ajout, auteur) doit devenir une entité de liaison. Le projet n'a pas encore
ce besoin. La table `materiel_categorie` ne contient que les deux clés et une
clé primaire composite.

## Conséquences

### Positives

- le catalogue peut afficher le propriétaire et les catégories sans requête par
  matériel ;
- le filtre par catégorie utilise la table de liaison et reste paginé ;
- le coût des relations est visible dans le code ;
- le N+1 est mesuré et corrigé, avec un test qui échoue si le nombre de
  requêtes grandit ;
- les colonnes de B02 restent inchangées, donc les migrations précédentes et les
  données existantes restent valides.

### Négatives

- les entités ont des imports circulaires, gérés par `Relation<T>` ;
- les lectures doivent demander explicitement leurs relations ;
- une jointure de filtre et une jointure de chargement sont nécessaires pour
  garder toutes les catégories dans la réponse ;
- la pagination avec jointures demande `distinct` et `skip`/`take` ;
- la table de liaison ajoute un index et deux clés étrangères à maintenir.

### Actions

1. B09 ajoute les décorateurs de relation aux trois entités métier.
2. B09 ajoute `Categorie` et la migration `0005`.
3. B09 met à jour le dépôt du catalogue pour charger explicitement les relations
   et filtrer par catégorie.
4. B09 ajoute le test de relations et le compteur de requêtes.
5. B09 met à jour le seed avec trois catégories et leurs liaisons.
6. B10 utilisera ces relations pour les droits et les routes d'emprunt.

## Références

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
- PostgreSQL 18 — Constraints :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>
