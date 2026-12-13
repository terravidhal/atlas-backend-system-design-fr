# 06 — La mesure conteneurisée : le trou refermé

> **Complément.** La première publication du niveau 0 ne contenait pas la
> mesure conteneurisée : le build, le déploiement et la mesure dans les limites
> réelles (`cpus: 2`, `mem_limit: 2g`) étaient écrits mais pas encore exécutés.
> Ce chapitre raconte la mesure qui a refermé ce trou, faite ensuite pendant
> l'étape 0 du niveau 1. Les chiffres sont des résumés datés ; les journaux
> bruts ne sont pas publiés.

## 1. Pourquoi cette mesure manquait

Le chapitre 05 montre un genou entre 40 et 80 req/s sur l'hôte, sans limites
cgroup. Pour dire que ce genou est bien celui du conteneur limité, il faut
rejouer la même charge **dans** la pile conteneurisée :

- API et PostgreSQL dans deux conteneurs ;
- `cpus: 2`, `mem_limit: 2g`, `pids_limit: 512` ;
- tout sur `127.0.0.1` ;
- générateur de charge sur l'hôte.

Tant que cette mesure n'était pas faite, la porte du niveau 0 restait prouvée
sur l'hôte mais pas dans les limites annoncées.

## 2. Le protocole

| Élément | Valeur |
|---|---|
| Date | **9 décembre 2026, 09:58 UTC** |
| Machine | 8 processeurs, environ 24 Gio, partagée |
| Node | 24.22.1 |
| Base | PostgreSQL 18.7 en conteneur |
| API | conteneur limité à `cpus: 2`, `mem_limit: 2g`, `pids_limit: 512` |
| Données | 500 tâches |
| Route | `GET /workspaces/:workspaceId/tasks?page=1&limit=20` |
| Charge | 40 / 80 / 160 req/s, 20 s par palier, après chauffe |
| Générateur | `k6` sur l'hôte |

## 3. Résultats dans le conteneur limité

| Palier | Requêtes | p50 | p95 | p99 | CPU API | Connexions max | Actives max |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 40 req/s | 800 | 8,10 ms | 18,98 ms | 36,94 ms | 0,241 cœur | 3 | 1 |
| 80 req/s | 1 601 | 10,65 ms | 96,54 ms | 173,09 ms | 0,439 cœur | 10 | 1 |
| 160 req/s | 3 204 | 11,45 ms | 67,83 ms | 139,77 ms | 0,542 cœur | 10 | 1 |

**Lecture.**

- `200` partout, **0 erreur** : la mesure conteneurisée est réparée et valide.
- Le CPU de l'API monte à **0,542 cœur sur 2**, loin du plafond.
- Le pool ouvre jusqu'à 10 connexions mais n'a qu'**une requête SQL active** à
  la fois.
- Le p95 à 80 req/s (96,5 ms) est plus haut qu'à 160 req/s (67,8 ms) : c'est de
  la variance de machine partagée, pas une courbe monotone.
- L'histogramme serveur ne montre **aucune requête au-delà de 250 ms**.

Cette campagne porte sur **500 tâches**. Elle prouve que la mesure conteneur
fonctionne ; elle ne prouve pas encore le comportement sur un vrai jeu de
données.

## 4. Ce que la suite a confirmé

La même étape 0 du niveau 1 a chargé un vrai jeu de données (100 000 tâches,
10 000 utilisateurs) et a poussé la charge jusqu'à 500 utilisateurs virtuels.
Le pool PostgreSQL devient le premier plafond saturé à 300 VU ; à 500 VU,
passer de 10 à 20 connexions fait tomber le p95 de 291 à 47 ms.

Ces résultats appartiennent au niveau 1 et sont détaillés dans
[`niveau-1/00-etape-0-une-seule-machine.md`](../../niveau-1/00-etape-0-une-seule-machine.md).

## 5. Ce que ce complément change pour le niveau 0

- La porte du niveau 0 est désormais prouvée **dans les limites réelles** :
  build, démarrage, migrations, healthcheck, parcours authentifié, rollback,
  auth et paliers 40/80/160.
- Le goulot du niveau 0 reste celui du chapitre 05 : **le coût d'autorisation
  par appel et le pool de connexions**. La mesure conteneurisée le confirme et
  montre que la taille du pool devient décisive quand la charge monte.
- La suite — instrumentation SQL, réduction du coût d'autorisation, puis load
  balancer — appartient au **niveau 1**, qui est en cours. Rien de tout cela
  n'est présenté ici comme publié.

## 6. Ce que ce complément ne prouve pas

- Le générateur partage la machine : la latence client inclut ses pauses.
- Les percentiles varient d'un run à l'autre ; ce sont les débits et les files
  qui servent de décision.
- Un seul type de route en lecture pendant les paliers de capacité.
- La cause profonde de la file (durée SQL, verrous, I/O, boucle d'événements)
  reste à instrumenter au niveau 1.

## 7. Commandes

Rejouer les paliers dans le conteneur limité, avec un `.env` créé depuis
`.env.example` :

```bash
cd atlas-core
npm run build
sudo sh load/knee-container.sh
```

Le script démarre la pile, attend la santé, sème les données, mesure, puis
supprime conteneurs et volume dans un `trap`.

## 8. Exercices

1. Pourquoi une mesure sur l'hôte sans cgroup ne suffit-elle pas à prouver le
   comportement d'un conteneur limité à 2 cœurs ?
2. À 500 VU, le pool à 10 connexions porte le p95. Pourquoi ne pas simplement
   mettre le pool à 100 ?
3. Deux runs identiques donnent p95 47 et 84 ms. Sur quels indicateurs
   décides-tu, et pourquoi ?
4. Quelle mesure du niveau 1 permettrait de savoir si la file du pool vient de
   la durée SQL, des verrous ou de la boucle d'événements ?

## 9. La suite

Le niveau 0 est terminé. Le niveau 1 reprend la même application et la fait
grandir : instrumentation SQL et pool, réduction du coût d'autorisation, puis
load balancer et service sans état. Chaque étape repart d'une mesure.
