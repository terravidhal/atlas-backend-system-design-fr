# Chapitre B07 — Tests d'intégration avec une vraie base

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B06 : authentification, session serveur, garde, déconnexion, limitation
des essais, tests unitaires et couverture. B07 ne change pas le comportement de
l'API. Il ajoute une suite de **tests d'intégration** qui parlent à un vrai
PostgreSQL, appliquent les migrations au démarrage, isolent les données de
chaque test et vérifient les parcours complets ainsi que les erreurs RFC 9457.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de périmètre,
d'isolation et de fabriques sont détaillées dans
[`docs/08-tests-integration.md`](docs/08-tests-integration.md).

## Objectif

À la fin de ce chapitre :

- on distingue un test unitaire, un test d'intégration et un test e2e ;
- on démarre un vrai PostgreSQL jetable sans Docker ;
- on applique les migrations avant les tests, jamais `synchronize: true` ;
- on isole les données de chaque test avec `TRUNCATE ... RESTART IDENTITY`;
- on fabrique des données avec de vraies règles métier ;
- on teste les parcours d'inscription, de connexion, de limitation et de
  déconnexion ;
- on vérifie les erreurs `400`, `401`, `404`, `409` et `429` au format RFC 9457 ;
- on teste les contraintes PostgreSQL réelles : email unique, pas de
  chevauchement d'emprunts, `ON DELETE CASCADE` ;
- les tests unitaires de B06 restent verts.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi les chapitres **B05** et **B06**.
- Aucune base n'est nécessaire pour `npm run test:unit`. Les commandes
  `npm run test:integration` et `npm test` démarrent un PostgreSQL jetable avec
  `embedded-postgres` ; Docker reste optionnel.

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

B07 n'ajoute aucune dépendance : `embedded-postgres`, `supertest`, `vitest` et
`argon2` sont déjà présents depuis les chapitres précédents.

### 2. Lancer les tests unitaires

```bash
npm run test:unit
```

Ils ne touchent ni à PostgreSQL ni au réseau. C'est la boucle rapide héritée de
B06.

### 3. Lancer les tests d'intégration

```bash
npm run test:integration
```

Chaque fichier démarre PostgreSQL sur le port `55432`, applique les quatre
migrations, ouvre l'application Nest, puis vide les tables avant chaque test.

### 4. Lancer la suite complète

```bash
npm test
```

`npm test` exécute dans l'ordre :

1. les tests unitaires (`vitest run`) ;
2. les tests d'intégration (`vitest.config.integration.ts`) ;
3. les tests e2e hérités de B05 (`vitest.config.e2e.ts`).

### 5. Lancer l'API, comme en B05

```bash
cp .env.example .env
```

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

Puis, dans un second terminal :

```bash
npm run migration:run
npm run seed
npm run start:dev
```

Les routes et les exemples `curl` sont ceux de B05. B07 n'en ajoute aucune : il
prouve le code existant avec une vraie base.

## B07 et B06 : la différence

| Sujet | B06 | B07 |
|---|---|---|
| But | Prouver chaque règle isolément | Prouver le code réel contre PostgreSQL |
| Base de données | Aucune | PostgreSQL 18.7 jetable |
| Migrations | Non exécutées | Exécutées au démarrage de chaque fichier |
| Données | Aucune donnée persistée | Fabriques de données |
| Isolation | Chaque test instancie ses doublures | `TRUNCATE ... RESTART IDENTITY` avant chaque test |
| Adaptateurs SQL | Exclus du test unitaire | Testés réellement |
| Erreurs | Forme produite par le filtre | `application/problem+json` observé en HTTP |
| Vitesse | Quelques secondes | Environ 25 à 30 s pour l'intégration |

B06 garde ses tests e2e de B05, mais ceux-ci partagent les données pendant un
fichier. B07 ajoute une suite séparée où **chaque test repart d'une base vide**.
Les deux ensembles restent utiles : B06 protège les règles, B07 protège le
branchement réel.

## Couverture mesurée

Configuration : fournisseur `v8`, seuil global dans
[`vitest.config.ts`](vitest.config.ts), héritée de B06.

| Mesure | Seuil | Résultat réel |
|---|---|---|
| Statements | 95 % | **100 %** (223 / 223) |
| Branches | 90 % | **93,8 %** (106 / 113) |
| Functions | 95 % | **100 %** (64 / 64) |
| Lines | 95 % | **100 %** (223 / 223) |

La couverture mesure les tests unitaires. Les fichiers exclus — démarrage,
câblage, entités, adaptateurs SQL, seed et types — sont précisément ceux que B07
vérifie contre une vraie base.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run test:unit` | tests unitaires seulement, sans base |
| `npm run test:cov` | tests unitaires avec couverture et seuil |
| `npm run test:integration` | tests d'intégration avec PostgreSQL jetable |
| `npm run test:e2e` | tests e2e hérités de B05 |
| `npm test` | unitaires, puis intégration, puis e2e |
| `npm run lint` | analyse le code, les tests et les scripts |
| `npm run build` | compile dans `dist/` |
| `npm run typecheck` | vérifie les types |
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run seed` | insère les données de démonstration |

## Structure

```text
B07-tests-integration/
  src/                                 code de B06 inchangé
  test/
    auth.e2e-spec.ts                   e2e de B05, inchangé
    base-de-donnees.e2e-spec.ts        e2e de B02 et B04, inchangé
    utilisateurs.e2e-spec.ts           e2e de B03 et B04, inchangé
    support/base-de-test.ts            démarre la base jetable et migre
    integration/
      support/contexte.ts              application Nest + nettoyage par test
      support/fabriques.ts             utilisateurs, matériels, emprunts
      support/http.ts                  lecture du cookie de session
      inscription.integration-spec.ts  inscription, hash, unicité, RFC 9457
      connexion.integration-spec.ts    connexion, session, déconnexion
      limite-essais.integration-spec.ts  cinq échecs, 429, fenêtre de 15 min
      erreurs-rfc9457.integration-spec.ts  400, 401, 404, 409
      catalogue-et-schema.integration-spec.ts  migrations, pagination, contraintes
  docs/
    06-authentification.md             notes de B05
    07-tests-unitaires.md              notes de B06
    08-tests-integration.md            notions de B07
    adr/0002-sessions-serveur.md       décision de B05
  migrations/                          migrations de B02 à B05
  openapi.yaml                         contrat d'API du projet B
  vitest.config.ts                     tests unitaires et couverture
  vitest.config.integration.ts         tests d'intégration, un fichier à la fois
  vitest.config.e2e.ts                 tests e2e, un fichier à la fois
  package.json                         versions exactes et scripts
  package-lock.json                    verrou des dépendances
  README.md                            ce fichier
  GUIDE.md                             le cours complet
```

## Vérification

Depuis un dossier propre, avec Node **24.22.1** sur la machine de rédaction :

```text
npm ci            : 334 paquets, 2 vulnérabilités de sévérité basse
npm run lint      : OK
npm run test:unit : 20 fichiers, 126 tests passés
npm run test:cov  : 100 % statements, 93,8 % branches,
                    100 % functions, 100 % lines
npm run test:integration : 5 fichiers, 23 tests passés
npm test          : 20 fichiers / 126 tests unitaires,
                    5 fichiers / 23 tests d'intégration,
                    3 fichiers / 28 tests e2e
npm run build     : OK
npm run typecheck : OK
```

Commandes rejouées :

```bash
npm ci
npm run lint
npm run test:unit
npm run test:cov
npm run test:integration
npm test
npm run build
npm run typecheck
```

## Décisions

- Les tests d'intégration utilisent un vrai PostgreSQL 18.7 jetable avec
  `embedded-postgres`, pas Docker ; c'est l'option déjà retenue depuis B02.
- Les migrations sont appliquées par `runMigrations()` au démarrage de chaque
  fichier. `synchronize: false` reste la règle.
- Chaque test repart d'une base vide avec
  `TRUNCATE ... RESTART IDENTITY CASCADE`.
- Les fabriques créent des lignes réelles avec un vrai hash Argon2id.
- Les parcours testés passent par les routes HTTP, pas par les fabriques : une
  inscription créée directement en base ne prouverait pas l'inscription.
- Les erreurs sont vérifiées sur le code HTTP, le contenu
  `application/problem+json` et les champs de la RFC 9457.
- Les décisions de B05 restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B07 ne teste pas

- les règles isolées déjà couvertes par les tests unitaires de B06 ;
- Argon2id et SHA-256 eux-mêmes, qui appartiennent à leurs bibliothèques ;
- le comportement d'un vrai navigateur avec un cookie `Secure` sur HTTPS ;
- la charge et la performance ;
- le déploiement Docker et la production, prévus en B12.

## Limites connues

- les tests d'intégration démarrent PostgreSQL pour chaque fichier ; c'est plus
  lent qu'une base partagée, mais plus simple et plus sûr ;
- la stratégie `TRUNCATE` prend un verrou exclusif ; elle convient à une suite
  qui s'exécute fichier par fichier, pas à une base de production ;
- la couverture reste globale et ne mesure que les tests unitaires ;
- les rôles et les droits arrivent en B10.

## Sources

- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- TypeORM — Migrations, Setup : <https://typeorm.io/docs/migrations/setup/>
- PostgreSQL 18 — Constraints :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>
- PostgreSQL 18 — TRUNCATE :
  <https://www.postgresql.org/docs/18/sql-truncate.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- Vitest — Coverage : <https://vitest.dev/guide/coverage>
- supertest — HTTP assertions made easy via superagent :
  <https://github.com/forwardemail/supertest>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
