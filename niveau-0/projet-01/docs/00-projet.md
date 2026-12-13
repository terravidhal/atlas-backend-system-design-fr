# Projet — Raccourcisseur d'URL

- **Palier** : 0.
- **But** : concevoir une API qui crée un lien court, redirige le visiteur et compte les clics, en suivant la méthode complète avant d'écrire le code.
- **Durée prévue** : 1 semaine (5 jours), à environ 10 à 12 heures par semaine.
- **Périmètre inclus** :
  - créer un lien court à partir d'une URL `http` ou `https` ;
  - choisir un code court personnalisé, ou en laisser générer un ;
  - fixer une date d'expiration facultative ;
  - rediriger un code connu vers l'URL d'origine ;
  - compter chaque redirection réussie ;
  - lire les statistiques d'un lien ;
  - lister les liens avec pagination ;
  - désactiver un lien sans effacer son historique ;
  - écrire le contrat OpenAPI, le modèle de données, les diagrammes et les ADR.
- **Hors périmètre** :
  - authentification et rôles (chapitres B05 et B10) ;
  - limite de débit (exercice 02, puis B05 pour les essais de connexion) ;
  - cache, file de messages et broker (niveau 1, étapes 2 et 5) ;
  - tableau de bord, graphiques et front-end ;
  - nom de domaine personnalisé, QR code, lien bio ;
  - détection de phishing et modération des URL.
- **Critères de réussite** :
  - `POST /liens` crée un lien, `GET /{code}` redirige, `GET /liens/{id}` renvoie les statistiques ;
  - `400`, `404`, `409` et `410` renvoient tous du `application/problem+json` ;
  - chaque route a un cas heureux et un cas d'erreur dans le contrat et dans les tests ;
  - un test de charge simple mesure le `p95` avant toute optimisation ;
  - le contrôleur reste mince et le domaine se teste sans NestJS ni base.
- **Étapes à approfondir** :
  - étapes 1 à 6 avec rigueur : ce dossier les couvre entièrement ;
  - étapes 7 à 9 : implémentation, tests e2e et observabilité ;
  - étape 10 allégée : un test de charge k6 et une conclusion, pas de cache ni de file.
- **Risques connus** :
  - une redirection `301` serait mise en cache par le navigateur et fausserait le comptage ;
  - un lien très cliqué peut rendre le `COUNT(*)` des clics lent à long terme ;
  - un code court devinable permet d'énumérer les liens ;
  - une API sans authentification peut servir de relais de spam si elle est exposée publiquement ;
  - un code personnalisé peut entrer en collision avec une route réservée (`/liens`, `/sante`, `/docs`).

## État du dossier

Le projet couvre les étapes 1 à 8 ; les étapes 9 et 10 restent à faire. L'API NestJS est dans [`../api/`](../api/README.md) : PostgreSQL en production via `DATABASE_URL`, PGlite pour les tests, validation, erreurs RFC 9457, Swagger et tests unitaires et e2e. L'observabilité (étape 9) et la montée en charge (étape 10) restent à faire.

## Lectures minimales

Les numéros renvoient à [`../../../programme/SOURCES.md`](../../../programme/SOURCES.md) :

- n° 1 — NestJS, First steps ;
- n° 2 — The NestJS Handbook ;
- n° 3 — dépôt `nestjs/nest` ;
- n° 7 — `donnemartin/system-design-primer`, notamment le cas d'un raccourcisseur d'URL ;
- n° 10 — System Design Interview, volume 1, chapitre URL shortener ;
- n° 30 — RFC 9457 pour les erreurs ;
- n° 31 — Zalando RESTful API Guidelines pour le nommage et les codes HTTP.

Ces liens ont été vérifiés le 29 novembre 2026 (voir [`../README.md`](../README.md) pour le détail).
