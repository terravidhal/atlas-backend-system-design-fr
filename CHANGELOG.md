# Changelog

Toutes les évolutions notables d'Atlas sont consignées ici. Le format suit
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le dépôt utilise le
versionnage sémantique.

## [Unreleased]

Restructuration du dépôt public. Aucun tag n'est créé par cette section : le
seul tag publié reste `v0`.

### Ajouté

- `niveau-1/01-load-balancer-et-service-sans-etat.md` : premier résultat mesuré de l'étape 1 (health check trop strict, E1) — une instance qui répond `200` en 416 ms et que Docker voit saine est retirée du pool par un check de 100 ms ; 52 886 requêtes, 100 % sur l'autre instance, p95 386,57 ms, 30 `429` au login (0,057 %).
- `niveau-1/mesures.md` : résumé public de la campagne E1 (machine, charge, date, versions, résultats, décision), sans journaux bruts.
- `niveau-1/01-load-balancer-et-service-sans-etat.md` et `niveau-1/mesures.md` : résultat mesuré du health check trop laxiste (E2), prouvé le 23 décembre 2026 — `api-2` tuée par `SIGKILL` reste `UP 9/10` dans le pool jusqu'à la fin du run (≈ 45 s, 22 507 sessions), avec 840 échecs k6 sur 40 082 requêtes (2,096 %) et 1 868 `5xx` visibles (1 867 `503` + 1 `502`) ; le premier essai du 22 décembre avait montré que le résolveur DNS de Docker retirait l'instance en ~12 s, corrigé par des délais DNS à 300 s dans le profil laxiste seulement.
- `niveau-1/01-load-balancer-et-service-sans-etat.md` et `niveau-1/mesures.md` : essai mesuré du proxy saturé (E3, 24 décembre 2026) — HAProxy limité à 0,20 cœur, 55 084 requêtes, 0 échec, p95 436,92 ms, CPU HAProxy saturé (17/28 échantillons ≥ 0,18, max 0,277), API/base sous 1,8/2, mais débit du plateau ≈ 725 req/s (−14,4 % contre 847 req/s), au-dessus du seuil pré-écrit < 678 req/s ; le pool a attendu (p95 21/19) ; E3 non prouvé, second essai à 0,10 cœur préparé.
- `niveau-1/01-load-balancer-et-service-sans-etat.md` et `niveau-1/mesures.md` : proxy saturé (E3) prouvé le 25 décembre 2026 au second essai — HAProxy limité à 0,10 cœur, débit du plateau 494,8 req/s (−41,6 % contre 847 req/s), p95 1 077,77 ms, 40 765 requêtes, 0 échec, API et base sous 1,2 cœur sur 2 ; tableau des trois quotas et leçon pour débutant.
- `PARCOURS.md` renvoie vers le niveau 1 en préparation et ses résultats mesurés.
- `docs/STRUCTURE.md` précise les règles d'intégration d'un niveau ou d'une
  étape : dossier, numérotation et ordre d'affichage, `README` de niveau, place
  dans `PARCOURS.md`, liens vers le programme et `atlas-core`, et ce qui ne part
  jamais dans le dépôt public.
- `docs/PUBLIER-UN-NIVEAU.md` : checklist de publication, avec les commandes de
  contrôle (liens, restes internes, ordre GitHub, changelog) et la publication en
  français puis en anglais.
- `PARCOURS.md` : un seul ordre de lecture, avec le parcours linéaire d'un
  débutant NestJS (A01 à A05, conception 01 à 10, exercices 01 à 10, B01 à B12,
  C01/C02, `projet-01`, puis fil rouge 01 à 06) et des raccourcis explicites
  pour les profils plus avancés.
- `niveau-1/` : le niveau 1 en préparation, avec ses onze étapes (0 à 10) et le
  document déjà mesuré de l'étape 0.
- `docs/AVANT-DE-COMMENCER.md` : quoi installer par bloc et par niveau, quelle
  machine choisir (Node, PostgreSQL, Docker, mémoire), et trois façons de
  récupérer le projet (tout cloner, `git sparse-checkout`, GitHub Codespaces),
  avec les limites gratuites de Codespaces vérifiées à la source.
- Des repères « Tu es ici : étape X sur 47 » en haut de chaque guide, et des
  liens « Étape précédente » / « Étape suivante » en bas, dans l'ordre unique de
  `PARCOURS.md`.
- Un `GUIDE.md` d'entrée pour les blocs conception, exercices, fil rouge et
  projet 01 : il dit quoi lire et dans quel ordre.
- Un repère de difficulté par bloc et par chapitre : légère (Node seul ou
  lecture), moyenne (base de données ou Docker), lourde (machine puissante ou
  mesures de charge), avec un avertissement avant chaque partie lourde.
- Un job matrice `chapitres` dans `.github/workflows/ci.yml` : il découvre les
  chapitres, lit le Node de chacun dans son `.node-version`, puis lance
  `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` et `npm run build`.
- `scripts/verifier-parcours.mjs` : vérifie que chaque « Étape suivante » suit
  l'ordre de `PARCOURS.md` et qu'aucune étape n'est orpheline.

### Modifié

- Le niveau 0 est présenté en cinq blocs réels : fil rouge, cours NestJS,
  conception, exercices et projet 01. Les volumes affichés correspondent au
  contenu, soit environ 425 000 mots dont environ 2,4 % pour les six chapitres
  du fil rouge.
- Numérotation unique et triable : `A01` à `A05`, `B01` à `B12`, `C01`/`C02`, et
  fiches de conception `01` à `10` sans préfixe `C-`.
- Les exercices de conception sont rangés dans `niveau-0/exercices/` et se
  lisent après la méthode de `niveau-0/conception/`, avant le projet B.
- Les modules `M0.1` à `M0.10` du programme deviennent les objectifs transverses
  `O0.1` à `O0.10` ; ils ne se confondent plus avec les chapitres 01 à 06.
- Les prérequis Node sont donnés par partie : Node 26.14.0 pour les chapitres
  NestJS, Node 24.22.1 pour `projet-01`, le fil rouge et `atlas-core`.
- La CI des chapitres est regroupée dans `.github/workflows/ci.yml`. Les
  fichiers `ci-locale.yml` d'un chapitre restent des exemples locaux : seuls les
  workflows de la racine sont exécutés par GitHub.
- Les documents d'`atlas-core/docs/` portent des noms français homogènes.

### Corrigé

- Le parcours est plus clair pour un très jeune débutant : un encadré de départ
  en haut du `README.md`, la consigne de suivre le tableau complet dans
  `PARCOURS.md`, et une explication des guides de bloc (même numéro d'étape, ce
  n'est pas une étape de plus).
- Le guide des exercices dit où se trouve le corrigé (dans le fichier, section
  « Corrigé ») et renvoie à la grille d'auto-évaluation du `README.md`.
- Le programme ne présente plus les dix exercices comme une collection isolée :
  il les cite avec la conception, le cours NestJS et `projet-01`.
- Les restes internes adressés à l'auteur sont retirés des chapitres, des fiches
  et des exercices. La convention pédagogique est conservée : une décision de
  conception reste marquée « proposée, à valider par le décideur ».
- Le niveau 1 compte bien onze étapes (0 à 10), et les résultats qui lui
  appartiennent ne sont plus mélangés au chapitre 06 du niveau 0.
- Le même cas « Prêt de matériel » et les trois usages du raccourcisseur d'URL
  sont expliqués par leur rôle, sans laisser croire à des doublons.
- `CHANGELOG.md` ne parle plus d'un tag `v0.1.0` inexistant : le seul tag
  publié est `v0`.

### Notes

- Les mesures sont résumées (machine, charge, date, versions, résultats) ; les
  journaux bruts restent hors du dépôt.
- Les identifiants de `.env.example` sont des valeurs de test locales. Aucun
  secret réel n'est versionné.
- Le code est publié sous licence MIT ; les textes sous CC BY 4.0.

## [v0] - 2026-12-12

Le seul tag publié est `v0`. Il n'existe pas de tag `v0.1.0` ; aucun tag n'est
créé par la restructuration.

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
- `niveau-0/fil-rouge/` : six chapitres qui construisent, mesurent et nomment le
  goulot, avec des résumés chiffrés et les commandes pour refaire chaque
  campagne.
- `niveau-0/conception/` : la méthode de conception en dix fiches (01 à 10)
  et leurs modèles à remplir, de l'étude préalable au dossier complet.
- `niveau-0/nestjs/` : le cours NestJS progressif, séries A (A01 à A05), B
  (B01 à B12) et C (C01 et C02).
- `niveau-0/exercices/` : dix exercices de conception.
- `niveau-0/projet-01/` : le premier projet complet, un raccourcisseur d'URL.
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
