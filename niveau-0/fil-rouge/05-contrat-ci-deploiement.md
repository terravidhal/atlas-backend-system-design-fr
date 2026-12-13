# 05 — Contrat, CI et déploiement vérifié

<!-- parcours-nav:start -->
> **Tu es ici : étape 45 sur 47 du parcours.** Bloc : Fil rouge, chapitre 05.
> **Difficulté : lourde** — machine puissante ou mesures de charge.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie lourde.** Ce chapitre lance des mesures de charge. Il demande Node 24.22.1, PostgreSQL 18, et de la marge : 4 cœurs et 8 Go de mémoire sont conseillés. La machine gratuite de GitHub Codespaces (2 cœurs, 8 Go) suffit pour lire et coder, pas pour des mesures fiables. Détails : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Chapitre 05.** Les chapitres précédents ont construit une API qui fonctionne,
> se teste et se mesure. Il manquait trois choses pour franchir la porte du
> niveau 0 : un **contrat explicite** pour les clients, une **chaîne
> d'intégration** qui vérifie tout automatiquement, et un **déploiement rejoué
> de bout en bout** (migration, healthcheck, retour arrière).

## 1. Ce que ce chapitre devait répondre

| Question | Réponse |
|---|---|
| Où est le contrat que lit un client ? | `openapi.yaml`, OpenAPI **3.1.0**, 13 chemins, versionné. |
| Comment savoir que le contrat ne ment pas ? | Des **tests de contrat** appellent les vraies routes et valident chaque réponse contre le document. |
| Une modification casse-t-elle quelque chose avant la production ? | Une **CI** en trois tâches : vérification, image scannée, compose déployé avec rollback. |
| Le déploiement a-t-il vraiment été rejoué ? | Le compose est écrit et scripté ; la commande exacte est fournie pour que tu la lances toi-même. |
| La baseline du chapitre 03 tient-elle sur l'état final ? | **Non, pas telle quelle.** À 160 req/s, le p50 passe de ~20 ms à 39–84 ms et le serveur voit 10–11 % de requêtes au-delà de 500 ms. |
| La porte du niveau 0 est-elle franchie ? | Oui sur le plan technique : construit, testé, contracté, conteneurisé, déployable, mesuré, goulot nommé. |

## 2. Les briques, une par une

| Brique | Problème qui la force | Plus petite solution |
|---|---|---|
| `openapi.yaml` 3.1 | sans contrat, chaque client devine les formes et casse à la première évolution | un document versionné, généré depuis `contract/openapi-document.ts` |
| Tests de contrat | un document peut mentir ou vieillir | les vraies réponses HTTP sont validées contre les schémas du document |
| `npm run openapi:check` | un YAML généré peut être oublié après une modification | la CI compare le fichier commité à la source et échoue s'il a dérivé |
| CI « verify » | une régression doit être vue avant la revue | lint, typecheck, tests unitaires/intégration/bout en bout/contrat, build |
| CI « image » | une image peut embarquer une bibliothèque vulnérable | build de l'image `production`, scan Trivy `HIGH,CRITICAL` |
| CI « compose » | un compose qui « a l'air bon » n'est pas un compose vérifié | démarrage, migration au boot, healthcheck, parcours authentifié, rollback |
| `scripts/compose-smoke.sh` | rejouer le déploiement à la main est fragile | un seul script, ports dédiés, nettoyage garanti dans un `trap` |
| `load/knee-final-runner.mjs` | les scripts du chapitre 03 ciblent l'ancienne route publique | le même scénario 40/80/160 req/s, avec authentification et workspace |

Ce qui **n'est pas** ajouté, volontairement : cache de permissions, limitation
de débit, pool plus grand, TLS applicatif. Chacun demande sa propre mesure ; le
goulot est nommé pour la suite, il n'est pas corrigé à l'aveugle.

## 3. Le contrat OpenAPI

### 3.1 Où il vit

- **Source de vérité** : `contract/openapi-document.ts`.
- **Fichier versionné** : `openapi.yaml` (OpenAPI **3.1.0**).
- **Génération** : `npm run openapi:render` (script `scripts/render-openapi.ts`).
- **Contrôle de fraîcheur** : `npm run openapi:check`.

Écrire le contrat une seule fois en TypeScript évite d'ajouter un analyseur
YAML au projet. Le même objet sert à générer le fichier et à valider les
réponses.

### 3.2 Ce qu'il décrit

13 chemins, tous les schémas de requête et de réponse, les codes d'erreur et le
schéma de sécurité :

| Groupe | Chemins |
|---|---|
| Santé | `GET /health`, `GET /health/ready` |
| Observabilité | `GET /metrics` (texte Prometheus) |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| Workspaces | `POST/GET /workspaces`, `GET/PATCH/DELETE /workspaces/{workspaceId}`, `GET/POST /workspaces/{workspaceId}/members` |
| Tâches | `POST/GET /workspaces/{workspaceId}/tasks`, `GET/PATCH/DELETE /workspaces/{workspaceId}/tasks/{id}` |

Le schéma de sécurité est `bearerAuth` (JWT HS256 court). Les erreurs utilisent
`application/problem+json` (RFC 9457), comme depuis le chapitre 01.

### 3.3 Les tests de contrat

`test/contract/openapi.contract-spec.ts` démarre la vraie application sur une
vraie base PostgreSQL, puis :

1. vérifie la structure du document (version 3.1.0, 13 chemins, `operationId`,
   réponses déclarées, le YAML commence par `openapi: 3.1.0`) ;
2. appelle les vraies routes (inscription, login, `/auth/me`, refresh, logout,
   workspaces, membres, tâches, erreurs `401` / `404` / `400`) ;
3. valide **chaque corps de réponse** contre le schéma lu dans le document.

Résultat réel : **5 tests de contrat verts**, sans ajouter de dépendance.

```bash
npm run openapi:check
npm run test:contract
```

## 4. La CI

`.github/workflows/ci.yml` contient trois tâches de vérification et une tâche
de liens.

### 4.1 `verify` (matrice Node 24 et 26)

1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run openapi:check`
5. `npm run test:unit`
6. `npm run test:integration` (service PostgreSQL réel)
7. `npm run test:e2e`
8. `npm run test:contract`
9. `npm run build`

### 4.2 `image`

1. `docker build --target production -t atlas-core:ci .`
2. scan Trivy de l'image, sévérités `HIGH,CRITICAL`, `ignore-unfixed`, échec si
   une vulnérabilité corrigeable est trouvée.

### 4.3 `compose`

`sh scripts/compose-smoke.sh` : construit l'image, démarre PostgreSQL et l'API,
attend le healthcheck, vérifie que **deux migrations** ont été appliquées au
démarrage, exécute le parcours HTTP authentifié, **revert** la dernière
migration, vérifie que la table `users` a disparu, puis **ré-applique** les
migrations et revérifie la santé.

### 4.4 `docs`

`node scripts/check-links.mjs` vérifie que tous les liens relatifs des fichiers
Markdown résolvent, et qu'aucun lien n'est une ancre pure.

Aucun secret réel n'est dans le workflow : les valeurs PostgreSQL sont des
valeurs de test, et `JWT_SECRET` garde une valeur de développement.

## 5. Le déploiement compose, de bout en bout

### 5.1 Ce qui est en place

- le compose démarre PostgreSQL puis l'API (`depends_on: service_healthy`) ;
- `docker/entrypoint.sh` applique les migrations compilées quand
  `MIGRATIONS_ON_START=true`, puis `exec node dist/main.js` ;
- le conteneur API est en lecture seule, avec un utilisateur non privilégié,
  sans privilèges (`cap_drop: ALL`, `no-new-privileges`) ;
- le healthcheck appelle `/health/ready`, qui exécute un vrai `SELECT 1` ;
- les ports sont liés à `127.0.0.1`, avec `cpus: 2`, `mem_limit: 2g`,
  `restart: "no"` ;
- `POSTGRES_PORT_LOCAL` évite le port de développement sur une machine
  partagée.

### 5.2 Rejouer le déploiement

Depuis `atlas-core`, avec un `.env` créé à partir de `.env.example` :

```bash
POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 \
  sudo sh scripts/compose-smoke.sh
```

Le script :

- utilise le projet Compose `atlas-core-smoke` et des ports dédiés
  (`127.0.0.1:3100` et `127.0.0.1:55445`) ;
- attend la santé, vérifie les migrations, le parcours authentifié et le
  rollback ;
- supprime conteneurs et volume dans un `trap`, même en cas d'échec.

Pour un simple démarrage de démonstration :

```bash
docker compose -p atlas-core up -d --build --wait
curl -s http://127.0.0.1:3000/health/ready
docker compose -p atlas-core down -v
```

### 5.3 Retour arrière manuel

```bash
# Une migration à la fois, avec la même image et la même configuration :
docker compose -p atlas-core run --rm --no-deps --entrypoint node api \
  ./node_modules/typeorm/cli.js migration:revert -d dist/config/data-source.js

# Puis redémarrer l'API et vérifier la santé :
docker compose -p atlas-core restart api
docker compose -p atlas-core exec api node docker/healthcheck.mjs
```

Une migration se revert une par une ; une image se remplace par le tag
précédent, puis on vérifie `/health/ready`.

## 6. La baseline du chapitre 03, rejouée sur l'état final

### 6.1 Pourquoi un nouveau lanceur

Le chapitre 03 mesurait `GET /tasks` **sans authentification**. Depuis le
chapitre 04, cette route n'existe plus : les tâches vivent sous
`/workspaces/:workspaceId/tasks` et chaque appel porte un jeton.
`load/knee-final-runner.mjs` fait la même chose, avec la porte
d'authentification en plus :

- démarre une base jetable, applique les **deux** migrations ;
- démarre l'API compilée, inscrit un compte, se connecte, crée un workspace ;
- insère **500 tâches** dans ce workspace, puis `ANALYZE tasks` ;
- tient **40 / 80 / 160 req/s pendant 20 s** chacun, après 8 s de chauffe ;
- mesure le client, le CPU API, le CPU PostgreSQL, les connexions et
  l'histogramme **serveur**.

### 6.2 Conditions exactes

| Élément | Valeur |
|---|---|
| Machine | 8 processeurs, environ 24 Gio, partagée |
| Node | **24.22.1** |
| Base | PostgreSQL **18.7** via `embedded-postgres` |
| API | `node dist/main.js`, `NODE_ENV=production` |
| Données | 500 tâches, un utilisateur, un workspace |
| Route | `GET /workspaces/:workspaceId/tasks?page=1&limit=20` |
| Authentification | jeton d'accès Bearer sur chaque requête |
| Priorité / plafond | `nice 19`, `timeout 150 s` |
| Limites cgroup | **non appliquées** pendant cette campagne ; le chapitre 06 rejoue la mesure dans le conteneur |
| Générateur | sur la même machine |

### 6.3 Résultats

`api`, `pg` et `gen` sont des fractions d'un cœur.

| Campagne | Palier | p50 client | p95 client | p99 client | Erreurs | CPU API | CPU PG |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 40 | 12,6 ms | 186,4 ms | 488,4 ms | 2 (réseau) | 0,47 | 0,19 |
| A | 80 | 55,0 ms | 889,4 ms | 1 251,7 ms | 19 (réseau) | 0,71 | 0,47 |
| A | 160 | 84,2 ms | 1 458,5 ms | 1 859,9 ms | 10 (réseau) | 0,79 | 0,65 |
| B | 40 | 13,1 ms | 210,9 ms | 357,7 ms | 0 | 0,47 | 0,26 |
| B | 80 | 21,7 ms | 1 171,9 ms | 1 756,9 ms | 0 | 0,66 | 0,33 |
| B | 160 | 39,3 ms | 1 660,5 ms | 2 099,0 ms | 0 | 0,80 | 0,60 |

Les « erreurs » sont des `ECONNRESET` côté client, **jamais des `5xx`**.

### 6.4 Latence côté serveur

C'est le chiffre qui compte : il exclut l'attente dans le générateur.

| Campagne | Palier | Requêtes | > 250 ms | > 500 ms |
|---|---:|---:|---:|---:|
| A | 40 | 798 | 1,8 % | 0,5 % |
| A | 80 | 1 582 | 14,9 % | 4,9 % |
| A | 160 | 3 302 | 23,8 % | 11,1 % |
| B | 40 | 800 | 1,4 % | 0 % |
| B | 80 | 1 600 | 5,7 % | 1,5 % |
| B | 160 | 3 204 | 15,9 % | 10,4 % |

### 6.5 Comparaison avec le chapitre 03

| Indicateur à 160 req/s | Chapitre 03 | Campagne A | Campagne B |
|---|---:|---:|---:|
| p50 client | 19,9 ms | 84,2 ms | 39,3 ms |
| p95 client | 353,5 ms | 1 458,5 ms | 1 660,5 ms |
| CPU API | 0,51 cœur | 0,79 | 0,80 |
| CPU PostgreSQL | 0,24 cœur | 0,65 | 0,60 |
| Serveur > 250 ms | 0,47 % | 23,8 % | 15,9 % |
| Serveur > 500 ms | **0 %** | **11,1 %** | **10,4 %** |
| Connexions API (max) | 10 | 10 | 10 |

À 40 req/s, l'API reste rapide (p50 ≈ 13 ms) et la queue serveur reste faible.
Entre 40 et 80 req/s, le genou apparaît : à 80 req/s, 1,5–4,9 % des requêtes
passent plus de 500 ms **côté serveur**, et à 160 req/s ce sont 10–11 %. Ce
n'est plus un artefact du générateur : le serveur lui-même ralentit, et le CPU
de l'API monte à **0,8 cœur** tandis que PostgreSQL monte à **0,6 cœur**.

## 7. Le goulot, nommé

Le chemin d'une requête authentifiée exécute **quatre requêtes SQL** :

1. `JwtAuthGuard` recharge l'utilisateur par son `id` (pour refuser un compte
   supprimé même avec un jeton valide) ;
2. `WorkspaceAccessGuard` vérifie l'adhésion (`workspace_members`) ;
3. `findAndCount` exécute le `COUNT(*)` de la liste ;
4. puis le `SELECT` paginé de la liste.

À 160 req/s, cela fait environ **640 requêtes SQL par seconde** pour une seule
route de lecture. Le pool PostgreSQL reste à **10 connexions** (sa taille par
défaut) et **atteint ce maximum** à chaque palier mesuré. Deux causes se
cumulent :

- **les deux requêtes d'autorisation par appel**, qui n'existaient pas dans la
  baseline du chapitre 03 ;
- **le pool à 10 connexions**, qui met en file d'attente les quatre requêtes
  dès que la concurrence monte.

> Sur l'état final, le genou est **entre 40 et 80 req/s**. À 160 req/s, l'API
> tient le débit sans `5xx`, mais la queue serveur atteint 10–11 % de requêtes
> au-delà de 500 ms ; le premier goulot nommé est le **coût d'autorisation par
> appel** amplifié par le **pool à 10 connexions**.

### 7.1 Ce que cette mesure ne prouve pas

- elle n'a **pas** été faite dans le conteneur limité : les limites cgroup
  restent à prouver (le chapitre 06 les rejoue) ;
- le générateur partage la machine : la latence client inclut ses pauses ;
- un seul endpoint, en lecture seule, sans écriture concurrente ;
- deux campagnes seulement : la variance est visible, pas une distribution.

### 7.2 Plus petite brique suivante

Aucune optimisation n'est ajoutée dans ce chapitre. La prochaine brique est
encore de la **mesure** : instrumenter la durée SQL et l'attente de connexion
dans le pool. Ensuite seulement, les candidats sont, dans l'ordre :

1. supprimer le rechargement utilisateur par requête quand le jeton suffit
   (avec une mesure du risque de révocation) ;
2. charger l'adhésion et la liste dans **une** requête, ou mettre l'adhésion en
   cache avec une durée courte et une invalidation explicite ;
3. dimensionner le pool **après** avoir mesuré l'attente, pas avant.

## 8. Commandes

```bash
cd atlas-core

# Vérifications
npm run lint
npm run typecheck
npm run build
npm run openapi:check
npm run test:contract

# Baseline finale authentifiée
timeout --signal=INT --kill-after=30s 170s \
  node load/knee-final-runner.mjs

# Déploiement conteneurisé vérifié
POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 \
  sudo sh scripts/compose-smoke.sh
```

## 9. Exercices

1. Pourquoi un contrat OpenAPI sans test de contrat peut-il mentir ?
2. Nomme les quatre requêtes SQL d'une lecture authentifiée. Pourquoi le genou
   apparaît-il entre 40 et 80 req/s alors que le CPU de l'API n'est qu'à
   0,8 cœur sur 8 ?
3. Le pool est à 10 connexions et atteint son maximum. Avant de l'augmenter,
   quelle mesure dois-tu ajouter ?
4. Quelles affirmations du niveau 0 ne sont pas prouvées sans une mesure
   conteneurisée ?
5. Pourquoi le rollback d'une migration est-il testé, et pas seulement la
   migration elle-même ?

## 10. La suite

La porte du niveau 0 est franchie sur le code, les tests, le contrat, le
déploiement et la mesure sur l'hôte. Il reste la mesure dans les limites réelles
du conteneur. Le chapitre 06 raconte comment ce trou a été fermé.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [04 — Authentification, sessions et isolation multi-tenant](04-auth-et-isolation.md) · **Étape suivante :** [06 — La mesure conteneurisée : le trou refermé](06-mesure-conteneurisee.md)
<!-- parcours-nav-footer:end -->
