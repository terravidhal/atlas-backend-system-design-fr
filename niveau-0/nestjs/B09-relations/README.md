# Chapitre B09 — Relations entre entités

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B08 : authentification, session serveur, configuration validée,
migrations, tests unitaires, tests d'intégration et tests e2e. B09 ajoute les
relations TypeORM un-à-plusieurs et plusieurs-à-plusieurs, une migration pour
la table de liaison, un chargement explicite (aucun `eager`) et la correction
d'un problème N+1 mesuré.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de relations,
de table de liaison et de N+1 sont détaillées dans
[`docs/10-relations.md`](docs/10-relations.md). Le choix des relations
explicites est consigné dans
[`docs/adr/0004-relations.md`](docs/adr/0004-relations.md).

## Objectif

À la fin de ce chapitre :

- on explique la différence entre un-à-plusieurs et plusieurs-à-plusieurs ;
- on sait quel côté possède la clé étrangère et quel côté porte `@JoinTable` ;
- le catalogue renvoie le propriétaire résumé et les catégories d'un matériel ;
- les relations sont chargées explicitement, sans `eager: true` ;
- une migration crée `categorie` et `materiel_categorie` ;
- le problème N+1 est montré avec un compteur de requêtes, puis corrigé ;
- le chargement corrigé garde un nombre de requêtes constant quand le nombre
  de matériels augmente ;
- les tests unitaires, d'intégration et e2e passent avec un vrai PostgreSQL.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B08**.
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

B09 n'ajoute aucune dépendance : il réutilise NestJS 12, TypeORM 1.1.4,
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

Le seed crée trois catégories : Outillage, Cuisine et Jardin. Il associe aussi
les matériels de démonstration à leurs catégories.

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal :

```bash
curl -s 'http://localhost:3000/materiels?categorie=outillage'
```

Réponse réelle observée (les dates dépendent du moment du seed) :

```json
{
  "donnees": {
    "elements": [
      {
        "id": 2,
        "proprietaire_id": 1,
        "proprietaire": { "id": 1, "nom": "Camille" },
        "nom": "Échelle",
        "etat": "bon",
        "description": "Échelle pliante de deux mètres.",
        "categories": [
          { "id": 1, "nom": "Outillage", "slug": "outillage" },
          { "id": 3, "nom": "Jardin", "slug": "jardin" }
        ],
        "cree_le": "2026-12-06T13:24:45.496Z"
      },
      {
        "id": 1,
        "proprietaire_id": 1,
        "proprietaire": { "id": 1, "nom": "Camille" },
        "nom": "Perceuse",
        "etat": "bon",
        "description": "Avec sa boîte et ses forets.",
        "categories": [
          { "id": 1, "nom": "Outillage", "slug": "outillage" }
        ],
        "cree_le": "2026-12-06T13:24:45.476Z"
      }
    ],
    "pagination": { "page": 1, "taille": 10, "total": 2, "nombre_pages": 1 }
  },
  "meta": {
    "chemin": "/materiels?categorie=outillage",
    "methode": "GET",
    "horodatage": "2026-12-06T13:24:46.066Z"
  }
}
```

Le filtre choisit les matériels, mais la réponse garde **toutes** leurs
catégories. C'est le rôle de la jointure de filtre séparée expliquée dans le
guide.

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

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | enveloppe `{statut:"ok"}` | vérifier que l'API répond |
| `POST` | `/utilisateurs` | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs/{id}` | un compte ou `400`/`404` | lire un compte |
| `POST` | `/sessions` | une session ou `400`/`401`/`429` | se connecter |
| `GET` | `/sessions/moi` | la session courante ou `401` | route protégée |
| `DELETE` | `/sessions` | `204` ou `401` | se déconnecter |
| `GET` | `/materiels?page=&taille=&categorie=` | page de matériels avec propriétaire et catégories | lire le catalogue |
| `GET` | `/materiels/{id}` | une fiche avec propriétaire et catégories | lire une fiche |

Les autres routes du contrat (`openapi.yaml`) seront implémentées aux chapitres
suivants. Les droits par rôle arrivent en B10.

## Le N+1 en un tableau

Mesure réelle dans `test/integration/relations.integration-spec.ts` :

| Matériels | Chargement naïf | Chargement corrigé |
|---|---|---|
| 3 | 10 requêtes | 2 requêtes |
| 6 | 19 requêtes | 2 requêtes |

Le chargement corrigé utilise une requête de page avec ses jointures et une
requête de comptage. Le nombre ne dépend pas du nombre de matériels.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run build` | compile dans `dist/` |
| `npm run lint` | analyse le code |
| `npm test` | tests unitaires, puis intégration, puis e2e |
| `npm run test:unit` | tests unitaires seulement |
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
B09-relations/
  src/
    main.ts                             démarre Nest et branche la configuration
    app.module.ts                       module racine
    config/                             environnements, configuration, base, validation
    common/                             enveloppe, temps de réponse, filtre RFC 9457
    base-de-donnees/
      base-de-donnees.module.ts         TypeORM + ConfigService
      entites/
        utilisateur.entity.ts           OneToMany vers matériels et emprunts
        materiel.entity.ts              ManyToOne propriétaire, OneToMany emprunts,
                                        ManyToMany catégories avec @JoinTable
        emprunt.entity.ts               ManyToOne matériel et emprunteur
        categorie.entity.ts             NOUVEAU : ManyToMany inverse
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              pagination et 404
      dto/
        pagination.dto.ts               page et taille validées
        lister-materiels.dto.ts         NOUVEAU : filtre par slug de catégorie
      domain/depot-materiel.ts          contrat + vues propriétaire et catégorie
      infrastructure/
        depot-materiel.typeorm.ts       chargement explicite, jointure de filtre,
                                        N+1 corrigé
    utilisateurs/                       comptes et hachage Argon2id
    auth/                               connexion, session, garde, déconnexion
    sante/                              GET /sante
    seed/                               données de démonstration + catégories
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
    1764850400000-AjouterCategoriesEtLiaisons.ts   NOUVEAU
  test/
    base-de-donnees.e2e-spec.ts         e2e du catalogue et des contraintes
    utilisateurs.e2e-spec.ts            e2e des comptes
    auth.e2e-spec.ts                    e2e de l'authentification
    integration/
      catalogue-et-schema.integration-spec.ts
      connexion.integration-spec.ts
      erreurs-rfc9457.integration-spec.ts
      inscription.integration-spec.ts
      limite-essais.integration-spec.ts
      relations.integration-spec.ts     NOUVEAU : relations et N+1
      support/                          base, fabriques, contexte, compteur
    support/base-de-test.ts             démarre PostgreSQL jetable
    setup-environnement.ts              NODE_ENV=test + URL jetable
  docs/
    00-modele-de-donnees.md             modèle B09 avec catégories
    10-relations.md                     NOUVEAU : relations et N+1
    adr/0004-relations.md               NOUVEAU : décision de B09
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API, version 0.5.0
```

## Versions

Les versions sont figées et vérifiées le 6 décembre 2026. B09 n'ajoute aucune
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
npm run test:unit   : 21 fichiers, 157 tests passés
npm run test:cov    : 100 % statements (262/262), 93,05 % branches (134/144),
                      100 % functions (76/76), 100 % lines (261/261)
npm run test:integration : 6 fichiers, 27 tests passés
npm run test:e2e    : 3 fichiers, 30 tests passés
npm test            : 21 fichiers / 157 tests unitaires,
                      6 fichiers / 27 tests d'intégration,
                      3 fichiers / 30 tests e2e
npm run build       : OK
npm run typecheck   : OK
```

Les tests d'intégration et e2e utilisent un PostgreSQL 18.7 jetable démarré par
`embedded-postgres` sur le port `55432`. Docker n'est pas nécessaire.

## Décisions

- Relations `@ManyToOne` / `@OneToMany` pour propriétaire, matériel et
  emprunteur ; ces relations réutilisent les colonnes créées en B02.
- `@ManyToMany` entre `Materiel` et `Categorie`, avec `@JoinTable` sur
  `Materiel.categories` et une table `materiel_categorie`.
- Chargement explicite : aucun `eager: true`. Une lecture sans `relations` ne
  charge pas la relation.
- Filtre par catégorie dans la même requête que la page, avec une jointure de
  filtre séparée pour garder toutes les catégories de la réponse.
- `distinct(true)` et `skip`/`take` pour paginer avec des jointures.
- N+1 mesuré et corrigé : 10 requêtes pour 3 matériels et 19 pour 6 en naïf,
  contre 2 requêtes dans les deux cas avec le dépôt corrigé.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B09 ne fait pas

- Aucune route d'écriture : `POST /materiels` et les routes d'emprunt restent
  à venir.
- Aucun droit par rôle : B10 s'en charge.
- Aucun `eager` ni `lazy` : le chargement reste explicite.
- Aucune entité de liaison avec colonnes supplémentaires (ordre, date
  d'ajout) : un `@ManyToMany` simple suffit au besoin actuel.
- Aucun cache ni optimisation au-delà de la correction du N+1.
- Aucun changement aux seuils de sécurité de B05.

## Sources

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

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
