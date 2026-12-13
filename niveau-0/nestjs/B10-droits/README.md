# Chapitre B10 — Droits : admin et utilisateur

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B09 : authentification, session serveur, configuration validée,
migrations, relations TypeORM, tests unitaires, tests d'intégration et tests
e2e. B10 ajoute deux rôles (`utilisateur`, `admin`), une garde de rôles, la
propriété d'une ressource, des refus `403` au format RFC 9457 et les tests des
refus.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de rôle, de
propriété et de refus sont détaillées dans
[`docs/11-droits.md`](docs/11-droits.md). Le choix des deux rôles et de la
vérification dans le service est consigné dans
[`docs/adr/0005-droits.md`](docs/adr/0005-droits.md).

## Objectif

À la fin de ce chapitre :

- on distingue authentification (`401`) et autorisation (`403`) ;
- on explique les deux rôles `utilisateur` et `admin` ;
- on écrit un décorateur `@Roles(...)` et une garde `GardeRoles` ;
- on protège `GET /utilisateurs` par le rôle admin ;
- on publie un matériel au nom de l'utilisateur connecté ;
- on modifie ou retire un matériel seulement si l'on est propriétaire ou admin ;
- les refus sortent en `application/problem+json`, avec un type dédié ;
- les tests unitaires et d'intégration prouvent les refus, pas seulement les
  succès ;
- les décisions de conception restent inchangées.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B09**.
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

B10 n'ajoute aucune dépendance : il réutilise NestJS 12, TypeORM 1.1.4,
`@nestjs/config` et les outils de test déjà présents depuis B08.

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

### 4. Appliquer les migrations et le seed

```bash
npm run migration:run
npm run seed
```

Le seed crée trois catégories et deux rôles : Camille et Alex sont
`utilisateur`, Morgan est `admin`. Tous utilisent le mot de passe de
démonstration `demonstration-locale-2026`, réservé à une base locale.

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal, connecte-toi puis publie un matériel :

```bash
curl -s -c cookies.txt -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"camille@exemple.test","mot_de_passe":"demonstration-locale-2026"}'

curl -s -b cookies.txt -X POST http://localhost:3000/materiels \
  -H 'Content-Type: application/json' \
  -d '{"nom":"Scie circulaire","etat":"bon","description":"Avec sa lame."}'
```

La réponse est enveloppée dans `donnees` et `meta`, comme depuis B04. Le champ
`proprietaire_id` vaut l'identifiant de Camille, même si le corps ne le
contient pas.

Un refus de droit a cette forme :

```json
{
  "type": "https://exemple.test/problem/acces-refuse",
  "title": "Accès refusé",
  "status": 403,
  "detail": "Seul le propriétaire de ce matériel ou un administrateur peut effectuer cette action.",
  "instance": "/materiels/2"
}
```

### 6. Lancer les tests

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

`npm test` exécute dans l'ordre les tests unitaires, les tests d'intégration et
les tests e2e.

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
| `GET` | `/materiels?page=&taille=&categorie=` | public | page de matériels | lire le catalogue |
| `GET` | `/materiels/{id}` | public | une fiche ou `404` | lire une fiche |
| `POST` | `/materiels` | session | le matériel créé ou `401` | publier un matériel |
| `PATCH` | `/materiels/{id}` | propriétaire ou admin | le matériel modifié ou `401`/`403`/`404` | modifier |
| `DELETE` | `/materiels/{id}` | propriétaire ou admin | `204` ou `401`/`403`/`404` | retirer du catalogue |

## Les deux règles de B10

### Rôle

`@Roles('admin')` pose une métadonnée. `GardeRoles` la lit avec `Reflector` et
compare le rôle de `requete.sessionActive`. La garde s'exécute après
`GardeSession`.

| Rôle | Droits |
|---|---|
| `utilisateur` | publier, modifier et retirer ses propres matériels |
| `admin` | tout ce que fait un utilisateur, plus les matériels des autres comptes et la liste des comptes |

### Propriété

Le service charge seulement `{ id, proprietaireId }`, puis applique :

```ts
if (utilisateur.role !== 'admin' &&
    materiel.proprietaireId !== utilisateur.id) {
  throw accesRefuse('Seul le propriétaire ... peut effectuer cette action.');
}
```

Un utilisateur sans droit reçoit `403`, pas `401` : sa session est valide, mais
la règle métier refuse l'action. Si la ressource n'existe pas, la réponse est
`404` avant toute discussion de droit.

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
B10-droits/
  src/
    main.ts                             démarre Nest et branche la configuration
    app.module.ts                       module racine
    config/                             environnements, configuration, base, validation
    common/
      erreurs/acces-refuse.ts           fabrique un 403 RFC 9457
      filtres/filtre-exceptions-http.ts format d'erreur unique
      interception/                     enveloppe et temps de réponse
      serialisation/                    jamais de hash dans une réponse
    base-de-donnees/
      entites/
        utilisateur.entity.ts           rôle typé `Role`, défaut `utilisateur`
        materiel.entity.ts              propriétaire, emprunts, catégories
        emprunt.entity.ts               matériel et emprunteur
        categorie.entity.ts             plusieurs-à-plusieurs inverse
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    utilisateurs/
      domain/role.ts                    ROLES, type Role, estRole
      domain/depot-utilisateur.ts       contrat, dont lister()
      infrastructure/                   adaptateur TypeORM, dont lister()
      dto/lister-utilisateurs.dto.ts    pagination de l'administration
      utilisateurs.controller.ts        POST, GET /:id et GET admin
      utilisateurs.service.ts           création, unicité, lecture, liste
    auth/
      decorators/roles.decorator.ts     @Roles(...)
      garde-roles.ts                    compare le rôle de la session
      garde-session.ts                  vérifie le cookie et la session
      auth.controller.ts                POST/GET/DELETE /sessions
      auth.service.ts                   connexion, déconnexion, validation
      domain/session.ts                 SessionActive, sessionDe
      infrastructure/                   dépôts, jeton, cookies
    catalogue/
      catalogue.controller.ts           GET, POST, PATCH, DELETE
      catalogue.service.ts              pagination, 404, droits de propriété
      dto/creer-materiel.dto.ts         corps de POST
      dto/modifier-materiel.dto.ts      corps de PATCH
      domain/depot-materiel.ts          vues et contrat, dont la gestion
      infrastructure/                   chargement explicite, création, retrait
    seed/                               données de démonstration + admin
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts
    1764850500000-AjouterRolesAdminEtUtilisateur.ts   NOUVEAU
  test/
    base-de-donnees.e2e-spec.ts         catalogue, migrations, contraintes
    utilisateurs.e2e-spec.ts            comptes et sérialisation
    auth.e2e-spec.ts                    authentification
    integration/
      catalogue-et-schema.integration-spec.ts
      connexion.integration-spec.ts
      droits.integration-spec.ts        NOUVEAU : rôles, propriété, refus
      erreurs-rfc9457.integration-spec.ts
      inscription.integration-spec.ts
      limite-essais.integration-spec.ts
      relations.integration-spec.ts
      support/                          base, fabriques, contexte, compteur
    support/base-de-test.ts             démarre PostgreSQL jetable
    setup-environnement.ts              NODE_ENV=test + URL jetable
  docs/
    00-modele-de-donnees.md             modèle B10 et rôles
    11-droits.md                        NOUVEAU : rôles, propriété, 403
    adr/0005-droits.md                  NOUVEAU : décision de B10
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API, version 0.6.0
```

## Versions

Les versions sont figées et vérifiées le 6 décembre 2026. B10 n'ajoute aucune
dépendance.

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

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

Commandes rejouées dans ce dossier, avec Node **24.22.1** :

```text
npm ci              : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint        : OK
npm run test:unit   : 26 fichiers, 196 tests passés
npm run test:cov    : 100 % statements (317/317), 93,65 % branches (177/189),
                      100 % functions (94/94), 100 % lines (315/315)
npm run test:integration : 7 fichiers, 38 tests passés
npm run test:e2e    : 3 fichiers, 30 tests passés
npm test            : 26 fichiers / 196 tests unitaires,
                      7 fichiers / 38 tests d'intégration,
                      3 fichiers / 30 tests e2e
npm run build       : OK
npm run typecheck   : OK
```

Les tests d'intégration et e2e utilisent un PostgreSQL 18.7 jetable démarré par
`embedded-postgres` sur le port `55432`. Docker n'est pas nécessaire.

Les tests de B10 couvrent :

- la garde `GardeRoles` : route sans règle, rôle vide, admin accepté,
  utilisateur refusé, session absente, priorité méthode > classe, `url` de
  secours ;
- la création d'un matériel au nom de la session ;
- la modification et le retrait par le propriétaire ;
- le refus `403` pour un autre utilisateur ;
- l'autorisation d'un administrateur sur la ressource d'un autre ;
- la liste des comptes réservée aux admins, sans hash ;
- les DTO de création, de modification et de pagination ;
- la migration `0006` et les six migrations appliquées.

## Décisions

- Deux rôles seulement : `utilisateur` et `admin`. La migration `0006`
  convertit `membre` et `moderateur`.
- `@Roles(...)` pose une métadonnée ; `GardeRoles` la lit avec `Reflector`.
- `GardeSession` passe avant `GardeRoles` dans `@UseGuards`.
- La propriété est vérifiée dans `CatalogueService`, avec une vue minimale
  `{ id, proprietaireId }`.
- Un administrateur passe outre la propriété ; un utilisateur ordinaire non.
- Les refus de droit sont des `403` RFC 9457 avec le type
  `https://exemple.test/problem/acces-refuse`.
- `DELETE /materiels/:id` est une suppression logique (`masque_le`).
- `GET /utilisateurs` est réservé aux admins et ne renvoie jamais le hash.
- `UtilisateursModule` et `AuthModule` utilisent `forwardRef` pour leur cycle.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B10 ne fait pas

- Aucun rôle `moderateur` ni permission fine par action.
- Aucune route d'emprunt : les demandes, acceptations et retours restent à
  venir.
- Aucune révocation de session à la suspension d'un compte.
- Aucun journal d'audit des actions d'administration.
- Aucune vérification de propriété au niveau SQL (row-level security) : la
  règle est dans le service, testée.
- Aucun changement aux seuils de sécurité de B05.

## Sources

Consultées le 6 décembre 2026.

- NestJS — Guards : <https://docs.nestjs.com/guards>
- NestJS — Authorization : <https://docs.nestjs.com/security/authorization>
- NestJS — Circular dependency :
  <https://docs.nestjs.com/fundamentals/circular-dependency>
- OWASP — Authorization Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- MDN — 403 Forbidden :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403>
- PostgreSQL 18 — `ALTER TABLE` :
  <https://www.postgresql.org/docs/18/sql-altertable.html>
- TypeORM — Relations : <https://typeorm.io/docs/relations/relations>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
