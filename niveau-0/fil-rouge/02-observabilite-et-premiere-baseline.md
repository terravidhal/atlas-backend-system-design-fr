# 02 — Observabilité et première baseline

<!-- parcours-nav:start -->
> **Tu es ici : étape 42 sur 47 du parcours.** Bloc : Fil rouge, chapitre 02.
> **Difficulté : lourde** — machine puissante ou mesures de charge.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie lourde.** Ce chapitre lance des mesures de charge. Il demande Node 24.22.1, PostgreSQL 18, et de la marge : 4 cœurs et 8 Go de mémoire sont conseillés. La machine gratuite de GitHub Codespaces (2 cœurs, 8 Go) suffit pour lire et coder, pas pour des mesures fiables. Détails : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Chapitre 02.** Ce chapitre n'ajoute aucune règle métier. Il répond à une
> seule question : *que vaut l'API, et comment le prouver sans deviner ?* On
> conteneurise, on expose des métriques et des traces, on écrit un scénario de
> charge reproductible, puis on mesure une première fois.

## 1. Les briques du chapitre

| Brique | Problème qui la force | Plus petite solution |
|---|---|---|
| `Dockerfile` multi-étapes | un déploiement doit être reproductible et ne pas embarquer TypeScript, le CLI Nest ni les dépendances de test | une étape `build` qui compile, une étape `production` qui ne contient que Node et les dépendances de production, avec un utilisateur non privilégié |
| `compose.yaml` local | lancer l'API et PostgreSQL à la main est source d'erreurs | un compose `api + postgres`, ports sur `127.0.0.1`, `cpus: 2`, `mem_limit: 2g`, `restart: "no"`, conteneur API en lecture seule |
| Métriques `/metrics` | on ne peut pas nommer un goulot sans débit, latence, erreurs, CPU et mémoire | registre en mémoire au format texte Prometheus, sans collecteur ni dépendance cliente |
| Traces `traceparent` | une ligne de log seule ne relie pas une requête à son span ni à un appelant | middleware W3C : joindre ou créer une trace, écrire un span JSON, renvoyer `traceparent` |
| `load/baseline.js` | sans scénario fixe, deux mesures ne sont pas comparables | scénario `k6` court (moins de 2 min), liste blanche d'hôtes, mêmes paliers à chaque fois |
| `load/baseline-runner.mjs` | `k6` n'est pas toujours installé | le même scénario en Node, qui lit en plus le CPU et la mémoire via `/metrics` |
| Fiche de baseline | une architecture sans chiffre de départ ne peut pas prouver qu'elle s'améliore | une fiche datée : p50/p95/p99, débit, erreurs, CPU, mémoire, machine, commande exacte |

Ce qui **n'est pas** ajouté, volontairement : cache, réplicas, file de messages,
export OpenTelemetry complet, tableaux de bord. La baseline ne montre pas encore
de goulot qui les justifierait.

## 2. Les commandes

Construire l'image et lancer la démo locale (machine où Docker est autorisé) :

```bash
cd atlas-core
cp .env.example .env
docker compose -p atlas-core up -d --build
curl -s http://127.0.0.1:3000/health/ready
curl -s http://127.0.0.1:3000/metrics
docker compose -p atlas-core down -v
```

Mesurer la baseline sans Docker ni `k6` :

```bash
npm run build
timeout --signal=INT --kill-after=30s 150s \
  nice -n 19 node load/baseline-runner.mjs
```

Avec `k6`, même scénario :

```bash
timeout --signal=INT --kill-after=30s 120s \
  nice -n 19 k6 run load/baseline.js
```

## 3. Ce qui a été exécuté

| Vérification | Résultat |
|---|---|
| `npm run lint` | OK |
| `npm run typecheck` | OK |
| `npm run test:unit` | 9 fichiers / 54 tests |
| `npm run test:integration` | 1 fichier / 7 tests, vraie base PostgreSQL |
| `npm run test:e2e` | 3 fichiers / 16 tests, vraie base PostgreSQL |
| `npm run build` | OK |
| `node load/baseline-runner.mjs` | 949 requêtes, 0 erreur, 60 s |

Non exécuté à ce moment, et signalé comme tel :

- `docker build` / `docker compose up` : le `Dockerfile` et le compose sont
  fournis, mais leur exécution reste à prouver sur une machine où Docker est
  autorisé. Le chapitre 06 rejoue cette mesure ;
- `k6` : binaire absent. La baseline a été mesurée avec le lanceur Node, qui
  suit le même scénario et lit `/metrics`.

## 4. La baseline v0

Scénario : `GET /tasks?page=1&limit=20`, 500 tâches, montée de 5 à 20 req/s en
20 s, plateau à 20 req/s pendant 30 s, descente en 10 s, soit 60 s au total.
Machine : 8 processeurs, environ 24 Gio, Node.js 24.22.1, PostgreSQL 18.7 via
`embedded-postgres`, générateur sur la même machine, `nice 19`.

| Indicateur | 1re exécution | 2e exécution |
|---|---:|---:|
| Requêtes terminées | 949 | 949 |
| Débit moyen | 15,81 req/s | 15,81 req/s |
| p50 | 11,70 ms | 9,34 ms |
| p95 | 88,52 ms | 79,44 ms |
| p99 | 253,38 ms | 225,54 ms |
| Max | 483,62 ms | 337,38 ms |
| Taux d'erreur | 0 % | 0 % |
| CPU de l'API | 14,7 % d'un cœur | 12,9 % d'un cœur |
| RSS max | 168,0 MiB | 168,6 MiB |
| Tas Node max | 63,9 MiB | 62,7 MiB |

**Reproductibilité.** Le nombre de requêtes est identique parce que le scénario
est déterministe. Le débit ne bouge pas. Les latences varient de −1 % à −11 % :
c'est la variance normale d'une machine partagée, pas un changement de
comportement. La ligne de base est donc reproductible.

## 5. Lecture des chiffres

### Ce qui est solide

- **Aucune erreur** à 20 req/s de pointe : la chaîne HTTP → domaine → SQL →
  HTTP est correcte sous cette charge.
- **p50 à 11,7 ms** : la requête médiane est rapide.
- **CPU à 14,7 % d'un cœur** : à ce niveau de charge, l'application n'est
  **pas** limitée par le CPU.
- **Mémoire stable** : RSS 168 MiB et tas 64 MiB après 60 s.

### Ce qui pose question

Le p99 (253 ms) vaut environ **21 fois** le p50 (11,7 ms). Cette queue est le
premier vrai signal. Hypothèses à vérifier par la mesure, dans cet ordre :

1. **Deux requêtes SQL par liste.** `findAndCount` exécute un `COUNT(*)` puis
   un `SELECT` : deux allers-retours vers PostgreSQL par requête.
2. **Pool de connexions.** Sous rafale, une requête peut attendre une connexion
   libre. Il faut mesurer l'attente et le nombre de connexions, pas changer la
   taille au hasard.
3. **Bruit de la machine partagée et du générateur.** Le client tourne sur la
   même machine ; un pic du générateur peut créer une latence que l'API n'a pas
   causée.
4. **GC et boucle d'événements.** Un p99 élevé avec un CPU faible peut venir
   d'une pause ou d'un blocage court.

### Ce que cette baseline ne prouve pas

- ce n'est **pas** la capacité maximale de l'API : un seul plateau à 20 req/s ;
- les limites `cpus: 2` / `mem_limit: 2g` n'étaient **pas** appliquées ;
- un seul endpoint, en lecture seule, sur 500 lignes ;
- pas de TLS, pas de latence réseau réelle, pas d'écritures concurrentes ;
- une seule exécution ne donne pas la variance : c'est pourquoi elle a été
  rejouée.

## 6. Sécurité sur une machine de labo partagée

- ports sur `127.0.0.1` uniquement ;
- `cpus: 2`, `mem_limit: 2g`, `memswap_limit: 2g`, `pids_limit` sur chaque
  service, `restart: "no"` ;
- charge courte (moins de 2 min), sous `nice`, avec `timeout` ;
- base de test en `tmpfs`, supprimée avec le conteneur ;
- aucun secret dans le dépôt : seul `.env.example` est versionné.

## 7. Exercices

1. Pourquoi obtient-on 949 requêtes dans les deux exécutions alors que les
   latences changent ?
2. p50 ≈ 9 ms mais p99 ≈ 226 ms. Cite deux causes possibles et, pour chacune,
   la mesure qui permettrait de la confirmer ou de l'écarter.
3. Pourquoi ne pas ajouter Redis maintenant ? Quelle mesure manque avant de
   décider ?
4. Le CPU de l'API est à environ 13 % d'un cœur. Qu'est-ce que ce chiffre
   exclut, et qu'est-ce qu'il ne prouve pas ?

## 8. La suite

Un seul plateau à 20 req/s ne montre pas où le p95 casse. Le chapitre 03 monte
par paliers 40 / 80 / 160 req/s et sépare la latence vue par le client de la
latence vue par le serveur.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [01 — Fondations : le squelette d'`atlas-core`](01-fondations-nestjs.md) · **Étape suivante :** [03 — Mesurer par paliers et chercher le genou](03-mesurer-par-paliers.md)
<!-- parcours-nav-footer:end -->
