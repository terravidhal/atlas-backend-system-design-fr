<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/atlas-logo-blanc.svg">
    <img src="docs/assets/atlas-logo.svg" alt="Atlas" width="320">
  </picture>
</p>

# Atlas — system design backend

[![Langue : français](https://img.shields.io/badge/langue-fran%C3%A7ais-0055A4)](README.md) [![English version](https://img.shields.io/badge/English-edition-0055A4)](https://github.com/terravidhal/atlas-backend-system-design-en) [![Code: MIT](https://img.shields.io/badge/code-MIT-green)](LICENSE) [![Textes : CC BY 4.0](https://img.shields.io/badge/textes-CC%20BY%204.0-blue)](LICENSE-docs) [![Étoiles GitHub](https://img.shields.io/github/stars/terravidhal/atlas-backend-system-design-fr?style=social)](https://github.com/terravidhal/atlas-backend-system-design-fr/stargazers)

> 🇬🇧 *Read it in English: [atlas-backend-system-design-en](https://github.com/terravidhal/atlas-backend-system-design-en).*

> ⭐ **Si Atlas t'aide, mets une étoile au dépôt.** C'est gratuit, ça nous encourage à continuer, et ça aide d'autres développeurs à le trouver.


Atlas est un dépôt public pour apprendre le **system design backend** en
construisant et en **mesurant**. On part d'une petite API NestJS + PostgreSQL,
on la fait grandir, et chaque brique n'entre que si une mesure montre qu'elle
est nécessaire.

> **La méthode** : mesurer → nommer le goulot → ajouter la plus petite brique →
> re-mesurer. Une brique sans mesure est une dette, pas une architecture.

Le dépôt est écrit en français pour de jeunes développeurs qui savent déjà
programmer et qui veulent devenir seniors en architecture backend.

## Les niveaux

| Niveau | Contenu | Statut |
|---|---|---|
| **N0** | Fondations NestJS, PostgreSQL, auth, tests, observabilité, déploiement, première mesure | **publié** |
| **N1** | Le fil rouge `atlas-core` : la même application, dix étapes mesurées | **en cours** |
| **N2** | Capstones inspirés de systèmes réels (e-commerce, VTC, streaming, chat, paiements, recherche…) | **à venir** |
| **N3** | Synthèse à très grande échelle : SLO, coût, sécurité, game day | **à venir** |
| **N4** | Transmission : un site d'apprentissage construit sur les dépôts | **à venir** |

Chaque niveau est publié quand ses preuves tiennent : le code compile, les
tests passent, et chaque affirmation chiffrée est datée et reproductible.

## Comment lire

1. Commence par [niveau-0/README.md](niveau-0/README.md).
2. Lis le programme complet dans [programme/PROGRAMME.md](programme/PROGRAMME.md).
3. Pour le code et sa prise en main, va dans [atlas-core/README.md](atlas-core/README.md).
4. Pour comprendre comment les futurs niveaux s'ajouteront, lis
   [docs/STRUCTURE.md](docs/STRUCTURE.md).

Le programme s'appuie aussi sur :

- [programme/CATALOGUE.md](programme/CATALOGUE.md) — les patterns d'architecture ;
- [programme/CAS-REELS.md](programme/CAS-REELS.md) — les cas d'entreprises réelles ;
- [programme/LABO.md](programme/LABO.md) — la boîte à outils pour simuler et mesurer ;
- [programme/SOURCES.md](programme/SOURCES.md) — les sources vérifiées ;
- [programme/METHODE.md](programme/METHODE.md) — la méthode d'apprentissage.

## Prérequis

- **Node.js 24.7 ou plus récent** (le projet utilise `node:crypto` pour Argon2id).
- **npm** (le dépôt fournit un `package-lock.json`).
- **PostgreSQL 18** : soit via le paquet local, soit via le serveur jetable
  embarqué (`npm run db:start`), soit via Docker.
- **Docker** : optionnel, pour la démo conteneurisée et le déploiement local.
- **k6** : optionnel. Les scripts `load/*.mjs` fournissent un lanceur Node qui
  suit le même scénario quand `k6` n'est pas installé.
- **Git** et un terminal.

## Lancer le projet

Depuis la racine du dépôt :

```bash
cd atlas-core
cp .env.example .env
npm ci
npm run db:start          # PostgreSQL jetable, ou ta propre base
npm run migration:run
npm run start:dev
```

Vérifie que l'API répond :

```bash
curl -s http://127.0.0.1:3000/health
curl -s http://127.0.0.1:3000/health/ready
```

Puis lance les tests :

```bash
npm test
```

Variante conteneurisée (PostgreSQL + API) :

```bash
cd atlas-core
cp .env.example .env
docker compose -p atlas-core up -d --build --wait
curl -s http://127.0.0.1:3000/health/ready
docker compose -p atlas-core down -v
```

Tous les identifiants présents dans `.env.example` sont des **valeurs de test
locales**. Le fichier `.env` est ignoré par Git ; seul `.env.example` est
versionné. Aucun secret réel ne doit entrer dans le dépôt.

## Ce que contient le dépôt

```text
README.md            cette page
CHANGELOG.md         l'historique des versions publiées
CONTRIBUTING.md      comment proposer une correction
LICENSE              licence MIT du code
LICENSE-docs         licence CC BY 4.0 des textes
docs/STRUCTURE.md    comment les niveaux suivants s'ajouteront
programme/           le programme, les patterns, les cas réels, le labo, les sources
niveau-0/            le cours du niveau 0, chapitre par chapitre
  conception/        la méthode de conception (C-1 à C-10) et ses modèles
  fondations-nestjs/ le cours NestJS, les exercices et le projet de synthèse
atlas-core/          le code du fil rouge (NestJS + PostgreSQL)
scripts/             outils de vérification (liens Markdown)
.github/workflows/   la CI (lint, typecheck, tests, build, image, compose, liens)
```

## Soutenir Atlas

Atlas est gratuit et le restera. Pour nous aider à continuer :

- ⭐ **mets une étoile au dépôt** (bouton **Star** en haut à droite) ;
- partage-le à un développeur qui veut progresser en architecture backend ;
- signale une erreur ou propose une mesure reproductible (voir [Contribuer](CONTRIBUTING.md)).

## Contribuer

Les corrections, les questions et les mesures reproductibles sont bienvenues.
Lis [CONTRIBUTING.md](CONTRIBUTING.md) avant d'ouvrir une proposition.

## Licence

- Le **code** est sous licence MIT : voir [LICENSE](LICENSE).
- Les **textes** sont sous licence Creative Commons Attribution 4.0
  International (CC BY 4.0) : voir [LICENSE-docs](LICENSE-docs).
