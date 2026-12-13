# Étape 0 — Une seule machine

> **Statut** : résultat mesuré, daté et reproductible. Cette étape fait partie
> du niveau 1, en préparation. Le niveau 0 garde le résumé et renvoie ici.

L'étape 0 du niveau 1 charge un vrai jeu de données sur une seule machine :
**10 000 utilisateurs, 2 000 workspaces, 5 919 adhésions et 100 000 tâches**,
avec un mélange 70 % lecture / 20 % écriture / 10 % login. L'objectif est de
trouver le premier plafond saturé avant d'ajouter une brique.

## Protocole

| Élément | Valeur |
|---|---|
| Date | décembre 2026 |
| Machine | 8 processeurs, environ 24 Gio, partagée |
| Node | 24.22.1 |
| Base | PostgreSQL 18.7 |
| Données | 100 000 tâches, 10 000 utilisateurs, 2 000 workspaces |
| Mélange | 70 % lecture, 20 % écriture, 10 % login |

## Résultats

| Campagne | Charge | Résultat principal |
|---|---|---|
| Étape 0 | 10 → 150 utilisateurs virtuels, 90 s | 7 416 requêtes, **0 erreur**, p50 7,08 ms, p90 34,36 ms, p95 40,53 ms, max 190,24 ms, débit moyen 75,8 req/s |
| Genou 150 VU | plateau à 150 VU | p95 42,2 ms, p99 82,7 ms, CPU API 1,125 cœur sur 2, pool à 7 actives, 0 en attente |
| Genou 300 VU | plateau à 300 VU | p95 40,62 ms, p99 120,67 ms, pool 10/10 actives avec jusqu'à 33 en attente, CPU API 1,695 cœur sur 2 |
| 500 VU, pool 10 | plateau à 500 VU | débit ≈ 467 req/s, p95 291 ms, p99 501 ms, jusqu'à 298 clients en attente sur le pool |
| 500 VU, pool 20 | même charge, pool 20 | débit ≈ 492 req/s, p95 47 ms, p99 261 ms, file du pool réduite |

La comparaison « pool 20 » est une expérience de mesure du niveau 1 : elle
changeait uniquement la taille du pool pour la campagne. Le code du niveau 0
publié garde le réglage par défaut.

## Ce que cela dit

- à 150 VU, rien n'est saturé : l'API reste à 56 % de son cgroup, le pool a
  des places libres ;
- à 300 VU, le **pool PostgreSQL** est le premier plafond saturé : 10/10
  connexions actives et jusqu'à 33 clients en attente ;
- à 500 VU, la file du pool porte le p95 ; passer de 10 à 20 connexions fait
  tomber le p95 de 291 à 47 ms, sans saturer le CPU ;
- sur les secondes de plateau couvertes par un log d'accès complet, le p95
  côté serveur reste autour de **74 ms** et le p99 est porté par une rafale de
  une à deux secondes à l'entrée du plateau, faite de lectures et d'écritures
  qui attendent le pool, pas de logins.

## La variance

Deux runs de même configuration donnent des percentiles différents : p95 47
puis 84 ms, p99 261 puis 138 ms. Le **débit** (environ 488–492 req/s au
plateau) et la **taille de la file** sont, eux, stables. La leçon de méthode :
on décide sur la ressource saturée et le débit, pas sur un percentile isolé.

## La suite

L'étape 1 ajoutera un load balancer et un service sans état, après cette
mesure. Rien n'est présenté ici comme publié : le niveau 1 est en préparation.
