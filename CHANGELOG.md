# Changelog

Toutes les évolutions notables d'Atlas sont consignées ici. Le format suit
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le dépôt utilise le
versionnage sémantique.

## [v0.1.0] - 2026-12-12

Première publication publique : **niveau 0**. Le dépôt contient les fondations
du fil rouge, les chapitres du niveau 0, le programme complet, et la méthode de
mesure qui guidera les niveaux suivants.

### Ajouté

- `atlas-core/`, le fil rouge NestJS + PostgreSQL : configuration validée,
  domaine `tasks`, erreurs `application/problem+json` (RFC 9457), logs JSON,
  sondes de santé, migrations réversibles.
- Authentification Argon2id, jeton d'accès court, refresh opaque avec rotation,
  workspaces, adhésions et isolation multi-tenant prouvée par des tests.
- Observabilité : métriques Prometheus sur `/metrics`, traces W3C
  `traceparent`, logs JSON corrélés.
- Quadruple suite de tests : unitaires, intégration sur une vraie base
  PostgreSQL, bout en bout HTTP, et contrat OpenAPI 3.1.
- Image Docker multi-étapes, healthcheck, déploiement Compose local avec retour
  arrière, et scripts de mesure de charge reproductibles.
- `niveau-0/` : six chapitres qui construisent, mesurent et nomment le goulot,
  avec des résumés chiffrés et les commandes pour refaire chaque campagne.
- `niveau-0/conception/` : la méthode de conception en dix fiches (C-1 à C-10)
  et leurs modèles à remplir, de l'étude préalable au dossier complet.
- `niveau-0/fondations-nestjs/` : le cours NestJS progressif (`nestjs-de-zero`,
  séries A, B et C), dix exercices de system design et le projet de synthèse
  `projet-01` (raccourcisseur d'URL).
- `programme/` : programme complet, catalogue de patterns, cas réels, boîte à
  outils de labo, sources vérifiées et méthode d'apprentissage.
- `docs/STRUCTURE.md` : comment les niveaux suivants s'ajouteront.
- CI GitHub Actions : lint, typecheck, vérification OpenAPI, tests unitaires,
  d'intégration, de bout en bout et de contrat, build, image scannée et compose
  avec rollback, plus une vérification des liens internes Markdown.
- `scripts/check-links.mjs` : outil sans dépendance pour valider les liens
  relatifs des fichiers Markdown.

### Notes

- Les mesures sont résumées (machine, charge, date, versions, résultats) ; les
  journaux bruts restent hors du dépôt.
- Les identifiants de `.env.example` sont des valeurs de test locales. Aucun
  secret réel n'est versionné.
- Le code est publié sous licence MIT ; les textes sous CC BY 4.0.
