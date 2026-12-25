# Niveau 1 — Le fil rouge `atlas-core`

> **Statut** : en préparation. Ce niveau n'est pas encore publié. L'étape 0 est
> mesurée ; l'étape 1 a trois résultats publiés : health check trop strict (E1),
> health check trop laxiste (E2, prouvé le 23 décembre 2026), et proxy
> saturé (E3, prouvé le 25 décembre 2026 au second essai). Le reste de ses
> pannes est en cours. Les étapes suivantes seront ajoutées une par une, quand
> elles seront mesurées.

Le niveau 1 reprend la même application qu'au niveau 0, mais la fait grandir.
On ne change pas de projet : `atlas-core/` reste le fil rouge. On ajoute
seulement la plus petite brique qui règle un goulot mesuré, puis on mesure de
nouveau.

## Objectif

À la fin du niveau 1, tu sais :

- instrumenter une API pour savoir où passe le temps ;
- réduire un coût d'autorisation mesuré, sans casser la sécurité ;
- placer un load balancer et rendre le service sans état ;
- ajouter un cache, des réplicas, du stockage objet, une file durable ;
- partitionner, puis sharder quand la mesure le justifie ;
- découper en services seulement quand le monolithe modulaire ne suffit plus ;
- déployer sur Kubernetes et simuler un multi-région ;
- stabiliser le système avec des SLO et un game day.

## Ce qui est déjà prouvé

L'étape 0 est mesurée. Le niveau 0 n'en garde pas les résultats ; le détail est
dans [00-etape-0-une-seule-machine.md](00-etape-0-une-seule-machine.md).
L'étape 1 est **en cours** : trois pannes sont publiées, le **health check trop
strict** (E1), le **health check trop laxiste** (E2, prouvé le 23 décembre
2026) et le **proxy saturé** (E3, prouvé le 25 décembre 2026 au
second essai), détaillées dans
[01-load-balancer-et-service-sans-etat.md](01-load-balancer-et-service-sans-etat.md)
et résumées dans [mesures.md](mesures.md).
On peut déjà affirmer, avec les chiffres publiés :

- la campagne a chargé **100 000 tâches** et **10 000 utilisateurs** et a poussé
  la charge jusqu'à **500 utilisateurs virtuels** ;
- le **pool PostgreSQL** est le premier plafond saturé : il sature à **300 VU**
  (10 connexions actives, jusqu'à 33 en attente) ;
- à **500 VU**, passer le pool de 10 à 20 connexions fait tomber le p95 de
  **291 ms à 47 ms**, sans saturer le CPU.

- en E1, une instance d'API qui répond `200` en 416 ms et que Docker voit saine
  est retirée du pool par un check trop strict (100 ms) : **0 session** servie
  par cette instance, **52 886** requêtes sur l'autre (100 %), p95 **386,57 ms**
  et **30 `429`** au login (0,057 %).
- en E2, un health check trop laxiste garde une instance morte dans le pool :
  `api-2` tuée par `SIGKILL` reste **`UP 9/10`** jusqu'à la fin du run
  (≈ 45 s), avec **22 507 sessions**, **840 échecs sur 40 082 requêtes
  (2,096 %)** et **1 868 `5xx` visibles** (1 867 `503` + 1 `502`). Un premier
  essai le 22 décembre avait montré que le résolveur DNS de Docker pouvait
  retirer l'instance en ~12 s ; la correction porte les délais DNS à 300 s dans
  le profil laxiste seulement.
- en E3 (second essai du 25 décembre, **prouvé**), HAProxy est limité à **0,10
  cœur** : le débit du plateau tombe à **≈ 495 req/s** (**−41,6 %** contre 847)
  et le p95 monte à **1 077,77 ms**, sans aucun échec sur **40 765** requêtes,
  alors que les API et la base restent sous 1,2 cœur sur 2. Un premier essai à
  0,20 cœur, le 24 décembre, n'avait pas suffi : ≈ 725 req/s, au-dessus du seuil
  écrit de 678 req/s.

Ces chiffres sont des mesures datées, pas des cibles. Ils ne prouvent pas encore
le reste de l'étape 1 ni les étapes 2 à 10.

## Les onze étapes (0 à 10)

Le programme complet décrit chaque étape dans sa section 3 :
[programme/PROGRAMME.md](../programme/PROGRAMME.md).

| Étape | Sujet | État |
|---:|---|---|
| 0 | Une seule machine | documenté dans [00-etape-0-une-seule-machine.md](00-etape-0-une-seule-machine.md) |
| 1 | Load balancer et service sans état | en cours — health check trop strict (E1), health check trop laxiste (E2) et proxy saturé (E3) prouvés, dans [01-load-balancer-et-service-sans-etat.md](01-load-balancer-et-service-sans-etat.md) ; autres pannes à venir |
| 2 | Cache | à venir |
| 3 | Réplicas de lecture | à venir |
| 4 | Stockage objet et CDN | à venir |
| 5 | Files, outbox et DLQ | à venir |
| 6 | Partitionnement puis sharding | à venir |
| 7 | Microservices | à venir |
| 8 | Kubernetes | à venir |
| 9 | Multi-région simulée | à venir |
| 10 | Stabilisation | à venir |

## Porte de sortie

Le niveau 1 est franchi quand :

- chaque brique est justifiée par une mesure avant/après ;
- le code compile et les tests passent ;
- les SLO sont définis et tenus sur un scénario reproductible ;
- une game day a vérifié les pannes principales ;
- les documents sont assez clairs pour être rejoués sans explication orale.

## Où est le code

Le code du fil rouge est dans [atlas-core/](../atlas-core/README.md). Les
chapitres du niveau 0 restent la référence pour les fondations ; le niveau 1
documente ce qui change à partir de l'étape 0.

## Ce que ce niveau n'est pas

Ce n'est pas un catalogue de technologies à installer. Aucune brique n'entre
sans une mesure qui montre le goulot qu'elle règle. Un niveau « en préparation »
ne promet pas de date de publication.
