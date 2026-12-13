# Projet 1 — Raccourcisseur d'URL

> Pour toi. Premier projet du parcours : une API qui crée un lien court, redirige et compte les clics.
> Pas de front-end. On conçoit d'abord, on code ensuite, et on teste uniquement les API.

## En une phrase

`POST /liens` crée un lien, `GET /{code}` redirige vers l'URL d'origine et `GET /liens/{id}` renvoie les statistiques. Une seule API NestJS, une seule base PostgreSQL.

## Rôle dans le parcours

Le raccourcisseur d'URL apparaît trois fois, avec trois buts différents :

| Où | Ce que tu produis | Moment |
|---|---|---|
| [`exercices/01-raccourcisseur-url.md`](../exercices/01-raccourcisseur-url.md) | une réponse de conception écrite en 45 minutes, sans code | après la méthode de conception |
| **`projet-01/`** (ce dossier) | une API NestJS simple en SQL direct, avec tests | après C02, ou après B01 à B12 |
| [`nestjs/C02-revision-raccourcisseur/`](../nestjs/C02-revision-raccourcisseur/README.md) | une seconde version, avec TypeORM, auth, droits et Docker | après B01 à B12 |

L'exercice 01 travaille la **conception**, `projet-01` travaille la **livraison
simple**, C02 travaille la **révision avancée**. Les trois ne se remplacent pas.

## État

Le projet couvre les étapes 1 à 8 : la conception et l'API NestJS dans
[`api/`](api/README.md), avec PostgreSQL en production via `DATABASE_URL`,
PGlite pour les tests, validation, erreurs RFC 9457, Swagger et tests unitaires
et e2e. Les étapes 9 et 10 (observabilité, montée en charge) restent à faire.

Les documents de conception sont numérotés `00`, `01`, `02`, `04`, `05`, `07`,
`08`. Les étapes 3 et 6 sont des livrables (`openapi.yaml` et les ADR) sans
document séparé ; les étapes 9 et 10 n'ont pas encore de fichier.

## Livrables

| Étape | Livrable | Contenu |
|---|---|---|
| 0 | [`docs/00-projet.md`](docs/00-projet.md) | But, périmètre, critères, risques |
| 1 | [`docs/01-exigences.md`](docs/01-exigences.md) | Acteurs, exigences fonctionnelles et non fonctionnelles, erreurs |
| 2 | [`docs/02-estimations.md`](docs/02-estimations.md) | Charge, débit, stockage, CPU, connexions, conclusion |
| 3 | [`openapi.yaml`](openapi.yaml) | Contrat OpenAPI 3.1, erreurs RFC 9457, exemples |
| 4 | [`docs/04-modele-donnees.md`](docs/04-modele-donnees.md) + [`migrations/0001-init.sql`](migrations/0001-init.sql) | Entités, ER, contraintes, index, requêtes, migration |
| 5 | [`docs/05-architecture.md`](docs/05-architecture.md) | C4 contexte, conteneurs, composants, trois séquences |
| 6 | [`docs/adr/`](docs/adr/README.md) | Sept décisions structurantes |
| 7 | [`docs/07-realisation.md`](docs/07-realisation.md) + [`api/`](api/README.md) | API NestJS, modules, couches, configuration, Swagger |
| 8 | [`docs/08-tests.md`](docs/08-tests.md) + [`api/test/`](api/test) | Tests unitaires, e2e, contrat OpenAPI, PGlite |

## Démarrage rapide

```bash
cd api
npm ci
npm run build
npm test
```

Les tests ne demandent ni Docker ni PostgreSQL. Pour lancer l'API en production, voir [`api/README.md`](api/README.md).

## Les routes

| Méthode | Route | Rôle | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/liens` | Lister les liens, paginé | `200` | `400`, `503` |
| `POST` | `/liens` | Créer un lien | `201` + `Location` | `400`, `409`, `413`, `503` |
| `GET` | `/liens/{id}` | Lire les statistiques | `200` | `404`, `503` |
| `DELETE` | `/liens/{id}` | Désactiver un lien | `204` | `404`, `503` |
| `GET` | `/{code}` | Rediriger vers l'URL d'origine | `302` + `Location` | `404`, `410`, `503` |

Toutes les erreurs sont en `application/problem+json`. La redirection renvoie `Cache-Control: no-store` pour que chaque clic passe par l'API.

## Chiffres clés

- 5 000 créations et 100 000 redirections par jour.
- Environ **13 req/s au pic**.
- Environ **6 Go par an**, index compris.
- `p95 < 100 ms` pour la redirection, `p95 < 200 ms` pour la création.
- Une API, une base, **aucun cache, aucune file, aucun broker, aucun microservice**.

## Décisions structurantes

| ADR | Décision |
|---|---|
| [0001](docs/adr/0001-monolithe-nestjs-postgresql.md) | Monolithe NestJS et PostgreSQL, pas de brique prématurée |
| [0002](docs/adr/0002-codes-courts-base36.md) | Codes Base36 de 8 caractères, alias de 4 à 12 |
| [0003](docs/adr/0003-redirection-302.md) | `302` et `no-store`, jamais `301` |
| [0004](docs/adr/0004-openapi-3-1-et-rfc-9457.md) | Contrat OpenAPI 3.1 et erreurs RFC 9457 |
| [0005](docs/adr/0005-comptage-clics-best-effort.md) | Comptage en ajout seul, best-effort, sans compteur dénormalisé |
| [0006](docs/adr/0006-pas-authentification-v1.md) | Pas d'authentification ni de quota en v1, API locale uniquement |
| [0007](docs/adr/0007-sql-direct-et-pglite.md) | SQL direct avec `pg`, PGlite pour les tests sans Docker |

## Comment lire ce dossier

1. [`docs/00-projet.md`](docs/00-projet.md) pour le cadre.
2. [`docs/01-exigences.md`](docs/01-exigences.md) puis [`docs/02-estimations.md`](docs/02-estimations.md) pour les cibles.
3. [`openapi.yaml`](openapi.yaml) pour le contrat.
4. [`docs/04-modele-donnees.md`](docs/04-modele-donnees.md) pour la persistance.
5. [`docs/05-architecture.md`](docs/05-architecture.md) pour les flux.
6. [`docs/adr/README.md`](docs/adr/README.md) pour les raisons des choix.

## Validation du contrat

`openapi.yaml` a été validé avec Redocly CLI le 29 novembre 2026. Résultat : **valide**, avec trois avertissements attendus :

- pas de champ `license` dans `info` ;
- serveur `localhost` en développement ;
- route de redirection sans réponse `2XX`, ce qui est normal pour un `302`.

## Ressources vérifiées

Liens ouverts le **29 novembre 2026**. Les numéros renvoient à [`../../programme/SOURCES.md`](../../programme/SOURCES.md).

| N° | Ressource | Vérification |
|---|---|---|
| 1 | [NestJS — First steps](https://docs.nestjs.com/first-steps) | Documentation vivante, consultée le 29/11/2026 |
| 2 | [The NestJS Handbook](https://www.freecodecamp.org/news/the-nestjs-handbook-learn-to-use-nest-with-code-examples/) | 13 juin 2025, German Cocca |
| 3 | [nestjs/nest](https://github.com/nestjs/nest) | 77 170 étoiles, dernier push le 28/11/2026 (API GitHub) |
| 7 | [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) | 379 735 étoiles, dernier push le 15/09/2026 (API GitHub) |
| 10 | [System Design Interview, volume 1](https://books.google.com/books/about/System_Design_Interview.html?id=TZWmzQEACAAJ) | Alex Xu, Byte Code LLC, 2020, 309 pages |
| 30 | [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) | Juillet 2023, Nottingham, Wilde et Dalal |
| 31 | [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) | Document vivant, consulté le 29/11/2026 ; encourage OpenAPI 3.1 |

## Prochaines étapes

1. **Étape 9 — Observabilité** : `request_id`, logs JSON, métriques HTTP et base, traces OpenTelemetry.
2. **Étape 10 — Montée en charge** : mesurer avec k6, puis décider si un index, une agrégation de clics ou un cache est nécessaire.

## Avertissement

Cette v1 n'a ni authentification ni quota. Elle ne doit pas être exposée sur Internet. L'authentification arrive avec B05 et B10 ; la limitation de débit est travaillée dans B05 et l'exercice 02. Voir l'[ADR-0006](docs/adr/0006-pas-authentification-v1.md).
