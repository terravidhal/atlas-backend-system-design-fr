# Migrations — créer, lancer, annuler

> **Date** : 5 décembre 2026.
> **Règle** : `synchronize: false`. Le schéma ne change que par une migration
> versionnée, revue et commitée.

## 1. Pourquoi des migrations

Un ORM peut modifier les tables automatiquement (`synchronize: true`). C'est
pratique pour un brouillon, dangereux pour une vraie base : une modification de
classe peut supprimer une colonne, et personne ne relit le SQL.

Une migration est un fichier versionné avec deux fonctions :

- `up` : applique le changement ;
- `down` : l'annule.

TypeORM enregistre les migrations déjà appliquées dans la table `migrations`. Au
démarrage, il compare les fichiers avec cette table. Il ne rejoue pas une
migration déjà notée.

## 2. Configuration

`src/config/database.config.ts` fixe les points importants :

```ts
{
  synchronize: false,
  migrationsRun: false,
  migrationsTableName: 'migrations',
  migrations: ['migrations/*.ts'],
}
```

- `synchronize: false` : aucune modification automatique du schéma.
- `migrationsRun: false` : l'application ne lance pas les migrations au
  démarrage. On les lance explicitement, pour voir ce qui se passe.
- `migrationsTableName: 'migrations'` : le journal des migrations.
- `migrations: ['migrations/*.ts']` : les fichiers sont chargés par la CLI et
  par les tests. En production, on utiliserait aussi les fichiers compilés.

## 3. Les migrations du chapitre

| Fichier | Ce qu'elle fait |
|---|---|
| `migrations/1764850000000-CreerSchemaInitial.ts` | crée l'extension `btree_gist`, les tables `utilisateur`, `materiel`, `emprunt`, leurs clés et leurs `CHECK` (B02) |
| `migrations/1764850100000-AjouterContraintesEtIndex.ts` | ajoute la contrainte d'exclusion `pas_de_chevauchement` et les index (B02) |
| `migrations/1764850200000-AjouterEmailNormaliseUtilisateur.ts` | ajoute l'index unique `utilisateur_email_normalise_cle` sur `lower(email)` (B03) |
| `migrations/1764850300000-AjouterSessionsEtTentatives.ts` | crée `session_utilisateur` (jeton haché, expiration) et `tentative_connexion` (comptage des échecs) (B05) |
| `migrations/1764850400000-AjouterCategoriesEtLiaisons.ts` | crée `categorie` et la table de liaison `materiel_categorie` du plusieurs-à-plusieurs (B09) |
| `migrations/1764850500000-AjouterRolesAdminEtUtilisateur.ts` | convertit les anciens rôles et remplace la contrainte par `utilisateur` et `admin` (B10) |
| `migrations/1764850600000-AjouterIndexRechercheEtStatistiques.ts` | active `pg_trgm`, remplace l'index de tri et ajoute les index de recherche et de filtre (B11) |

Le préfixe numérique est un horodatage. Il donne l'ordre d'application. Ne
renomme pas un fichier déjà appliqué en production : cela changerait son
identité.

## 4. Commandes

### Voir l'état

```bash
npm run migration:show
```

Affiche `[X]` pour une migration appliquée et `[ ]` pour une migration en
attente.

### Lancer les migrations

```bash
npm run migration:run
```

TypeORM applique les migrations en attente, dans l'ordre, puis écrit une ligne
par migration dans la table `migrations`. Par défaut, l'ensemble est exécuté
dans une transaction : si une migration échoue, rien n'est validé.

### Annuler la dernière migration

```bash
npm run migration:revert
```

TypeORM appelle `down` de la dernière migration appliquée et retire sa ligne du
journal. Relance la commande pour annuler l'avant-dernière.

### Créer une migration vide

```bash
npm run migration:create migrations/ExempleDeMigration
```

La commande crée un fichier avec les fonctions `up` et `down` vides. À toi
d'écrire le SQL. Pour générer une migration à partir d'un écart entre les
entités et la base, TypeORM propose `migration:generate`, mais il faut une base
accessible et relire le SQL produit. Le chapitre écrit les migrations à la main
pour apprendre ce qu'elles contiennent.

## 5. Vérification complète

Avec une base locale démarrée (`docker compose up -d` ou `npm run db:start`) et
un fichier `.env` :

```bash
npm run migration:show
npm run migration:run
npm run migration:show
npm run migration:revert
npm run migration:revert
npm run migration:revert
npm run migration:revert
npm run migration:revert
npm run migration:revert
npm run migration:revert
npm run migration:show
npm run migration:run
```

Après les sept `revert`, les tables doivent avoir disparu. Après le dernier
`migration:run`, elles reviennent. Les tests e2e font la même chose
automatiquement dans une base jetable.

### Résultat attendu (format de la CLI TypeORM)

Avant `migration:run` :

```text
[ ] CreerSchemaInitial1764850000000
[ ] AjouterContraintesEtIndex1764850100000
[ ] AjouterEmailNormaliseUtilisateur1764850200000
[ ] AjouterSessionsEtTentatives1764850300000
[ ] AjouterCategoriesEtLiaisons1764850400000
[ ] AjouterRolesAdminEtUtilisateur1764850500000
[ ] AjouterIndexRechercheEtStatistiques1764850600000
```

Après `migration:run` :

```text
[X] 1 CreerSchemaInitial1764850000000
[X] 2 AjouterContraintesEtIndex1764850100000
[X] 3 AjouterEmailNormaliseUtilisateur1764850200000
[X] 4 AjouterSessionsEtTentatives1764850300000
[X] 5 AjouterCategoriesEtLiaisons1764850400000
[X] 6 AjouterRolesAdminEtUtilisateur1764850500000
[X] 7 AjouterIndexRechercheEtStatistiques1764850600000
```

Après un `migration:revert`, la septième repasse à `[ ]`. Un `migration:run`
final la réapplique. Les tests e2e font la même chose dans une base jetable.

## 6. Ce qu'il ne faut pas faire

- Modifier une migration déjà appliquée en production : crée une nouvelle
  migration.
- Mettre `synchronize: true` « juste pour aller vite » : le schéma devient
  imprévisible.
- Lancer `migration:run` en production sans sauvegarde ni test de restauration.
- Écrire un `down` vide : une migration qui ne peut pas être annulée est un
  aller simple.
- Mélanger une migration de schéma et une grosse migration de données sans
  réflexion sur le temps de verrouillage.

## 7. Sources

Consultées le 4 décembre 2026.

- TypeORM — Migrations, mise en place :
  <https://typeorm.io/docs/migrations/setup/>.
- TypeORM — Exécuter des migrations :
  <https://typeorm.io/docs/migrations/executing>.
- TypeORM — Annuler des migrations :
  <https://typeorm.io/docs/migrations/reverting>.
- TypeORM — DataSource :
  <https://typeorm.io/docs/data-source/data-source>.
- NestJS — Database :
  <https://docs.nestjs.com/techniques/database>.
- PostgreSQL 18 — `ALTER TABLE` :
  <https://www.postgresql.org/docs/18/sql-altertable.html>.
- PostgreSQL 18 — Transactions :
  <https://www.postgresql.org/docs/18/tutorial-transactions.html>.
