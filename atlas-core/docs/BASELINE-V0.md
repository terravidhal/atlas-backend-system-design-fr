# Baseline v0 — première mesure d'`atlas-core`

> **Pour toi.** Ce document ne dit pas « l'API tient X requêtes ». Il dit :
> *voici ce qu'on a observé, sur cette machine, à cette date, avec cette
> charge, et voici comment refaire exactement la même mesure*. C'est la ligne
> de base à battre. Aucune optimisation ne sera ajoutée avant qu'une **autre**
> mesure ne montre un goulot précis.

- **Date de la mesure** : 8 décembre 2026, 09:30–09:32 UTC.
- **Code mesuré** : branche locale d'`atlas-core`, version `0.1.0`, image
  construite depuis `npm run build` (pas de mode `--watch`).
- **Fiche brute** : `mesures/baseline-v0-2026-12-08T09-32-12.652Z.json`.

---

## 1. Ce qui a été mesuré

| Élément | Valeur |
|---|---|
| Endpoint | `GET /tasks?page=1&limit=20` |
| Données | 500 tâches insérées avant la mesure, table avec la vraie migration |
| Profil de charge | départ 5 req/s, montée à 20 req/s en 20 s, plateau 20 req/s pendant 30 s, descente à 0 en 10 s |
| Durée | 60,0 s |
| Requêtes émises / terminées | 949 / 949 |
| Requêtes en erreur | 0 |
| Requêtes abandonnées par le client | 0 |
| Statuts observés | `200` × 949 |

## 2. Résultats

| Indicateur | Valeur mesurée |
|---|---|
| Débit réel (moyenne sur 60 s) | **15,81 req/s** |
| Latence p50 | **11,70 ms** |
| Latence p95 | **88,52 ms** |
| Latence p99 | **253,38 ms** |
| Latence max | **483,62 ms** |
| Taux d'erreur | **0 %** |
| CPU du processus API | **8,82 s** sur 60 s, soit **14,7 % d'un cœur** |
| Mémoire résidente (RSS) max | **168,0 MiB** |
| Tas Node (heap) max | **63,9 MiB** |

Le débit moyen est cohérent avec le profil : la moyenne des cibles du scénario
est de 15,8 req/s (le plateau à 20 req/s ne dure que 30 s sur 60 s). Le
générateur a donc tenu la consigne, sans requête perdue.

### 2.1 Reproductibilité — deuxième exécution, même jour

La même commande a été relancée le 8 décembre 2026 à 09:43 UTC, sur la même
machine et le même code, pour vérifier que la mesure se répète. Fiche brute :
`mesures/baseline-v0-2026-12-08T09-43-05.687Z.json`.

| Indicateur | 1re exécution (09:32) | 2e exécution (09:43) | Écart |
|---|---:|---:|---:|
| Requêtes terminées | 949 | 949 | 0 |
| Débit moyen | 15,81 req/s | 15,81 req/s | 0 |
| p50 | 11,70 ms | 9,34 ms | −2,36 ms |
| p95 | 88,52 ms | 79,44 ms | −9,08 ms |
| p99 | 253,38 ms | 225,54 ms | −27,84 ms |
| Erreurs | 0 % | 0 % | 0 |
| CPU de l'API | 14,7 % d'un cœur | 12,9 % d'un cœur | −1,8 point |
| RSS max | 168,0 MiB | 168,6 MiB | +0,6 MiB |

Le nombre de requêtes est **identique** parce que le scénario est déterministe
(paliers à 5, 20 puis 0 req/s). Le débit ne bouge pas. Les latences varient de
−1 % à −11 % : c'est la variance normale d'une machine partagée, pas un
changement de comportement. La conclusion ne change pas : à 20 req/s, l'API
n'est pas limitée par le CPU, et la queue p99 reste le premier signal à
expliquer. Une deuxième exécution ne remplace pas une campagne de paliers ; elle
prouve seulement que la ligne de base est **reproductible**.

## 3. Machine et conditions exactes

Ces chiffres ne sont valables que dans ce contexte.

| Élément | Valeur |
|---|---|
| Machine | machine de labo partagée, 8 processeurs, ~24 Gio de RAM, sites de production actifs |
| Système | Linux, Node.js **24.22.1** |
| Base | PostgreSQL **18.7** via `embedded-postgres`, sur `127.0.0.1:55435` |
| API | `node dist/main.js`, sur `127.0.0.1:3921`, `NODE_ENV=production` |
| Générateur | `node load/baseline-runner.mjs`, sur la **même machine** |
| Conteneurs | **aucun** : le démon Docker n'était pas accessible (permission refusée sur `/var/run/docker.sock`) |
| Limites CPU/RAM | **non appliquées** pendant cette mesure (pas de conteneur) |
| Priorité | `nice -n 19`, plafond de temps `timeout 150s` |
| `k6` | **non installé** sur cette machine ; voir § 5 |

Conséquence honnête : le générateur, l'API et PostgreSQL partagent les mêmes
8 cœurs. Le CPU de l'API est donc mesuré proprement, mais le générateur
consomme aussi du CPU et peut ajouter de la variance, surtout dans la queue de
latence.

## 4. Commande exacte pour refaire la mesure

La commande ci-dessous est **celle qui a produit les chiffres ci-dessus**. Elle
ne suppose ni Docker ni `k6` : le lanceur démarre lui-même une base
PostgreSQL jetable, applique les migrations, insère 500 tâches, démarre l'API
compilée, conduit la charge, lit `/metrics`, écrit un fichier JSON dans
`mesures/`, puis arrête et supprime tout.

```bash
cd atlas/atlas-core
npm ci
npm run build
timeout --signal=INT --kill-after=30s 150s \
  nice -n 19 node load/baseline-runner.mjs
```

Le lanceur n'écoute que sur `127.0.0.1` (ports 55435 pour PostgreSQL, 3921 pour
l'API) et nettoie sa base temporaire dans `finally`, même en cas d'erreur. Pour
mesurer une instance déjà lancée, sans démarrer de base :

```bash
timeout --signal=INT --kill-after=30s 150s \
  nice -n 19 node load/baseline-runner.mjs --base-url=http://127.0.0.1:3000
```

## 5. Refonte avec `k6` (référence du programme)

Le script `load/baseline.js` décrit **le même scénario** et reste la référence
quand `k6` est disponible. Il refuse par défaut tout hôte autre que
`127.0.0.1` ou `localhost`.

```bash
# k6 installé sur la machine, API déjà lancée sur 127.0.0.1:3000
timeout --signal=INT --kill-after=30s 120s \
  nice -n 19 k6 run load/baseline.js
```

Pour viser une autre URL locale autorisée :

```bash
BASELINE_BASE_URL=http://127.0.0.1:3000 \
LABO_ALLOWED_HOSTS=127.0.0.1,localhost \
  timeout --signal=INT --kill-after=30s 120s \
  nice -n 19 k6 run load/baseline.js
```

Le chemin conteneurisé (à réserver à une machine où Docker est autorisé) :

```bash
docker compose -p atlas-core up -d --build
# attendre que /health/ready réponde 200
timeout --signal=INT --kill-after=30s 120s \
  nice -n 19 k6 run load/baseline.js
docker compose -p atlas-core down -v
```

Comparer les deux outils est utile : `k6` mesure côté client avec ses propres
percentiles, le lanceur Node mesure en plus le CPU et la mémoire du processus
via `/metrics`. Les deux doivent raconter la même histoire à ±10 % près.

## 6. Lecture des chiffres

### Ce qui est solide

- **Aucune erreur** à 20 req/s de pointe : la chaîne HTTP → domaine → SQL →
  HTTP est correcte sous cette charge.
- **p50 à 11,7 ms** : la requête médiane est rapide ; le chemin nominal n'a pas
  de problème visible.
- **CPU à 14,7 % d'un cœur** : à ce niveau de charge, l'application n'est
  **pas** limitée par le CPU.
- **Mémoire stable** : RSS 168 MiB et heap 64 MiB après 60 s. Une seule mesure
  ne prouve pas l'absence de fuite, mais rien ne saute aux yeux.

### Ce qui pose question (hypothèses, pas conclusions)

Le p99 (253 ms) vaut environ **21 fois** le p50 (11,7 ms). Cette queue est le
premier vrai signal. Hypothèses à vérifier par la mesure, dans cet ordre :

1. **Deux requêtes SQL par liste.** `findAndCount` exécute un `COUNT(*)` puis
   un `SELECT` : deux allers-retours vers PostgreSQL par requête. Un compteur
   séparé ou une estimation pourrait réduire la queue, mais seulement si la
   mesure montre que le SQL domine.
2. **Pool de connexions.** TypeORM/`pg` a une taille de pool par défaut. Sous
   rafale, une requête peut attendre une connexion libre. Il faut mesurer
   l'attente et le nombre de connexions, pas changer la taille au hasard.
3. **Bruit de la machine partagée et du générateur.** Le client tourne sur le
   même machine de labo ; un pic du générateur ou d'un site de production peut créer une
   latence que l'API n'a pas causée.
4. **GC et boucle d'événements.** Un `p99` élevé avec un CPU faible peut venir
   d'une pause ou d'un blocage court ; il faut des métriques de boucle
   d'événements pour trancher.

### Ce que cette baseline ne prouve pas

- ce n'est **pas** la capacité maximale de l'API : on n'a testé qu'un plateau à
  20 req/s ;
- les limites `--cpus 2 --memory 2g` n'étaient **pas** appliquées (pas de
  Docker) ;
- un seul endpoint, en lecture seule, sur 500 lignes ;
- pas de TLS, pas de latence réseau réelle, pas d'écritures concurrentes ;
- une seule exécution : la variance entre deux runs n'est pas encore connue.

## 7. Prochaine étape, dictée par la mesure

On **n'ajoute pas** de cache, de réplica ni de file de messages. La mesure dit
que le CPU est loin d'être le goulot et que la question est la **queue de
latence** et le **chemin SQL**.

Le plus petit travail suivant est encore de la mesure :

1. refaire la baseline **dans un conteneur** avec `--cpus 2 --memory 2g` pour
   voir l'effet des limites réelles de la machine de labo ;
2. monter par paliers (40, 80, 160 req/s) jusqu'à ce que le p95 casse, et noter
   le débit du genou ;
3. instrumenter le **pool** et la **durée de la requête SQL** (pas encore
   exposées) pour savoir si la queue vient de la base ou de Node.

La première brique d'optimisation ne sera écrite qu'après ces trois mesures.
C'est la règle du programme : **mesurer, nommer le goulot, plus petite brique,
re-mesurer**.
