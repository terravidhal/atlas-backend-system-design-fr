# ADR-0002 — Monolithe modulaire sur une machine

- **Statut** : proposé, à valider par le décideur
- **Date** : 2026-12-04
- **Décideurs** : proposition initiale, à valider par le décideur
- **Remplacé par** : aucun

## Contexte

Le projet B a plusieurs domaines (identité, catalogue, emprunt, modération,
notifications), une petite équipe et une charge encore inconnue. Il doit
démarrer vite, rester simple à exploiter et garder des frontières claires pour
pouvoir évoluer.

## Décision

Un seul déploiement NestJS, organisé en modules aux frontières explicites :

- `identite`, `catalogue`, `emprunt`, `moderation`, `notifications` ;
- une seule base PostgreSQL ;
- des transactions locales ;
- un reverse proxy pour TLS ;
- une sauvegarde quotidienne hors machine.

## Alternatives considérées

1. **Microservices** — ajoutent des appels réseau, des transactions distribuées
   et une exploitation plus lourde sans besoin mesuré.
2. **PaaS complet** — plus simple à démarrer, mais plus cher et moins formateur
   pour comprendre l'exploitation.
3. **Kubernetes** — surdimensionné pour un seul service et une petite équipe.

## Conséquences

- **Positives** : simplicité, transactions locales, coût faible, un seul
  déploiement, frontières internes testables.
- **Négatives** : point unique de défaillance, montée en charge manuelle, un
  déploiement pour tous les modules.
- **Actions** : appliquer la règle « un module ne lit pas les tables d'un
  autre », mesurer la charge, réévaluer après la baseline.

## Références

Consultées le 4 décembre 2026.

- Martin Fowler — *Monolith First* :
  <https://martinfowler.com/bliki/MonolithFirst.html>.
- Martin Fowler — *Microservices* :
  <https://martinfowler.com/articles/microservices.html>.
- The Twelve-Factor App : <https://12factor.net/>.
- Google SRE Book : <https://sre.google/sre-book/table-of-contents/>.
