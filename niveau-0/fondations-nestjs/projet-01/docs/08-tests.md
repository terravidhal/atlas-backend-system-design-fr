# Tests — Raccourcisseur d'URL

## 1. Stratégie

| Niveau | Ce qu'on teste | Outil | Commande |
|---|---|---|---|
| Unitaire | format du code, URL, expiration, statut, service | Vitest | `npm run test:unit` |
| E2E API | routes, validation, erreurs, pagination, clics | Supertest + PGlite | `npm run test:e2e` |
| Contrat | chemins et opérations du contrat | Swagger généré + `openapi.yaml` | `npm run test:e2e` |

`npm test` lance les deux niveaux. PGlite est un PostgreSQL embarqué qui s'exécute dans le processus Node : aucun Docker, aucun service à démarrer, aucune base à préparer.

## 2. Tests unitaires

| Fichier | Cas couverts |
|---|---|
| `code-court.spec.ts` | alias conforme, mauvaise longueur, majuscules, codes réservés, génération Base36 |
| `url-originale.spec.ts` | http/https, schémas exécutables, URL relatives, identifiants, espaces, taille maximale |
| `expiration.spec.ts` | date future, absence, date passée, date invalide, date sans heure |
| `lien.spec.ts` | statut `ACTIF`, `EXPIRE`, `SUPPRIME` |
| `liens.service.spec.ts` | création, retry sur collision, alias en conflit, URL invalide, redirection, clic en échec, 404, 410 |

## 3. Tests e2e des routes

Chaque route du contrat a au moins un cas heureux et un cas d'erreur.

| Route | Cas | Code attendu | Corps ou en-tête attendu |
|---|---|---|---|
| `GET /liens` | liste paginée | `200` | `items`, `page`, `limit`, `total` |
| `GET /liens` | tri et filtre par code | `200` | bon ordre, `total` filtré |
| `GET /liens` | `limit=0` | `400` | `problem+json`, pointeur `#/limit` |
| `POST /liens` | code généré | `201` | `Location`, code de 8 caractères Base36 |
| `POST /liens` | alias et expiration future | `201` | code demandé, `expire_le` renseigné |
| `POST /liens` | alias déjà pris | `409` | `CODE_DEJA_UTILISE` |
| `POST /liens` | code réservé ou mal formé | `400` | `CODE_RESERVE` ou `CODE_INVALIDE` |
| `POST /liens` | schéma exécutable, identifiants, date passée | `400` | `URL_INVALIDE` ou `DATE_EXPIRATION_INVALIDE` |
| `POST /liens` | champ absent ou inconnu | `400` | `VALIDATION` avec pointeurs |
| `POST /liens` | corps supérieur à 8 Ko | `413` | `CORPS_TROP_VOLUMINEUX` |
| `POST /liens` | JSON mal formé | `400` | `JSON_INVALIDE` |
| `GET /liens/{id}` | statistiques après deux clics | `200` | `total_clics = 2`, premier et dernier clic |
| `GET /liens/{id}` | UUID inconnu | `404` | `LIEN_INTROUVABLE` |
| `GET /liens/{id}` | UUID invalide | `400` | `REQUETE_INVALIDE` |
| `DELETE /liens/{id}` | désactivation | `204` | aucun corps |
| `DELETE /liens/{id}` | après désactivation | `204` | idempotent |
| `DELETE /liens/{id}` | UUID inconnu | `404` | `LIEN_INTROUVABLE` |
| `GET /{code}` | lien actif | `302` | `Location`, `Cache-Control: no-store` |
| `GET /{code}` | code inconnu | `404` | `LIEN_INTROUVABLE` |
| `GET /{code}` | lien expiré | `410` | `LIEN_INDISPONIBLE` |
| `GET /{code}` | lien désactivé | `410` | `LIEN_INDISPONIBLE` |

Toutes les erreurs sont vérifiées en `application/problem+json`, avec `type`, `title`, `status` et `code`.

## 4. Test de contrat

`contrat.e2e-spec.ts` :

1. vérifie que `/docs` et `/docs-json` répondent ;
2. compare la liste des chemins générés par Swagger à celle de [`../openapi.yaml`](../openapi.yaml) ;
3. vérifie que chaque opération a un `operationId`, une réponse `2xx` ou `3xx` et une réponse d'erreur `4xx` ou `5xx`.

## 5. Isolation des tests

Chaque test e2e crée une base PGlite en mémoire, applique `migrations/0001-init.sql`, démarre l'application NestJS et injecte le client PGlite à la place du pool PostgreSQL. L'application est fermée après chaque test, ce qui ferme aussi la base.

Cela permet de tester les vraies contraintes SQL — unicité, format du code, schéma d'URL, clé étrangère — sans mock de repository.

## 6. Résultats

Au 29 novembre 2026 :

- `npm run build` : succès.
- `npm run test:unit` : 23 tests réussis.
- `npm run test:e2e` : 18 tests réussis.
- `npm test` : les deux suites réussissent.

## 7. Ce qui n'est pas encore testé

- La panne réelle de PostgreSQL en production : le filtre la transforme en `503`, mais le test e2e utilise PGlite.
- La charge et la latence : le test k6 appartient à l'étape 10.
- L'authentification et les quotas : hors périmètre de la v1.
