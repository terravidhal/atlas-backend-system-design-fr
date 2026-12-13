# Niveau 0 — Fondations NestJS et mesure

> **Objectif** : construire une API propre, la tester, la conteneuriser, la
> déployer et **mesurer**. À la fin, tu sais dire « à X requêtes par seconde, le
> goulot est Y, avec p95 = Z » — avec des chiffres, pas une impression.

Le niveau 0 contient cinq blocs, environ **425 000 mots** au total. Les six
chapitres du fil rouge sont la partie visible (environ 2,4 % du texte) ; le cours
NestJS, la conception, les exercices et le projet 01 sont les autres blocs, et
ils représentent l'essentiel du travail.

Tous les blocs se lisent dans l'ordre unique de [PARCOURS.md](../PARCOURS.md) :
A01 à A05, puis conception 01 à 10, exercices 01 à 10, B01 à B12, C01/C02,
projet-01, et enfin fil-rouge 01 à 06 avec `atlas-core`.

## La porte de sortie

Le niveau 0 est franchi quand tu peux montrer :

- une API NestJS modulaire qui démarre avec une configuration validée ;
- PostgreSQL, un schéma versionné par migrations `up` / `down` ;
- une authentification et une isolation multi-tenant prouvées par des tests ;
- des tests unitaires, d'intégration, de bout en bout et de contrat ;
- des logs JSON, des métriques Prometheus et des traces de corrélation ;
- une image Docker multi-étapes et un déploiement compose avec retour arrière ;
- un test de charge reproductible et un **goulot nommé avec des chiffres**.

## Les cinq blocs du niveau 0

| Bloc | Chemin | Volume `.md` | Rôle |
|---|---|---:|---|
| Fil rouge | [fil-rouge/](fil-rouge) | environ 10 000 mots | six chapitres qui construisent `atlas-core` |
| Cours NestJS | [nestjs/](nestjs/README.md) | environ 275 000 mots | cours progressif A01 à C02 |
| Conception | [conception/](conception/README.md) | environ 81 000 mots | dix fiches et dix modèles |
| Exercices | [exercices/](exercices/README.md) | environ 47 000 mots | dix exercices de conception |
| Projet 01 | [projet-01/](projet-01/README.md) | environ 10 000 mots | premier projet complet |

Ces volumes sont des ordres de grandeur des fichiers Markdown, `node_modules`
exclu. Ils montrent la vraie taille du niveau : le fil rouge n'est pas le niveau
entier.

## Prérequis par bloc

| Partie | Node | Autres prérequis |
|---|---|---|
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm |
| `niveau-0/conception/` et `niveau-0/exercices/` | aucun | lecture seule |
| `niveau-0/projet-01/` | 24.22.1, aligné sur `atlas-core` | npm ; PGlite pour les tests |
| `niveau-0/fil-rouge/` et `atlas-core/` | 24.22.1 ; minimum 24.7 | PostgreSQL 18, Docker optionnel, k6 optionnel |

## Le fil rouge, chapitre par chapitre

| Chapitre | Contenu |
|---|---|
| [01 — Fondations](fil-rouge/01-fondations-nestjs.md) | Modules NestJS, configuration validée, DTO, erreurs RFC 9457, logs JSON, sondes, PostgreSQL, migrations, domaine `tasks`, tests |
| [02 — Observabilité et première baseline](fil-rouge/02-observabilite-et-premiere-baseline.md) | Métriques `/metrics`, traces `traceparent`, premier scénario de charge, reproductibilité |
| [03 — Mesurer par paliers](fil-rouge/03-mesurer-par-paliers.md) | Palier 40/80/160 req/s, latence client contre latence serveur, recherche du genou |
| [04 — Authentification et isolation](fil-rouge/04-auth-et-isolation.md) | Argon2id, JWT court, refresh opaque avec rotation, workspaces, gardes, refus `401`/`403`/`404` |
| [05 — Contrat, CI et déploiement](fil-rouge/05-contrat-ci-deploiement.md) | OpenAPI 3.1, tests de contrat, CI, déploiement compose, rollback, mesure finale |
| [06 — Mesure conteneurisée](fil-rouge/06-mesure-conteneurisee.md) | La mesure dans les limites réelles (`cpus: 2`, `mem_limit: 2g`) et ce qu'elle a confirmé |

## Les autres blocs

- [conception/](conception/README.md) — la méthode de conception en dix fiches
  (01 à 10) et leurs modèles à remplir : étude préalable, cahier des charges,
  modèle relationnel, UML/C4, DDD, choix de base, sécurité, hébergement, tests
  et dossier complet.
- [nestjs/](nestjs/README.md) — le cours NestJS progressif, en trois séries :
  A01 à A05, B01 à B12, C01 et C02.
- [exercices/](exercices/README.md) — dix exercices de conception
  chronométrés, à faire après la méthode.
- [projet-01/](projet-01/README.md) — le premier projet complet : conception et
  API d'un raccourcisseur d'URL.

## Les résultats en bref

Toutes les campagnes ci-dessous ont été faites sur une **machine de labo
partagée** (8 processeurs, environ 24 Gio de RAM), le **8 décembre 2026** avec
Node.js 24.22.1 et PostgreSQL 18.7, sauf mention contraire. Le générateur de
charge tournait sur la même machine. Les journaux bruts ne sont pas publiés ;
les chapitres donnent les commandes pour refaire chaque campagne.

| Campagne | Charge | Résultat principal |
|---|---|---|
| Baseline v0 | 500 tâches, plateau 20 req/s sur 60 s | 949 requêtes, 0 erreur, débit 15,81 req/s, p50 11,7 ms, p95 88,5 ms, p99 253 ms, CPU API 14,7 % d'un cœur |
| Genou (hôte) | 40 / 80 / 160 req/s, 20 s par palier | Pas de genou entre 40 et 160 req/s ; à 160 req/s, CPU API 0,51 cœur, CPU base 0,24, pool à 10 connexions peu occupé |
| Coût de l'auth | hash et login | Hash Argon2id p50 35–41 ms, login p50 60–64 ms, 0 erreur |
| Genou final (authentifié) | 40 / 80 / 160 req/s | Genou entre 40 et 80 req/s ; à 160 req/s, 10–11 % des requêtes serveur au-delà de 500 ms |
| Genou conteneurisé | 40 / 80 / 160 req/s, 500 tâches | 200 partout, 0 erreur ; p50 8,1 / 10,7 / 11,5 ms ; CPU API 0,24 / 0,44 / 0,54 cœur |

La première publication du N0 ne contenait pas la mesure conteneurisée ; elle a
été refaite ensuite, pendant l'étape 0 du niveau 1, avec les limites réelles. Les
résultats à 150, 300 et 500 utilisateurs virtuels appartiennent au niveau 1 et
sont racontés dans
[`niveau-1/00-etape-0-une-seule-machine.md`](../niveau-1/00-etape-0-une-seule-machine.md).
Le chapitre 06 s'arrête à la mesure du niveau 0 et renvoie à cet extrait pour la
suite.

## Comment lire ce niveau

L'ordre officiel est dans [PARCOURS.md](../PARCOURS.md). Ce README ne propose
pas d'autre porte d'entrée : il dit seulement à quelle étape se trouve chaque
bloc.

Chaque chapitre du fil rouge suit la même boucle :

1. le **problème** observé ou anticipé ;
2. la **plus petite brique** qui le règle ;
3. la **preuve** : un test, une mesure, une commande exacte ;
4. ce qu'on ne fait **pas encore**, et pourquoi.

Les exercices de conception sont dans [exercices/](exercices/README.md) ;
chaque chapitre du fil rouge garde ses propres questions de mesure à la fin.

## Lancer le code

Le code complet est dans [../atlas-core/](../atlas-core/README.md). Le plus
court chemin :

```bash
cd atlas-core
cp .env.example .env
npm ci
npm run db:start
npm run migration:run
npm run start:dev
```

Puis, dans un autre terminal :

```bash
curl -s http://127.0.0.1:3000/health/ready
npm test
```

Les identifiants de `.env.example` sont des valeurs de test locales. Ne
publie jamais de secret réel.

## Ce qui n'est pas dans le niveau 0

Cache, réplica de lecture, file de messages, recherche, sharding et
microservices n'apparaissent pas ici. Aucune mesure du niveau 0 ne les
justifie. Ils viendront au niveau 1, chacun après une mesure qui montre le
goulot qu'il règle.
