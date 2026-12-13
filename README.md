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

> **Tu débutes et tu veux juste commencer ?** Ouvre [PARCOURS.md](PARCOURS.md).
> Il donne la première étape et le fichier exact à ouvrir. Si tu ne sais pas
> quoi installer, lis d'abord
> [docs/AVANT-DE-COMMENCER.md](docs/AVANT-DE-COMMENCER.md).

Le dépôt est écrit en français pour de jeunes développeurs qui savent déjà
programmer et qui veulent devenir seniors en architecture backend.

## Les niveaux

| Niveau | Contenu | Statut |
|---|---|---|
| **N0** | Fondations NestJS, PostgreSQL, auth, tests, observabilité, déploiement, première mesure | **publié** |
| **N1** | La suite du fil rouge `atlas-core` : la même application, onze étapes mesurées (0 à 10) | **en préparation** |
| **N2** | Capstones inspirés de systèmes réels (e-commerce, VTC, streaming, chat, paiements, recherche…) | **à venir** |
| **N3** | Synthèse à très grande échelle : SLO, coût, sécurité, game day | **à venir** |
| **N4** | Transmission : un site d'apprentissage construit sur les dépôts | **à venir** |

Chaque niveau est publié quand ses preuves tiennent : le code compile, les
tests passent, et chaque affirmation chiffrée est datée et reproductible.

## Le niveau 0 en cinq blocs

| Bloc | Chemin | Fichier à ouvrir | Difficulté | Volume `.md` | Rôle |
|---|---|---|---|---:|---|
| Fil rouge | [niveau-0/fil-rouge/](niveau-0/fil-rouge) | [GUIDE.md](niveau-0/fil-rouge/GUIDE.md) | lourde | environ 10 000 mots | six chapitres qui construisent et mesurent `atlas-core` |
| Cours NestJS | [niveau-0/nestjs/](niveau-0/nestjs/README.md) | [README.md](niveau-0/nestjs/README.md) | légère à moyenne | environ 275 000 mots | cours progressif A01 à C02 |
| Conception | [niveau-0/conception/](niveau-0/conception/README.md) | [GUIDE.md](niveau-0/conception/GUIDE.md) | légère | environ 81 000 mots | dix fiches et dix modèles |
| Exercices | [niveau-0/exercices/](niveau-0/exercices/README.md) | [GUIDE.md](niveau-0/exercices/GUIDE.md) | légère | environ 47 000 mots | dix exercices de conception chronométrés |
| Projet 01 | [niveau-0/projet-01/](niveau-0/projet-01/README.md) | [GUIDE.md](niveau-0/projet-01/GUIDE.md) | moyenne | environ 10 000 mots | premier projet complet |

La **difficulté** parle de la machine, pas du niveau intellectuel : **légère** =
Node seul ou lecture seule ; **moyenne** = base de données ou Docker ; **lourde**
= machine puissante ou mesures de charge.

Ouvre toujours le **fichier à ouvrir** : c'est le point d'entrée unique du bloc,
et il te dit quoi lire ensuite, dans l'ordre. Une partie lourde demande plus que
Node (PostgreSQL, Docker, ou 4 cœurs et 8 Go) ; l'alternative est GitHub
Codespaces. Le détail est dans [PARCOURS.md](PARCOURS.md) et
[docs/AVANT-DE-COMMENCER.md](docs/AVANT-DE-COMMENCER.md).

Le niveau 0 fait environ **425 000 mots** : les six chapitres du fil rouge
représentent environ 2,4 % du total. Le cours NestJS, la conception, les
exercices et le projet 01 forment l'essentiel du travail.

Le même cas « Prêt de matériel » sert de modèle de conception
([conception/10](niveau-0/conception/10-dossier-de-conception-complet.md)) puis
de projet d'implémentation (B01 à B12). Le raccourcisseur d'URL revient trois
fois, avec trois buts : [exercice 01](niveau-0/exercices/01-raccourcisseur-url.md)
(conception chronométrée), [projet-01](niveau-0/projet-01/README.md) (livraison
simple en SQL direct) et [C02](niveau-0/nestjs/C02-revision-raccourcisseur/README.md)
(révision avancée avec TypeORM, auth et Docker).

## Par où commencer

Le parcours officiel est [PARCOURS.md](PARCOURS.md). C'est **le seul ordre de
lecture** ; les README des blocs disent seulement à quelle étape ils se
trouvent. Chaque étape indique le **fichier exact à ouvrir**. En haut de chaque
fichier, tu vois « Tu es ici : étape X sur 47 » ; en bas, le lien vers l'étape
suivante.

Avant d'installer quoi que ce soit, lis
[docs/AVANT-DE-COMMENCER.md](docs/AVANT-DE-COMMENCER.md) : il dit quoi installer
par bloc, quelle machine choisir, et comment récupérer seulement le dossier en
cours.

Il donne un parcours linéaire pour un débutant NestJS — A01 à A05, puis la
conception 01 à 10, les exercices 01 à 10, B01 à B12, C01/C02, `projet-01`, et
enfin les chapitres 01 à 06 du fil rouge avec `atlas-core` — et des raccourcis
explicites pour les profils plus avancés. Chaque raccourci dit ce qui est sauté
et ce qui reste obligatoire.

Le programme complet décrit la carte des niveaux et des capstones :
[programme/PROGRAMME.md](programme/PROGRAMME.md). Il ne remplace pas l'ordre de
lecture.

Le programme s'appuie aussi sur :

- [programme/CATALOGUE.md](programme/CATALOGUE.md) — les patterns d'architecture ;
- [programme/CAS-REELS.md](programme/CAS-REELS.md) — les cas d'entreprises réelles ;
- [programme/LABO.md](programme/LABO.md) — la boîte à outils pour simuler et mesurer ;
- [programme/SOURCES.md](programme/SOURCES.md) — les sources vérifiées ;
- [programme/METHODE.md](programme/METHODE.md) — la méthode d'apprentissage.

Pour comprendre comment les niveaux suivants s'ajouteront, lis
[docs/STRUCTURE.md](docs/STRUCTURE.md). Pour la procédure de publication, avec
les commandes de contrôle, lis [docs/PUBLIER-UN-NIVEAU.md](docs/PUBLIER-UN-NIVEAU.md).

## Prérequis

Deux versions de Node coexistent, une par partie. Ne les mélange pas.

| Partie | Node | Autres prérequis |
|---|---|---|
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm |
| `niveau-0/conception/` et `niveau-0/exercices/` | aucun | lecture seule |
| `niveau-0/projet-01/` | 24.22.1, aligné sur `atlas-core` | npm ; PGlite pour les tests |
| `niveau-0/fil-rouge/` et `atlas-core/` | 24.22.1 ; minimum 24.7 | PostgreSQL 18, Docker optionnel, k6 optionnel |

Le cours NestJS et le fil rouge n'ont pas le même socle : les chapitres A/B/C
sont testés avec Node 26, tandis qu'`atlas-core` et `projet-01` utilisent
Node 24. Le tableau complet est aussi dans [PARCOURS.md](PARCOURS.md).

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
README.md              cette page
PARCOURS.md            le seul ordre de lecture, débutant et profils avancés
CHANGELOG.md           l'historique des versions publiées
CONTRIBUTING.md        comment proposer une correction
LICENSE                licence MIT du code
LICENSE-docs           licence CC BY 4.0 des textes
docs/STRUCTURE.md      comment les niveaux suivants s'ajouteront
docs/PUBLIER-UN-NIVEAU.md  la checklist de publication d'un niveau, FR puis EN
docs/AVANT-DE-COMMENCER.md  quoi installer, quelle machine, comment récupérer le projet
programme/             le programme, les patterns, les cas réels, le labo, les sources
niveau-0/              le niveau 0, en cinq blocs
  fil-rouge/           six chapitres qui construisent et mesurent atlas-core
  nestjs/              le cours NestJS progressif A01 à C02
  conception/          dix fiches de conception (01 à 10) et leurs modèles
  exercices/           dix exercices de conception chronométrés
  projet-01/           le premier projet complet, un raccourcisseur d'URL
niveau-1/              le niveau 1, en préparation
atlas-core/            le code du fil rouge (NestJS + PostgreSQL)
scripts/               outils de vérification (liens Markdown, découverte des chapitres)
.github/workflows/     la CI (atlas-core, chapitres, projet-01 et liens)
```

Le niveau 0 est le plus gros bloc de texte du dépôt : environ 425 000 mots. Les
six chapitres visibles du fil rouge représentent environ 2,4 % de ces mots ; le cours
NestJS, la conception, les exercices et le projet complètent le niveau.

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
