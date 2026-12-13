# ADR-0001 — Monolithe modulaire plutôt que microservices

- **Statut** : accepté
- **Date** : 2026-12-08
- **Décideur** : toi
- **Remplacé par** : —

## Contexte

`atlas-core` démarre avec un seul domaine métier (les tâches) et une seule
personne. Il n'y a ni équipe séparée, ni besoin de déployer un module
indépendamment, ni mesure montrant qu'un module sature les autres.

Le programme Atlas impose une règle : une brique n'entre que si un problème
observé la justifie.

## Décision

On construit un **monolithe modulaire** : un seul processus NestJS, découpé en
modules (`config`, `database`, `tasks`, `health`) avec des frontières claires.
Un module possède ses tables ; un autre module passe par son service.

## Alternatives considérées

1. **Microservices dès le départ** — rejeté : appels réseau, transactions
   distribuées, observabilité distribuée et déploiements multiples sans aucun
   bénéfice mesuré.
2. **Un seul module fourre-tout** — rejeté : les contrôleurs finiraient par
   appeler la base directement et les règles se disperseraient.
3. **Architecture hexagonale complète partout** — rejeté pour l'instant : le
   domaine et un port de dépôt suffisent ; ajouter des couches partout sans
   besoin serait de la cérémonie.

## Conséquences

- **Positives** : démarrage simple, un seul déploiement, tests rapides,
  frontières lisibles, extraction future possible.
- **Négatives** : un seul build et un seul déploiement pour tout ; il faudra
  mesurer avant d'extraire quoi que ce soit.
- **Conditions de retrait** : extraire un module seulement si une mesure montre
  un profil de charge, un cycle de déploiement ou une équipe qui le justifient.
