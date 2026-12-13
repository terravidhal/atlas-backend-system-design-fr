# 03 — Mesurer par paliers et chercher le genou

<!-- parcours-nav:start -->
> **Tu es ici : étape 43 sur 47 du parcours.** Bloc : Fil rouge, chapitre 03.
> **Difficulté : lourde** — machine puissante ou mesures de charge.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie lourde.** Ce chapitre lance des mesures de charge. Il demande Node 24.22.1, PostgreSQL 18, et de la marge : 4 cœurs et 8 Go de mémoire sont conseillés. La machine gratuite de GitHub Codespaces (2 cœurs, 8 Go) suffit pour lire et coder, pas pour des mesures fiables. Détails : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Chapitre 03.** La baseline donnait un chiffre de départ honnête à 20 req/s.
> Trois questions restaient ouvertes : *à quel débit le p95 casse-t-il ?*, *quel
> est le goulot ?* et *pourquoi un p99 vingt fois plus grand que le p50 ?* Ce
> chapitre rejoue la même lecture sous trois paliers et répond avec des
> mesures. Aucune optimisation n'est ajoutée ici.

## 1. Ce que ce chapitre devait répondre

| Question | Réponse |
|---|---|
| À quel débit le p95 décolle-t-il (le « genou ») ? | **Pas de genou entre 40 et 160 req/s.** La fraction de requêtes lentes ne grandit pas avec le débit. |
| Le goulot est-il le CPU de l'API, celui de PostgreSQL, ou le pool ? | À 160 req/s, l'API utilise **0,51 cœur**, PostgreSQL **0,24 cœur**, et le pool reste peu occupé. Le premier limitant mesuré est le **générateur de charge** sur la même machine. |
| D'où vient la queue p99 ≈ 24 × p50 ? | C'est **surtout un artefact de mesure** : le client et l'API partagent la machine ; la latence vue par le client inclut les pauses du générateur. La queue réelle côté serveur existe mais reste faible et ne grossit pas avec la charge. |

## 2. La plus petite brique : un lanceur à paliers

`load/baseline-runner.mjs` ne tient qu'un plateau à 20 req/s. La plus petite
brique est un **second lanceur**, qui fait une seule chose de plus : plusieurs
paliers fixes, chacun mesuré séparément.

| Fichier | Problème qui le force | Ce qu'il ajoute |
|---|---|---|
| `load/knee-runner.mjs` | un seul plateau ne montre pas où le p95 casse | paliers `--rates=40,80,160`, chauffe, et un JSON par palier |
| `load/knee.js` | la référence du programme est `k6` | le même scénario en `k6` (trois `constant-arrival-rate`) |
| `compose.knee.yaml` | les limites réelles ne sont pas dans la baseline v0 | une pile isolée, ports `127.0.0.1:3001` et `55440`, mêmes limites |
| `load/knee-container.sh` | rejouer les paliers dans le conteneur demande plusieurs commandes fragiles | un seul script : démarrer, semer, mesurer, nettoyer dans un `trap` |

Le lanceur Node mesure, pour chaque palier :

- la latence **côté client** (p50 / p95 / p99 / max) et le taux d'erreur ;
- le **CPU de l'API** et sa mémoire, lus dans `/metrics` ;
- le **CPU de PostgreSQL**, obtenu en sommant les processus du cluster ;
- les **connexions PostgreSQL**, groupées par `application_name` ;
- le **même histogramme de latence que l'API**, comparé avant/après chaque
  palier. C'est ce qui permet de séparer « l'API a été lente » de « le client a
  attendu ».

## 3. Conditions exactes

| Élément | Valeur |
|---|---|
| Machine | 8 processeurs, environ 24 Gio, partagée avec d'autres services |
| Système / Node | Linux, Node.js **24.22.1** |
| Base | PostgreSQL **18.7** via `embedded-postgres` |
| API | `node dist/main.js`, `NODE_ENV=production`, `127.0.0.1:3922` |
| Données | **500 tâches**, puis `ANALYZE tasks` |
| Endpoint | `GET /tasks?page=1&limit=20` |
| Profil | chauffe 8 s à 40 req/s, puis **40 / 80 / 160 req/s**, 20 s par palier |
| Priorité / plafond | `nice 19`, `timeout 150 s` |
| Limites cgroup | **non appliquées** pendant cette campagne ; le chapitre 06 rejoue la mesure dans le conteneur |
| `k6` | **non installé** : les chiffres viennent du lanceur Node |
| Générateur | sur la même machine que l'API et la base |

Trois campagnes complètes ont été lancées le même jour pour voir la variance.
Les chiffres de référence ci-dessous sont ceux de la troisième campagne.

## 4. Résultats de la campagne de référence

| Indicateur | 40 req/s | 80 req/s | 160 req/s |
|---|---:|---:|---:|
| Requêtes émises / terminées | 800 / 800 | 1 601 / 1 601 | 3 202 / 3 202 |
| Débit réalisé | 39,3 req/s | 79,7 req/s | 159,6 req/s |
| Erreurs | 0 | 1 (réseau) | 0 |
| p50 client | 14,8 ms | 14,6 ms | 19,9 ms |
| p95 client | 219,1 ms | 396,3 ms | 353,5 ms |
| p99 client | 349,0 ms | 902,3 ms | 546,5 ms |
| CPU API | 0,30 cœur | 0,29 cœur | **0,51 cœur** |
| CPU PostgreSQL | 0,18 cœur | 0,11 cœur | **0,24 cœur** |
| CPU générateur | 0,13 cœur | 0,09 cœur | **0,21 cœur** |
| Connexions API (max / moyenne) | 10 / 8,5 | 10 / 9,2 | 10 / 10,0 |
| Requêtes SQL **actives** (max) | 1 | 2 | 1 |
| `in_flight` vues par l'API (max) | 8 | 51 | 48 |
| `in_flight` vues par le générateur (max) | 17 | 64 | **171** |
| RSS max de l'API | 175 Mo | 190 Mo | 263 Mo |

Les « erreurs » sont uniquement des `ECONNRESET` côté client (une connexion
`keep-alive` fermée pendant sa réutilisation), **jamais des `5xx`**.

## 5. Latence client contre latence serveur

L'API expose son propre histogramme (seuils 5, 10, 25, 50, 100, 250, 500 ms,
1 s…). En le comparant avant/après chaque palier, on obtient la latence
réellement passée dans l'API. À 160 req/s :

| Seuil | Côté client | Côté serveur |
|---|---:|---:|
| > 100 ms | 505 / 3 202 (15,8 %) | 114 / 3 202 (3,6 %) |
| > 250 ms | 274 / 3 202 (8,6 %) | **15 / 3 202 (0,47 %)** |
| > 500 ms | 54 / 3 202 (1,7 %) | **0** |

Le client voit **10 à 20 fois plus** de requêtes lentes que le serveur. La
grande queue p99 vient donc du **générateur** et de l'ordonnancement de la
machine partagée, pas de l'API. Côté serveur, le p95 reste sous 100 ms et le
p99 entre 100 et 250 ms.

## 6. Où est le genou ?

**Entre 40 et 160 req/s, il n'y a pas de genou sur l'API.** Trois preuves :

1. le p95 **côté serveur** ne décolle pas, et la fraction au-delà de 250 ms ne
   grandit pas avec le débit ;
2. le CPU de l'API reste autour de **0,5 cœur** à 160 req/s, avec une marge
   d'environ ×2 avant 1 cœur ;
3. le pool PostgreSQL n'utilise qu'environ **un tiers** de ses 10 connexions.

Si l'on prolonge linéairement le coût mesuré (environ **3,2 ms de CPU par
requête**), le premier vrai plafond serait le **thread Node unique** de l'API,
vers **310 req/s avant 1 cœur**. C'est une hypothèse, pas une mesure.

À 160 req/s, le goulot réel est **le générateur de charge** : il accumule
jusqu'à 171 requêtes en vol, contre 48 vues par l'API. Pour trouver le genou de
l'API, il faut des paliers plus hauts et, surtout, un générateur **hors** de la
machine limitée.

## 7. Pourquoi on n'ajoute rien

Aucune de ces briques n'est justifiée par les chiffres ci-dessus :

- **pas de cache** : le CPU de l'API est à 0,5 cœur et la base à 0,24 ; il n'y
  a pas de lecture répétée coûteuse à absorber ;
- **pas de réplica** : une seule base suffit très largement à 160 req/s ;
- **pas d'augmentation du pool** : 10 connexions ne sont utilisées qu'à environ
  36 %, et 1 à 2 requêtes SQL sont actives à la fois ;
- **pas de file de messages** : il n'y a pas d'écriture lente dans le scénario.

La seule petite brique suivante est encore de la **mesure** : durée SQL,
attente de connexion dans le pool, latence de la boucle d'événements, et
paliers plus hauts avec un générateur séparé.

## 8. Commandes

Refaire la mesure sur l'hôte (sans Docker, ce qui a produit les chiffres) :

```bash
cd atlas-core
npm ci
npm run build
timeout --signal=INT --kill-after=30s 150s \
  node load/knee-runner.mjs --rates=40,80,160 --duration=20 --warmup=8
```

Refaire la mesure dans le conteneur limité :

```bash
cd atlas-core
npm run build
sudo sh load/knee-container.sh
```

Le script utilise ses propres ports et son propre projet Compose, et nettoie
tout à la fin. Le chapitre 06 donne les chiffres obtenus en conteneur.

## 9. Exercices

1. À 160 req/s, le client voit p99 ≈ 546 ms mais le serveur ne voit que 0,47 %
   de requêtes au-delà de 250 ms. Explique l'écart et dis quelle mesure sépare
   « l'API a été lente » de « le client a attendu ».
2. Pourquoi le CPU de l'API à 0,51 cœur exclut-il une saturation CPU, sans
   pour autant prouver que l'API tiendra 1 000 req/s ?
3. Le pool ouvre 10 connexions mais n'en utilise qu'environ un tiers. Pourquoi
   ne pas le réduire ou l'augmenter tout de suite ?
4. Quelle expérience ferait apparaître le genou de l'API ?

## 10. La suite

L'API répond vite, mais elle est publique : n'importe qui peut lire les tâches
de tout le monde. Le chapitre 04 ajoute les comptes, les sessions et les
workspaces, et mesure ce qu'ils coûtent.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [02 — Observabilité et première baseline](02-observabilite-et-premiere-baseline.md) · **Étape suivante :** [04 — Authentification, sessions et isolation multi-tenant](04-auth-et-isolation.md)
<!-- parcours-nav-footer:end -->
