# Chapitre B04 — Réponses, sérialisation et erreurs

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B03 : comptes utilisateurs, validation, email unique et hachage
Argon2id. B04 ajoute une forme de réponse unique, la mise en forme des objets,
un filtre d'exceptions au format RFC 9457, le temps de réponse et la pagination
du catalogue.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre :

- toutes les réponses réussies sont dans une enveloppe `{ donnees, meta }` ;
- le hash du mot de passe ne sort jamais, même quand l'objet le contient ;
- toutes les erreurs ont le format `application/problem+json` de la RFC 9457 ;
- `GET /materiels` accepte `page` et `taille` et renvoie une pagination claire ;
- chaque réponse indique son temps de traitement dans l'en-tête
  `X-Reponse-Temps` ;
- les tests unitaires et e2e passent, dont des tests e2e contre un vrai
  PostgreSQL.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B03**.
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

Réponse attendue (`201`), sans `mot_de_passe` ni `mot_de_passe_hash` :

```json
{
  "donnees": {
    "id": 4,
    "email": "voisin@exemple.test",
    "nom": "Camille",
    "role": "membre",
    "statut": "actif",
    "cree_le": "2026-12-05T10:00:00.000Z"
  },
  "meta": {
    "chemin": "/utilisateurs",
    "methode": "POST",
    "horodatage": "2026-12-05T10:00:00.000Z"
  }
}
```

Lit la fiche du compte. Le serveur a chargé le hash pour la lecture interne,
mais la sérialisation le retire :

```bash
curl -s http://localhost:3000/utilisateurs/4
```

Liste paginée du catalogue :

```bash
curl -s 'http://localhost:3000/materiels?page=1&taille=2'
```

Une erreur de validation, au format unique :

```bash
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{"email":"pas-un-email","nom":"Camille","mot_de_passe":"un-mot-de-passe-de-12-caracteres"}'
```

```json
{
  "type": "about:blank",
  "title": "Requête invalide",
  "status": 400,
  "detail": "Le corps de la requête est invalide.",
  "instance": "/utilisateurs",
  "erreurs": ["L'email n'est pas valide."]
}
```

## Routes

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | enveloppe `{statut:"ok"}` | vérifier que l'API répond |
| `POST` | `/utilisateurs` | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs/{id}` | un compte ou `400`/`404` | lire un compte |
| `GET` | `/materiels?page=&taille=` | page de matériels ou `400` | lire le catalogue |
| `GET` | `/materiels/{id}` | un matériel ou `400`/`404` | lire une fiche |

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
B04-reponses-serialisation/
  src/
    main.ts                             démarre Nest et branche la configuration
    app.module.ts                       module racine
    config/
      application.ts                    pipes, intercepteurs et filtre communs
      database.config.ts                lecture et validation de DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    common/
      serialisation/
        utilisateur-reponse.ts          @Exclude / @Expose, jamais de hash
        utilisateur-reponse.spec.ts     prouve que le hash ne sort pas
      interception/
        enveloppe-reponse.interceptor.ts enveloppe { donnees, meta }
        temps-reponse.interceptor.ts     en-tête X-Reponse-Temps
      filtres/
        filtre-exceptions-http.ts        format RFC 9457 unique
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/                          utilisateur, materiel, emprunt
    utilisateurs/
      utilisateurs.controller.ts        POST et GET /utilisateurs/:id
      utilisateurs.service.ts           création, unicité, lecture interne
      dto/creer-utilisateur.dto.ts      corps attendu et validation
      domain/                           contrats du dépôt et du hachage
      infrastructure/                   adaptateurs TypeORM et Argon2id
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              pagination et 404
      dto/pagination.dto.ts             page et taille validées
      domain/                           contrat du dépôt et types de page
      infrastructure/                   adaptateur TypeORM paginé
    sante/                              GET /sante
    seed/                               données de démonstration
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e B02 et pagination B04
    utilisateurs.e2e-spec.ts            e2e B03 et sérialisation B04
    support/base-de-test.ts             démarre la base jetable
  docs/
    05-reponses-et-erreurs.md           ce chapitre : format, erreurs, pagination
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
```

## Versions

Les versions sont figées et vérifiées le 5 décembre 2026 auprès du registre npm
(les mêmes données que `npm view`). B04 n'ajoute aucune dépendance : il réutilise
`class-transformer` et `class-validator` déjà présents en B03.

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
Tests unitaires : 10 fichiers, 38 tests passés
Tests e2e       : 2 fichiers, 22 tests passés (PostgreSQL réel)
Lint            : OK
Build           : OK
Typecheck       : OK
```

Les tests e2e couvrent la pagination, la validation de `page` et `taille`, le
format RFC 9457, l'en-tête de temps de réponse et l'absence du hash dans toutes
les réponses.

## Décisions

- Toutes les réponses réussies passent par `EnveloppeReponseInterceptor`.
- `ClassSerializerInterceptor` et `@Exclude`/`@Expose` forment la dernière
  barrière contre les champs sensibles.
- Les erreurs passent par `FiltreExceptionsHttp` et respectent la RFC 9457.
- La pagination utilise `page` et `taille`, avec un maximum de 50 éléments.
- Aucune migration n'est ajoutée : B04 ne change pas le schéma.

## Sources

- NestJS — Interceptors : <https://docs.nestjs.com/interceptors>
- NestJS — Exception filters : <https://docs.nestjs.com/exception-filters>
- NestJS — Serialization : <https://docs.nestjs.com/techniques/serialization>
- NestJS — Validation : <https://docs.nestjs.com/techniques/validation>
- class-transformer : <https://github.com/typestack/class-transformer>
- class-validator : <https://github.com/typestack/class-validator>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- RFC 9110 — HTTP Semantics : <https://www.rfc-editor.org/rfc/rfc9110.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- OWASP API Security Top 10 — Broken Object Property Level Authorization :
  <https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/>
- OWASP — Error Handling Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
