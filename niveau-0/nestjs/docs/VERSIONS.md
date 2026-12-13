# Versions du socle

> Vérifié le **6 décembre 2026**. Les numéros npm viennent de `npm view`.
> Les numéros de Node.js et de PostgreSQL viennent des pages officielles citées
> en bas de page. On ne met pas `latest` dans un chapitre : on écrit une version
> exacte, et on commit le `package-lock.json`.

## 1. Comment on vérifie une version

```bash
npm view @nestjs/core version
npm view typeorm version
npm view vitest version
```

Pour un paquet précis :

```bash
npm view @nestjs/core@12.6.3 version
```

Pour voir les étiquettes d'un paquet, utile quand la dernière version publiée
n'est pas stable :

```bash
npm view prisma dist-tags
```

C'est le cas de Prisma au 4 décembre 2026 : l'étiquette `latest` pointe vers une
version **8.0.0-rc**, alors que la dernière version stable suivie est
**7.10.1**. C'est une raison de plus pour ne jamais installer `latest` dans un
chapitre.

### Vérification pratique du gabarit

Le 4 décembre 2026, `modele-depot` a été copié dans un dossier temporaire,
installé avec npm 11.19.1 sur Node 24.22.1, puis ces commandes ont réussi :

- `npm run lint`
- `npm test` (deux tests e2e)
- `npm run build`

Les trois lignes Node du fichier `ci-locale.yml` (22.23.5, 24.23.0, 26.14.0)
seront confirmées lors de la publication d'un chapitre seul. La version
recommandée reste Node 26.14.0.

Le 4 décembre 2026, les chapitres **A01** à **A05** ont été copiés dans un dossier
propre (sans `node_modules` ni `dist`), installés avec `npm ci` sur Node 24.22.1,
puis vérifiés avec `npm run lint`, `npm test` (unitaires + e2e), `npm run build`
et `npm run typecheck`. Ils n'ajoutent aucun paquet au socle : ils réutilisent
les versions du tableau ci-dessous.

Le même jour, le chapitre **B01** a été vérifié de la même façon : `npm ci` (270
paquets), `npm run lint`, `npm test` (1 test unitaire, 2 tests e2e),
`npm run build`, `npm run typecheck`, puis un démarrage réel avec
`GET /sante` qui répond `{"statut":"ok"}`. Le contrat `openapi.yaml` a été
validé avec `@redocly/cli lint` (0 erreur, 2 avertissements de développement).
B01 n'ajoute aucun paquet au socle. L'outil local optionnel `embedded-postgres`
est épinglé à `18.7.0-beta.19` pour PostgreSQL 18.7 ; il n'est pas une
dépendance du chapitre.

Le chapitre **B02** a été vérifié depuis un dossier propre avec `npm ci`
(317 paquets), `npm run lint`, `npm test` (2 fichiers et 8 tests unitaires,
1 fichier et 8 tests e2e contre un PostgreSQL 18.7 jetable), `npm run build`
et `npm run typecheck`. Les migrations ont été appliquées, annulées deux fois
puis réappliquées avec la CLI TypeORM ; le seed a été lancé deux fois sans
doublon. B02 ajoute `typeorm@1.1.4`, `@nestjs/typeorm@12.0.3`, `pg@8.23.1`,
`@types/pg@8.23.1`, `tsx@4.23.15` et `dotenv@18.0.10` ; `embedded-postgres`
reste un outil local optionnel épinglé à `18.7.0-beta.19`.

Le chapitre **B03** a été vérifié le 5 décembre 2026 depuis un dossier propre
avec `npm ci` (334 paquets), `npm run lint`, `npm test` (5 fichiers et 20 tests
unitaires, 2 fichiers et 16 tests e2e contre un PostgreSQL 18.7 jetable),
`npm run build` et `npm run typecheck`. Les tests e2e couvrent la création de
compte, la validation, le refus d'un email déjà utilisé, l'index unique
insensible à la casse et la présence d'un vrai hash Argon2id. B03 ajoute
`argon2@0.45.2`, `class-validator@0.15.1` et `class-transformer@0.5.1`. Les
autres versions restent celles de B02.

Le chapitre **B04** a été vérifié le 5 décembre 2026 depuis un dossier propre
avec `npm ci` (334 paquets), `npm run lint`, `npm test` (10 fichiers et 38
tests unitaires, 2 fichiers et 22 tests e2e contre un PostgreSQL 18.7
jetable), `npm run build` et `npm run typecheck`. Les tests e2e couvrent
l'enveloppe de réponse, l'en-tête `X-Reponse-Temps`, le format RFC 9457, la
pagination `page`/`taille` et l'absence du hash Argon2id dans toutes les
réponses. B04 n'ajoute aucune dépendance : il réutilise `class-transformer` et
`class-validator` de B03.

Le chapitre **B05** a été vérifié le 5 décembre 2026 depuis un dossier propre
avec `npm ci` (334 paquets), `npm run lint`, `npm test` (15 fichiers et 69
tests unitaires, 3 fichiers et 28 tests e2e contre un PostgreSQL 18.7
jetable), `npm run build` et `npm run typecheck`. Les tests e2e couvrent le
parcours complet (inscription, connexion, session, déconnexion), le message
générique pour un email inconnu ou un mot de passe faux, le compte suspendu,
la session expirée supprimée au passage et la limitation à cinq échecs par
fenêtre de quinze minutes. B05 n'ajoute aucune dépendance : il utilise
`node:crypto` fourni par Node.js et `argon2@0.45.2` déjà présent depuis B03. Les
versions des paquets ont été revérifiées auprès du registre npm le même jour :
les numéros figés du tableau ci-dessous restent les versions publiées les plus
récentes, à l'exception de `embedded-postgres` (épinglé volontairement à
`18.7.0-beta.19` pour PostgreSQL 18.7) et de TypeScript (épinglé à `6.0.3`, voir
la section « Pourquoi TypeScript 6 et pas 7 ? »).

Le chapitre **B06** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (334 paquets, 2 vulnérabilités de sévérité basse), `npm run lint`,
`npm run test:unit` (20 fichiers et 126 tests unitaires), `npm run test:cov`
(100 % des instructions, 93,8 % des branches, 100 % des fonctions, 100 % des
lignes, avec des seuils à 95/90/95/95), `npm test` (20 fichiers et 126 tests
unitaires, puis 3 fichiers et 28 tests e2e contre un PostgreSQL 18.7 jetable),
`npm run build` et `npm run typecheck`. B06 n'ajoute aucune dépendance :
`@vitest/coverage-v8@5.1.2` est déjà présent depuis le socle. Le code de
production est identique à celui de B05 ; seuls les tests, la configuration de
couverture et la documentation changent. Les décisions de B05 restent
inchangées : Argon2id, session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`,
5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et
`synchronize: false`.

Le chapitre **B07** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (334 paquets, 2 vulnérabilités de sévérité basse), `npm run lint`,
`npm run test:unit` (20 fichiers et 126 tests unitaires), `npm run test:cov`
(100 % des instructions, 93,8 % des branches, 100 % des fonctions, 100 % des
lignes), `npm run test:integration` (5 fichiers et 23 tests contre un PostgreSQL
18.7 jetable), `npm test` (unitaires, puis intégration, puis 3 fichiers et
28 tests e2e), `npm run build` et `npm run typecheck`. Les tests d'intégration
appliquent les quatre migrations au démarrage de chaque fichier et vident les
tables avec `TRUNCATE ... RESTART IDENTITY CASCADE` avant chaque test. B07
n'ajoute aucune dépendance : `embedded-postgres`, `supertest`, `vitest` et
`argon2` sont déjà présents depuis les chapitres précédents. Les décisions de B05
restent inchangées : Argon2id, session de 8 heures, cookie
`HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4,
TypeScript 6.0.3 et `synchronize: false`.

Le chapitre **B08** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (339 paquets, 2 vulnérabilités de sévérité basse),
`npm run lint`, `npm run test:unit` (21 fichiers et 152 tests unitaires),
`npm run test:cov` (100 % des instructions, 93,66 % des branches, 100 % des
fonctions, 100 % des lignes, avec des seuils à 95/90/95/95),
`npm run test:integration` (5 fichiers et 23 tests contre un PostgreSQL 18.7
jetable), `npm run test:e2e` (3 fichiers et 28 tests), `npm test` (les trois
suites), `npm run build` et `npm run typecheck`. B08 ajoute une seule dépendance :
`@nestjs/config@12.1.1`. La validation utilise `class-validator@0.15.1`, déjà
présent depuis B03. Les fichiers `.env` réels restent ignorés ; seul
`.env.example` est versionné. Les décisions de B05 restent inchangées : Argon2id,
session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes,
RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

Le chapitre **B09** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (339 paquets, 2 vulnérabilités de sévérité basse),
`npm run lint`, `npm run test:unit` (21 fichiers et 157 tests unitaires),
`npm run test:cov` (100 % des instructions, 93,05 % des branches avec
134/144, 100 % des fonctions avec 76/76, 100 % des lignes avec 261/261, seuils
à 95/90/95/95), `npm run test:integration` (6 fichiers et 27 tests contre un
PostgreSQL 18.7 jetable), `npm run test:e2e` (3 fichiers et 30 tests),
`npm test` (les trois suites), `npm run build` et `npm run typecheck`. B09
n'ajoute aucune dépendance : il utilise les relations de `typeorm@1.1.4` et le
journal `Logger` déjà fourni. Le test d'intégration mesure un N+1 naïf à
10 requêtes pour 3 matériels et 19 pour 6, contre 2 requêtes avec le dépôt
corrigé dans les deux cas. La migration
`1764850400000-AjouterCategoriesEtLiaisons.ts` crée `categorie` et
`materiel_categorie` ; les quatre migrations précédentes restent inchangées.
Les décisions de B05 et B08 restent inchangées : Argon2id, session de 8 heures,
cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

Le chapitre **B10** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (339 paquets, 2 vulnérabilités de sévérité basse),
`npm run lint`, `npm run test:unit` (26 fichiers et 196 tests unitaires),
`npm run test:cov` (100 % des instructions avec 317/317, 93,65 % des branches
avec 177/189, 100 % des fonctions avec 94/94, 100 % des lignes avec 315/315,
seuils à 95/90/95/95), `npm run test:integration` (7 fichiers et 38 tests
contre un PostgreSQL 18.7 jetable), `npm run test:e2e` (3 fichiers et 30
tests), `npm test` (les trois suites), `npm run build` et
`npm run typecheck`. B10 n'ajoute aucune dépendance. La migration
`1764850500000-AjouterRolesAdminEtUtilisateur.ts` convertit les anciens rôles et
remplace la contrainte par `utilisateur` et `admin` ; les cinq migrations
précédentes restent inchangées. Les tests d'intégration couvrent les refus
`403` d'un utilisateur ordinaire, l'autorisation du propriétaire et celle d'un
administrateur, ainsi que la liste des comptes réservée aux admins. Les
décisions de conception restent inchangées : Argon2id, session de 8 heures, cookie
`HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4,
TypeScript 6.0.3 et `synchronize: false`.

Le chapitre **B11** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (339 paquets, 2 vulnérabilités de sévérité basse),
`npm run lint`, `npm run test:unit` (28 fichiers et 209 tests unitaires),
`npm run test:cov` (100 % des instructions avec 328/328, 91,87 % des branches
avec 181/197, 100 % des fonctions avec 101/101, 100 % des lignes avec 326/326,
seuils à 95/90/95/95), `npm run test:integration` (8 fichiers et 50 tests contre
un PostgreSQL 18.7 jetable), `npm run test:e2e` (3 fichiers et 30 tests),
`npm test` (les trois suites), `npm run build` et `npm run typecheck`. B11
n'ajoute aucune dépendance npm. La migration
`1764850600000-AjouterIndexRechercheEtStatistiques.ts` active l'extension
`pg_trgm`, remplace `materiel_visible_idx` par un index composite et ajoute deux
index de recherche trigramme et un index de filtre par état. Le test
d'intégration insère 20 000 matériels, lance `VACUUM (ANALYZE)` et vérifie les
plans `EXPLAIN` des quatre index. Les décisions de conception restent inchangées :
Argon2id, session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`, 5 essais par
15 minutes, RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

Le chapitre **B12** a été vérifié le 6 décembre 2026 depuis un dossier propre
avec `npm ci` (339 paquets, 2 vulnérabilités de sévérité basse), `npm run lint`,
`npm run test:unit` (30 fichiers et 217 tests unitaires), `npm run test:cov`
(100 % des instructions avec 348/348, 91,17 % des branches avec 186/204, 100 %
des fonctions avec 108/108, 100 % des lignes avec 346/346, seuils à
95/90/95/95), `npm run test:integration` (8 fichiers et 50 tests contre un
PostgreSQL 18.7 jetable), `npm run test:e2e` (3 fichiers et 31 tests),
`npm test` (les trois suites), `npm run build` (application et migrations
compilées) et `npm run typecheck`. B12 n'ajoute aucune dépendance npm. La
commande `npm run migration:run:prod` a appliqué les sept migrations compilées
sur un PostgreSQL 18.7 jetable, et le JavaScript compilé a répondu `200` sur
`GET /sante/pret` en `NODE_ENV=production` sur la même base jetable. **Docker
n'a pas été lancé dans cet environnement** : l'image
`node:24.22.1-bookworm-slim` et l'image
`postgres:18.7` sont décrites, mais `docker build` et `docker compose up`
restent à rejouer sur une machine équipée. Les décisions de conception restent
inchangées : Argon2id, session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`,
5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et
`synchronize: false`.

Le bonus **C01** a été vérifié le 7 décembre 2026 depuis son dossier avec
`npm ci` (83 paquets, 0 vulnérabilité), `npm run lint` (aucun avertissement),
`npm run typecheck`, `npm test` (12 fichiers et 56 tests), `npm run test:cov`
(97,58 % des instructions avec 121/124, 92,64 % des branches avec 63/68, 100 %
des fonctions avec 54/54, 97,50 % des lignes avec 117/120, seuils à
85/80/85/85) et `npm run build`. `npm run start` a exécuté la démonstration
compilée. C01 n'ajoute aucune dépendance npm : il réutilise NestJS 12,
TypeScript 6.0.3, `class-validator` 0.15.1, `class-transformer` 0.5.1,
`reflect-metadata` 0.2.2, Vitest 5.1.2 et oxlint. Il ne dépend ni de
PostgreSQL, ni de Docker, ni d'un serveur HTTP. Les décisions de conception restent
inchangées : Argon2id, session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`,
5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et
`synchronize: false`.

Le bonus **C02** a été vérifié le 7 décembre 2026 depuis son dossier avec
`npm ci` (339 paquets, 2 vulnérabilités de sévérité basse), `npm run lint`
(aucun avertissement), `npm run build` (application et migrations compilées),
`npm run typecheck`, `npm test` (37 fichiers et 250 tests unitaires, 3 fichiers
et 23 tests d'intégration contre un PostgreSQL 18.7 jetable, 3 fichiers et
34 tests e2e) et `npm run test:cov` (100 % des instructions avec 401/401,
92,47 % des branches avec 209/226, 100 % des fonctions avec 118/118, 100 % des
lignes avec 398/398, seuils à 95/90/95/95). La commande
`npm run migration:run:prod` a appliqué les six migrations compilées sur un
PostgreSQL 18.7 jetable. C02 n'ajoute aucune dépendance npm :
il réutilise NestJS 12, TypeORM 1.1.4, TypeScript 6.0.3, `@nestjs/config`,
`argon2`, `class-validator` et Vitest. **Docker n'a pas été lancé dans cet
environnement** : l'image `node:24.22.1-bookworm-slim` et l'image
`postgres:18.7` sont décrites, mais `docker build` et `docker compose up`
restent à rejouer sur une machine équipée. Les décisions de conception restent
inchangées : Argon2id, session de 8 heures, cookie `HttpOnly`/`SameSite=Lax`,
5 essais par 15 minutes, RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et
`synchronize: false`.

## 2. Runtime et base

| Composant | Version retenue | Pourquoi |
|---|---|---|
| Node.js | **26.14.0** (LTS) | LTS active, supportée jusqu'en avril 2029. La CLI Nest 12 demande 22.22.3+, 24.15+ ou 26+. |
| npm | fourni avec Node | Pas de version séparée dans le socle. |
| PostgreSQL | **18.7** | Dernière mineure de la branche 18, supportée jusqu'en 2030. La 19.0 est sortie le 19 novembre 2026 ; on la testera après la formation avant de changer. |
| Image Docker de test | `postgres:18.7` | Même version en local et en CI. |
| Image Docker de production | `node:24.22.1-bookworm-slim` | Même version Node que la vérification de B12, image Debian slim. |

### Fenêtre de compatibilité

Le socle fonctionne avec les lignes suivantes :

- Node.js `^22.22.3`
- Node.js `^24.15.0`
- Node.js `>=26.0.0`

Le plancher `22.22.3` est imposé par `@nestjs/schematics` (donc par
`nest new`, `nest generate` et `nest upgrade`). TypeORM 1.1.4 demande aussi
Node `^20.19`, `^22.13` ou `>=24.11`. La recommandation reste **26.14.0**.

Le fichier `package.json` de chaque chapitre doit contenir :

```json
{
  "engines": {
    "node": "^22.22.3 || ^24.15.0 || >=26.0.0"
  }
}
```

## 3. Paquets npm

### NestJS

| Paquet | Version exacte | Rôle |
|---|---|---|
| `@nestjs/common` | `12.6.3` | Décorateurs, pipes, filtres, exceptions |
| `@nestjs/core` | `12.6.3` | Conteneur d'injection, bootstrap |
| `@nestjs/platform-express` | `12.6.3` | Adaptateur HTTP Express |
| `@nestjs/testing` | `12.6.3` | `Test.createTestingModule` |
| `@nestjs/cli` | `12.0.15` | `nest build`, `nest start`, `nest generate` |
| `@nestjs/schematics` | `12.0.17` | Générateurs utilisés par la CLI |
| `@nestjs/swagger` | `12.1.3` | Documentation OpenAPI, chapitre B04 |
| `@nestjs/config` | `12.1.1` | Configuration par environnement, chapitre B08 |
| `@nestjs/typeorm` | `12.0.3` | Intégration Nest + TypeORM, projet B |

### Base de données

| Paquet | Version exacte | Rôle |
|---|---|---|
| `typeorm` | `1.1.4` | ORM retenu par l'ADR-0001 |
| `pg` | `8.23.1` | Pilote PostgreSQL |
| `@types/pg` | `8.23.1` | Types du pilote |
| `tsx` | `4.23.15` | Exécuter la CLI TypeORM en TypeScript |

### Hachage

| Paquet | Version exacte | Rôle |
|---|---|---|
| `argon2` | `0.45.2` | Argon2id, paramètres OWASP, chapitre B03 |

### Validation et runtime

| Paquet | Version exacte | Rôle |
|---|---|---|
| `class-validator` | `0.15.1` | Validation des DTO (B03) |
| `class-transformer` | `0.5.1` | Transformation des entrées (B03) |
| `reflect-metadata` | `0.2.2` | Métadonnées des décorateurs |
| `rxjs` | `7.8.2` | Flux utilisés par Nest |
| `dotenv` | `18.0.10` | Chargement explicite d'un `.env` si nécessaire |
| `source-map-support` | `0.5.21` | Piles d'appel lisibles en production |

### Tests et qualité

| Paquet | Version exacte | Rôle |
|---|---|---|
| `typescript` | `6.0.3` | Compilateur |
| `vitest` | `5.1.2` | Tests unitaires et e2e |
| `@vitest/coverage-v8` | `5.1.2` | Couverture |
| `supertest` | `7.3.2` | Requêtes HTTP dans les tests e2e |
| `@types/supertest` | `7.2.1` | Types de supertest |
| `@types/express` | `5.0.6` | Types de la plateforme Express |
| `@types/node` | `26.6.11` | Types de Node 26 |
| `oxlint` | `1.96.0` | Lint rapide |
| `oxlint-tsgolint` | `7.0.2009` | Analyse de types pour `oxlint --type-aware` |
| `prettier` | `3.10.2` | Formatage |

### Pourquoi TypeScript 6 et pas 7 ?

TypeScript `7.0.2` est disponible au 4 décembre 2026. NestJS 12 est documenté et
validé avec TypeScript 6, et le socle reste sur `6.0.3` : une formation ne doit
pas mélanger une nouvelle version du framework et un nouveau compilateur dans le
même lot. Le passage à TypeScript 7 se fera dans un commit dédié, après avoir
rejoué tous les chapitres et vérifié `nest build`.

## 4. Règles de mise à jour

1. Une mise à jour = une branche et un commit dédié.
2. Lire le changelog officiel et la page de migration avant de changer.
3. Modifier ce fichier **et** les `package.json` concernés.
4. Régénérer `package-lock.json` avec `npm install`.
5. Lancer `npm run lint`, `npm test`, `npm run build` sur chaque chapitre.
6. Mettre à jour l'ADR si la décision structurante change.
7. Ne jamais accepter une version `*-rc`, `*-beta` ou `*-dev` dans le socle.

## 5. Commandes de vérification utilisées

```bash
npm view @nestjs/core version
npm view @nestjs/cli version
npm view @nestjs/schematics version
npm view @nestjs/swagger version
npm view @nestjs/config version
npm view @nestjs/typeorm version
npm view typeorm version
npm view pg version
npm view class-validator version
npm view class-transformer version
npm view argon2 version
npm view reflect-metadata version
npm view rxjs version
npm view typescript version
npm view vitest version
npm view supertest version
npm view oxlint version
npm view oxlint-tsgolint version
npm view prettier version
npm view tsx version
npm view dotenv version
npm view embedded-postgres@18.7.0-beta.19 version
npm view embedded-postgres dist-tags
npm view source-map-support version
npm view @types/node version
npm view @types/pg version
npm view @types/supertest version
npm view @types/express version
npm view @vitest/coverage-v8 version
```

## 6. Références

- Node.js — releases et statuts : <https://nodejs.org/en/about/previous-releases>
- Node.js — calendrier : <https://github.com/nodejs/release>
- NestJS 12 — notes de version : <https://github.com/nestjs/nest/releases/tag/v12.0.0>
- NestJS — guide de migration : <https://docs.nestjs.com/migration-guide>
- TypeORM 1.0 — notes : <https://typeorm.io/docs/releases/1.0/release-notes/>
- Prisma 7 — notes : <https://www.prisma.io/blog/announcing-prisma-orm-7-0-0>
- Prisma — migration vers la 7 : <https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7>
- PostgreSQL — versions supportées : <https://www.postgresql.org/support/versioning/>
- PostgreSQL 18.7 — notes : <https://www.postgresql.org/docs/18/release-18-7.html>
