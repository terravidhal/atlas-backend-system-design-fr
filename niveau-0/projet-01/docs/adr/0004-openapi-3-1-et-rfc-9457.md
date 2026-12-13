# ADR-0004 — Contrat OpenAPI 3.1 et erreurs RFC 9457

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Le projet doit être conçu avant d'être codé. Les clients de l'API ont besoin d'un contrat stable : routes, entrées, sorties, codes HTTP et format d'erreur. Sans contrat écrit, chaque route risque d'inventer son propre JSON d'erreur.

Le projet apprend aussi à travailler avec des standards récents. OpenAPI 3.1 est aligné sur JSON Schema 2020-12. RFC 9457 remplace RFC 7807 pour les erreurs HTTP et définit `application/problem+json`.

## Décision

- Écrire le contrat dans **`openapi.yaml`** en **OpenAPI 3.1**, avant le code.
- Décrire chaque erreur avec le schéma **RFC 9457** : `type`, `title`, `status`, `detail`, `instance`, plus des extensions stables (`code`, `errors`).
- Répondre en **`application/problem+json`** pour toutes les erreurs `4xx` et `5xx`.
- Valider le fichier avec un linter OpenAPI dans la chaîne de tests.
- Écrire les routes et les noms de champs en français, avec des noms de ressources au pluriel (`/liens`).

## Alternatives considérées

1. **Code d'abord, Swagger généré par les décorateurs NestJS** — refusé pour ce projet : le contrat serait une conséquence du code, alors que l'objectif est de concevoir l'interface avant l'implémentation.
2. **Enveloppe d'erreur maison** (`{ success: false, error: { code, message } }`) — refusée : elle oblige chaque client à apprendre un format spécifique et ne suit aucun standard.
3. **Erreur par défaut de NestJS** (`statusCode`, `message`, `error`) — refusée : le format change selon l'exception et ne porte pas de type stable.
4. **OpenAPI 3.0** — possible, mais 3.1 est recommandé par les guides récents (Zalando) et permet un schéma JSON plus proche du standard.

## Conséquences

- **Positives** :
  - les erreurs sont prévisibles et documentées ;
  - le contrat peut générer des clients, des mocks et des tests de conformité ;
  - les extensions `code` et `errors` donnent un point d'appui aux machines et aux développeurs.
- **Négatives** :
  - le contrat peut diverger du code s'il n'est pas testé ;
  - OpenAPI 3.1 est moins bien supporté par certains outils anciens ;
  - les noms de champs en français demandent de la rigueur dans les DTO et la base.
- **Actions** :
  - valider `openapi.yaml` avec `@redocly/cli` ;
  - ajouter un test de contrat à l'étape 8 ;
  - centraliser la traduction des exceptions dans un filtre global à l'étape 7 ;
  - ne jamais renvoyer de trace de pile dans `detail`.
