# Chapitre B03 — Comptes utilisateurs, validation et hachage

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B02 : PostgreSQL, entités, migrations, dépôt et seed. B03 ajoute la
création de compte, la validation du corps de requête, l'unicité de l'email et
le hachage Argon2id du mot de passe.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre :

- `POST /utilisateurs` crée un compte et renvoie `201` ;
- le corps de la requête est validé par un DTO avant d'atteindre le service ;
- un email déjà utilisé renvoie `409` avec un message clair ;
- l'email est comparé sans espace ni majuscule ;
- le mot de passe n'est jamais stocké en clair : seul son hash Argon2id est
  enregistré ;
- le seed utilise un vrai hash Argon2id ;
- les tests unitaires et e2e passent, dont des tests e2e contre un vrai
  PostgreSQL.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B02**.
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

Puis crée un compte :

```bash
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "voisin@exemple.test",
    "nom": "Camille",
    "mot_de_passe": "un-mot-de-passe-de-12-caracteres"
  }'
```

Réponse attendue (`201`) :

```json
{
  "id": 4,
  "email": "voisin@exemple.test",
  "nom": "Camille",
  "role": "membre",
  "statut": "actif",
  "cree_le": "2026-12-05T10:00:00.000Z"
}
```

Un second appel avec le même email renvoie `409` :

```json
{
  "type": "https://exemple.test/problem/email-deja-utilise",
  "title": "Email déjà utilisé",
  "status": 409,
  "detail": "Un compte existe déjà avec cet email.",
  "instance": "/utilisateurs"
}
```

## Routes

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | `{"statut":"ok"}` | vérifier que l'API répond |
| `POST` | `/utilisateurs` | un compte ou `400`/`409` | créer un compte |
| `GET` | `/materiels` | liste des matériels visibles | lire le catalogue |
| `GET` | `/materiels/{id}` | un matériel ou `404` | lire une fiche |

Les autres routes du contrat (`openapi.yaml`) seront implémentées aux chapitres
suivants. L'authentification arrive en B05.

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
B03-utilisateurs/
  src/
    main.ts                             point d'entrée, branche la validation
    app.module.ts                       module racine
    config/
      database.config.ts                lecture et validation de DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts
        emprunt.entity.ts
    utilisateurs/
      utilisateurs.module.ts            branche le domaine utilisateur
      utilisateurs.controller.ts        POST /utilisateurs
      utilisateurs.service.ts           cas d'usage, doublon, hachage
      dto/creer-utilisateur.dto.ts      corps attendu et règles de validation
      domain/depot-utilisateur.ts       contrat du dépôt
      domain/hacheur-mot-de-passe.ts    contrat du hachage
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur TypeORM
        hacheur-argon2.ts               implémentation Argon2id
    catalogue/                          lecture du catalogue (B02)
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent avec vrai hash
      seed.ts                           commande npm run seed
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e de B02, toujours verts
    utilisateurs.e2e-spec.ts            e2e de B03 sur un vrai PostgreSQL
    support/base-de-test.ts             démarrage de la base jetable
  docs/
    00-modele-de-donnees.md
    01-postgresql-local.md
    02-migrations.md
    03-seed.md
    04-mots-de-passe.md                 Argon2id, bcrypt et OWASP
    adr/0001-orm.md                     décision TypeORM acceptée
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
```

## Versions

Les versions sont figées et vérifiées le 5 décembre 2026 auprès du registre npm
(les mêmes données que `npm view`) :

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `typeorm` | `1.1.4` |
| `@nestjs/typeorm` | `12.0.3` |
| `pg` | `8.23.1` |
| `argon2` | `0.45.2` |
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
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
Tests unitaires : 5 fichiers, 20 tests passés
Tests e2e       : 2 fichiers, 16 tests passés (PostgreSQL réel)
Lint            : OK
Build           : OK
Typecheck       : OK
```

Les trois migrations ont été vérifiées avec la CLI TypeORM sur une base
PostgreSQL 18.7 jetable : appliquées, annulées une par une, puis réappliquées.
Le seed a été lancé deux fois sans créer de doublon.

## Décisions

- L'ORM est validé : **TypeORM 1.1.4**, migrations versionnées et
  `synchronize: false` ([`ADR-0001`](docs/adr/0001-orm.md), accepté le
  05/12/2026).
- Argon2id est retenu pour le hachage, avec les paramètres recommandés par
  l'OWASP. Le raisonnement est dans
  [`docs/04-mots-de-passe.md`](docs/04-mots-de-passe.md).
- L'email est normalisé en minuscules et un index unique sur `lower(email)`
  protège l'unicité au niveau de la base.
- Les erreurs de validation restent au format Nest pour l'instant ; le format
  RFC 9457 sera généralisé au chapitre B04.

## Sources

- NestJS — Validation : <https://docs.nestjs.com/techniques/validation>
- NestJS — Pipes : <https://docs.nestjs.com/pipes>
- NestJS — Database : <https://docs.nestjs.com/techniques/database>
- class-validator : <https://github.com/typestack/class-validator>
- class-transformer : <https://github.com/typestack/class-transformer>
- OWASP — Password Storage Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- NIST SP 800-63B-4 :
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>
- Argon2 — spécification et implémentation :
  <https://github.com/P-H-C/phc-winner-argon2>
- TypeORM — Repository :
  <https://typeorm.io/docs/working-with-entity-manager/working-with-repository>
- PostgreSQL 18 — Index :
  <https://www.postgresql.org/docs/18/sql-createindex.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
