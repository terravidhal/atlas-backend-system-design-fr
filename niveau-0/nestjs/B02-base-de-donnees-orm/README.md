# Chapitre B02 — Base de données, ORM et migrations

Ce dossier est un projet NestJS complet et autonome. Il part du squelette du
chapitre B01 et ajoute une vraie base PostgreSQL, des entités TypeORM, deux
migrations versionnées, un dépôt branché sur la base et un seed de démonstration.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre :

- PostgreSQL tourne en local avec Docker Compose ou `embedded-postgres` ;
- l'application refuse de démarrer si `DATABASE_URL` est absente ou invalide ;
- trois entités TypeORM décrivent les tables `utilisateur`, `materiel` et
  `emprunt` ;
- deux migrations créent, lancent et annulent le schéma ;
- `GET /materiels` et `GET /materiels/{id}` lisent la vraie base via un dépôt ;
- un seed idempotent insère des données de démonstration ;
- les tests unitaires et e2e passent, dont des tests e2e contre un vrai
  PostgreSQL.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B01**.
- Docker **ou** `embedded-postgres` pour la base locale.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer et configurer

```bash
npm ci
cp .env.example .env
```

### 2. Démarrer PostgreSQL

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

Les deux options utilisent le port 5432. Ne les lance pas en même temps.

### 3. Créer le schéma et les données

Dans un second terminal :

```bash
npm run migration:run
npm run seed
```

### 4. Lancer l'API

```bash
npm run start:dev
```

Puis :

```bash
curl http://localhost:3000/sante
curl http://localhost:3000/materiels
```

Résultat attendu pour la santé :

```json
{ "statut": "ok" }
```

Résultat attendu pour la liste : trois matériels visibles. L'appareil à fondue
est masqué par le seed et n'apparaît pas.

## Routes

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | `{"statut":"ok"}` | vérifier que l'API répond |
| `GET` | `/materiels` | liste des matériels visibles | lire le catalogue |
| `GET` | `/materiels/{id}` | un matériel ou `404` | lire une fiche |

Les autres routes du contrat (`openapi.yaml`) seront implémentées aux chapitres
B03 à B10.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run build` | compile dans `dist/` |
| `npm run lint` | analyse le code |
| `npm test` | tests unitaires puis e2e |
| `npm run test:unit` | tests unitaires seulement |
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
B02-base-de-donnees-orm/
  src/
    main.ts                             point d'entrée
    app.module.ts                       module racine
    config/
      database.config.ts                lecture et validation de DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts
        materiel.entity.ts
        emprunt.entity.ts
    catalogue/
      catalogue.module.ts               module métier de lecture
      catalogue.controller.ts           GET /materiels
      catalogue.service.ts              cas d'usage
      domain/depot-materiel.ts          contrat du dépôt
      infrastructure/depot-materiel.typeorm.ts  adaptateur TypeORM
    sante/
      sante.module.ts
      sante.controller.ts
    seed/
      donnees-demonstration.ts          seed idempotent réutilisable
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e contre un vrai PostgreSQL
    support/base-de-test.ts             démarrage de la base jetable
  docs/
    00-modele-de-donnees.md
    01-postgresql-local.md
    02-migrations.md
    03-seed.md
    adr/0001-orm.md                     décision TypeORM, statut accepté
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
```

## Versions

Les versions sont figées et vérifiées le 4 décembre 2026 auprès du registre npm
(les mêmes données que `npm view`) :

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `typeorm` | `1.1.4` |
| `@nestjs/typeorm` | `12.0.3` |
| `pg` | `8.23.1` |
| `tsx` | `4.23.15` |
| Vitest | `5.1.2` |
| PostgreSQL | `18.7` |
| `embedded-postgres` (option locale) | `18.7.0-beta.19` |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

```bash
npm ci
npm run lint
npm test
npm run build
npm run typecheck
```

Résultats mesurés sur la machine de rédaction (Node 24.22.1) :

```text
Tests unitaires : 2 fichiers, 8 tests passés
Tests e2e       : 1 fichier, 8 tests passés (PostgreSQL réel)
Lint            : OK
Build           : OK
Typecheck       : OK
```

Les migrations ont aussi été vérifiées avec la CLI : `migration:run` a appliqué
les deux migrations, deux `migration:revert` les ont annulées, puis
`migration:run` les a réappliquées. Le seed a été lancé deux fois et a conservé
le même nombre de lignes.

## Décisions

Les décisions structurantes :

- TypeORM 1.1.4 avec migrations versionnées et `synchronize: false`
  ([`ADR-0001`](docs/adr/0001-orm.md), accepté pour ce parcours) ;
- monolithe modulaire sur une machine (décision du chapitre B01) ;
- PostgreSQL 18.7 en local comme en CI ;
- dépôt derrière une interface, implémentation TypeORM dans l'infrastructure.

## Sources

- NestJS — Database : <https://docs.nestjs.com/techniques/database>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- TypeORM — DataSource : <https://typeorm.io/docs/data-source/data-source>
- TypeORM — Migrations : <https://typeorm.io/docs/migrations/setup>
- TypeORM — Exécuter des migrations :
  <https://typeorm.io/docs/migrations/executing>
- PostgreSQL 18 — Contraintes :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>
- PostgreSQL 18 — Colonnes d'identité :
  <https://www.postgresql.org/docs/18/ddl-identity-columns.html>
- PostgreSQL 18 — `btree_gist` :
  <https://www.postgresql.org/docs/18/btree-gist.html>
- node-postgres — Data Types : <https://node-postgres.com/features/types>
- OWASP — SQL Injection Prevention Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html>
- The Twelve-Factor App — Config : <https://12factor.net/config>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
