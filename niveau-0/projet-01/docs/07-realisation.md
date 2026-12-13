# Réalisation — Raccourcisseur d'URL

## 1. État

L'étape 7 est couverte. L'API NestJS est dans [`../api/`](../api/README.md). Elle implémente les cinq routes du contrat [`../openapi.yaml`](../openapi.yaml) et se connecte à PostgreSQL en production avec `DATABASE_URL`.

Les tests utilisent PGlite, un PostgreSQL embarqué en WebAssembly, sans Docker et sans serveur à lancer. La même migration SQL sert en production et dans les tests.

## 2. Arborescence

```text
api/
  src/
    main.ts                     point d'entrée
    app.module.ts               module racine
    app.setup.ts                validation, erreurs, Swagger, limite de corps
    config.ts                   variables d'environnement
    common/
      application-error.ts      erreur applicative avec statut et code
      problem.ts                types RFC 9457
      problem.filter.ts         filtre global application/problem+json
      problem-response.dto.ts   schémas Swagger des erreurs
      validation.ts             ValidationPipe global
    database/
      database.module.ts        pool PostgreSQL ou client de test
      pg-sql.client.ts          pilote pg en production
      sql-client.ts             interface SQL minimale
    liens/
      liens.module.ts
      liens.controller.ts       routes /liens
      redirect.controller.ts    route /{code}
      liens.service.ts          cas d'usage
      domain/
        code-court.ts           format, codes réservés, génération Base36
        expiration.ts           date future
        url-originale.ts        http/https, taille, identifiants
        lien.ts                 statut calculé
        lien.repository.ts      interface du repository
      dto/                      entrées et sorties Swagger
      infrastructure/
        postgres-lien.repository.ts   requêtes SQL
  migrations/0001-init.sql      même migration que ../migrations
  test/
    support/                    PGlite et application de test
    liens.e2e-spec.ts           routes, erreurs, pagination, clics
    contrat.e2e-spec.ts         Swagger et conformité au contrat
```

## 3. Modules et couches

| Élément | Responsabilité | Dépend de |
|---|---|---|
| `LiensController` | HTTP, codes de statut, en-tête `Location` | `LiensService` |
| `RedirectController` | Route `/{code}`, `302`, `Cache-Control` | `LiensService` |
| `LiensService` | Cas d'usage, orchestration, erreurs métier | `LienRepository` et domaine |
| Domaine | Code, URL, expiration, statut | aucune dépendance NestJS ou SQL |
| `PostgresLienRepository` | SQL PostgreSQL | interface `SqlClient` |
| `ProblemFilter` | Format d'erreur unique RFC 9457 | `ApplicationError` et exceptions NestJS |

Le contrôleur ne contient aucune règle métier. Le domaine ne connaît ni NestJS ni PostgreSQL. Le repository est derrière l'interface `LienRepository`.

## 4. Contrat interne

- **Entrée de création** : `url_originale` obligatoire, `code` et `expire_le` facultatifs.
- **Sortie** : le schéma `Lien` du contrat, avec `url_courte`, `statut` et les compteurs de clics.
- **Erreurs** : `400`, `404`, `409`, `410`, `413` et `503` en `application/problem+json`.
- **Redirection** : `302` avec `Location` et `Cache-Control: no-store`. Le clic est enregistré en best-effort : un échec de comptage ne bloque pas la redirection.

## 5. Configuration

| Variable | Rôle | Obligatoire | Valeur par défaut |
|---|---|---|---|
| `DATABASE_URL` | Chaîne de connexion PostgreSQL | oui en production | — |
| `PORT` | Port HTTP | non | `3000` |
| `PUBLIC_BASE_URL` | Base des en-têtes `Location` | non | `http://localhost:3000` |
| `PUBLIC_SHORT_BASE_URL` | Base de `url_courte` | non | `https://sho.rt` |
| `BODY_LIMIT` | Taille maximale du corps JSON | non | `8kb` |

En production, appliquer la migration une fois avant de démarrer :

```bash
psql "$DATABASE_URL" -f migrations/0001-init.sql
```

## 6. Persistance

- Le pilote de production est `pg` avec un pool de 10 connexions.
- Les tests injectent un client PGlite derrière la même interface `SqlClient`.
- La création s'appuie sur la contrainte `UNIQUE (code)`. Un alias en conflit renvoie `409` ; un code généré en collision est retiré au sort, jusqu'à cinq essais.
- La désactivation est logique : `supprime_le = COALESCE(supprime_le, now())`. Le lien et ses clics restent en base.
- La liste utilise `LIMIT`/`OFFSET`, un tri `cree_le` et `id`, et des statistiques calculées par `LATERAL`.

## 7. Erreurs et validation

- `ValidationPipe` refuse les champs inconnus (`whitelist` et `forbidNonWhitelisted`).
- Les erreurs de validation renvoient un tableau `errors` avec un pointeur JSON, par exemple `#/url_originale`.
- `ProblemFilter` transforme aussi les erreurs du parseur JSON et les pannes de connexion PostgreSQL.
- Une panne de base renvoie `503` avec `Retry-After: 5`.
- Les erreurs internes ne renvoient ni pile ni détail technique.

## 8. Swagger

`configurerApplication` construit le document Swagger à partir des décorateurs et des DTO.

- Interface : `http://localhost:3000/docs`
- JSON : `http://localhost:3000/docs-json`
- YAML : `http://localhost:3000/docs-yaml`

Le test `contrat.e2e-spec.ts` vérifie que les chemins et les `operationId` générés correspondent à [`../openapi.yaml`](../openapi.yaml).

## 9. Commandes

```bash
cd projet-01/api
npm ci
npm run build
npm test
DATABASE_URL="postgres://user:pass@localhost:5432/raccourcisseur" npm run start:prod
```

`npm test` exécute les tests unitaires puis les tests e2e. Aucun Docker, aucun PostgreSQL externe n'est nécessaire pour les tests.
