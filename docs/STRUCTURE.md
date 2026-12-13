# Structure du dépôt et ajout des niveaux

Ce dépôt grandit **niveau par niveau**. Le niveau 0 est publié ; le niveau 1 est
en préparation. Les niveaux suivants s'ajouteront sans réécrire l'histoire : un
dossier `niveau-N/` et un tag annoté `vN` apparaissent au moment de la
publication, pas avant.

## Arborescence actuelle

```text
.
├── README.md
├── PARCOURS.md                    # le seul ordre de lecture
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                        # code : MIT
├── LICENSE-docs                   # textes : CC BY 4.0
├── .github/workflows/
│   └── ci.yml                     # atlas-core, chapitres et projet-01
├── scripts/
│   ├── check-links.mjs            # vérification des liens Markdown
│   ├── verifier-parcours.mjs      # vérification de l'ordre de PARCOURS.md
│   └── lister-chapitres.mjs       # découverte des chapitres
├── docs/
│   ├── PUBLIER-UN-NIVEAU.md       # checklist de publication d'un niveau
│   └── STRUCTURE.md               # ce fichier
├── programme/                     # le programme complet, stable entre les niveaux
│   ├── PROGRAMME.md
│   ├── CATALOGUE.md
│   ├── CAS-REELS.md
│   ├── LABO.md
│   ├── SOURCES.md
│   └── METHODE.md
├── niveau-0/
│   ├── README.md
│   ├── fil-rouge/                 # six chapitres 01 à 06
│   ├── nestjs/                    # cours A01 à C02
│   │   ├── A01-… à A05-…
│   │   ├── B01-… à B12-…
│   │   ├── C01-… et C02-…
│   │   └── modele-depot/
│   ├── conception/                # dix fiches 01 à 10 et leurs modèles
│   ├── exercices/                 # dix exercices 01 à 10
│   └── projet-01/                 # premier projet complet
├── niveau-1/                      # en préparation
│   ├── README.md                  # objectif, onze étapes, porte de sortie
│   └── 00-etape-0-une-seule-machine.md
└── atlas-core/                    # le fil rouge NestJS + PostgreSQL
    ├── src/
    ├── test/
    ├── migrations/
    ├── load/
    ├── docs/
    └── mesures/
```

## Trois règles de structure

1. **Numérotation unique et triable.** Les chapitres utilisent `A01`…`A05`,
   `B01`…`B12`, `C01`/`C02`. Les fiches de conception utilisent `01`…`10` sans
   préfixe `C-` : un tri alphabétique donne donc le bon ordre et aucun nom ne
   collisionne avec les chapitres `C01`/`C02`.
2. **Un seul ordre de lecture.** [PARCOURS.md](../PARCOURS.md) est la seule
   source d'ordre. Les README des blocs y renvoient et ne racontent pas un autre
   parcours.
3. **Une seule CI réellement exécutée.** Seul
   `.github/workflows/ci.yml` tourne sur GitHub. Les fichiers `ci-locale.yml`
   présents dans les chapitres sont des exemples locaux.

## Ce qui est publié aujourd'hui

Le niveau 0 est complet : cinq blocs pour environ **425 000 mots**, dont les six
chapitres du fil rouge ne représentent qu’environ 2,4 %.

| Bloc | Chemin | Volume `.md` | Rôle |
|---|---|---:|---|
| Fil rouge | `niveau-0/fil-rouge/` | environ 10 000 mots | six chapitres qui mesurent `atlas-core` |
| Cours NestJS | `niveau-0/nestjs/` | environ 275 000 mots | cours progressif A01 à C02 |
| Conception | `niveau-0/conception/` | environ 81 000 mots | dix fiches et dix modèles |
| Exercices | `niveau-0/exercices/` | environ 47 000 mots | dix exercices de conception |
| Projet 01 | `niveau-0/projet-01/` | environ 10 000 mots | premier projet complet |

Le niveau 1 est **en préparation** : il compte **onze étapes, de 0 à 10**. Seule
l'étape 0 possède un document publié (`niveau-1/00-etape-0-une-seule-machine.md`) ;
les étapes 1 à 10 sont annoncées, pas publiées.

## Prérequis par partie

Deux versions de Node coexistent. Ne les mélange pas.

| Partie | Node | Autres prérequis |
|---|---|---|
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm |
| `niveau-0/conception/` et `niveau-0/exercices/` | aucun | lecture seule |
| `niveau-0/projet-01/` | 24.22.1, aligné sur `atlas-core` | npm ; PGlite pour les tests |
| `niveau-0/fil-rouge/` et `atlas-core/` | 24.22.1 ; minimum 24.7 | PostgreSQL 18, Docker optionnel, k6 optionnel |

## Le principe : un dossier par niveau

Chaque niveau publié reçoit son propre dossier :

```text
niveau-0/   N0 — fondations et mesure
niveau-1/   N1 — la suite du fil rouge, onze étapes mesurées (0 à 10)
niveau-2/   N2 — les capstones
niveau-3/   N3 — synthèse à très grande échelle
niveau-4/   N4 — transmission
```

Un dossier de niveau contient :

- un `README.md` qui explique l'objectif, la porte de sortie et le résumé des
  mesures ;
- des chapitres numérotés (`01-...`, `02-...`, …) écrits pour être lus dans
  l'ordre ;
- éventuellement un `mesures.md` qui résume les campagnes chiffrées.

Le **programme** (`programme/`) reste global : il décrit tous les niveaux et ne
change pas quand un niveau est publié. Les chapitres d'un niveau renvoient au
programme pour la théorie et à `atlas-core/` pour le code.

## Le code reste unique

`atlas-core/` est le **fil rouge**. On ne duplique pas le code dans chaque
dossier de niveau. Une brique ajoutée pour un niveau modifie le même dépôt
`atlas-core/`, avec ses tests et ses mesures. Les chapitres décrivent l'état du
code au moment où le niveau est publié.

Quand un niveau est en cours, le code peut déjà contenir des briques du niveau
suivant. Les chapitres publiés ne racontent que ce qui est **prouvé** à leur
niveau ; le reste est annoncé comme « en cours ».

## CI

- `.github/workflows/ci.yml` contient tous les jobs exécutés par GitHub.
- Le job `verify` teste `atlas-core` : lint, typecheck, contrat OpenAPI, tests
  unitaires, d'intégration, de bout en bout et de contrat, build, image et
  compose.
- Le job `decouvrir-chapitres` liste les dossiers avec
  `node scripts/lister-chapitres.mjs niveau-0/nestjs`. Le job matrice
  `chapitres` reprend cette liste et lance, dans chaque dossier, `npm ci`,
  `npm run lint`, `npm run typecheck`, `npm test` et `npm run build`. Pour
  chaque chapitre, Node est lu dans son propre `.node-version`.
- Le job `projet-01` teste `niveau-0/projet-01/api` avec Node 24.22.1.
- Les fichiers `ci-locale.yml` d'un chapitre ne sont pas exécutés par GitHub :
  ils servent de modèle quand on publie un chapitre seul.

## Tags Git

Le seul tag existant est `v0`. Les tags `v1` à `v4` sont prévus ; ils ne sont
pas créés par cette restructuration.

| Tag | Signification |
|---|---|
| `v0` | Niveau 0 publié (fondations et première mesure) |
| `v1` | Niveau 1 publié (fil rouge complet) |
| `v2` | Niveau 2 publié (capstones) |
| `v3` | Niveau 3 publié (synthèse) |
| `v4` | Niveau 4 publié (transmission) |

Les tags sont **annotés** et pointent sur le commit qui publie le niveau. Ils
permettent à un lecteur de retrouver l'état exact du code et des textes décrit
par un chapitre.

## Intégrer un niveau ou une étape depuis le dépôt de travail

Tout ce qui vient du dépôt de travail privé — un niveau, une étape, un chapitre
ou un exemple — suit **exactement** la structure publique décrite ici. Un
document qui arrive du privé ne garde ni son ancien chemin, ni son ancienne
numérotation, ni ses notes internes. Au moment de l'intégration, on le range
comme s'il avait toujours été écrit pour ce dépôt.

### Un dossier par niveau ou par étape

- Un niveau publié vit dans un dossier `niveau-N/` à la racine. On ne crée pas de
  dossier intermédiaire (`chapitres/`, `niveau-N/docs/…`).
- Dans un niveau, les chapitres sont des fichiers plats
  `NN-sujet-en-kebab-case.md`, ou des dossiers `NN-sujet/` quand le chapitre a
  des annexes. Pas de profondeur inutile.
- Le programme reste global dans `programme/` ; un niveau n'a pas son propre
  programme.
- Le code commun ne se duplique pas : il reste dans `atlas-core/` (voir plus
  bas).

### Numérotation et ordre d'affichage

- Les numéros de chapitre sont sur **deux chiffres**, à partir de `00` :
  `00-…`, `01-…`, … `09-…`, `10-…`. GitHub et `ls` trient les noms en ordre
  alphabétique (lexicographique) : sans zéro initial, `10` passerait avant `2`.
  Le zéro initial garantit que l'ordre affiché par GitHub est l'ordre de lecture.
- Les séries du cours gardent leur préfixe : `A01`…`A05`, `B01`…`B12`,
  `C01`/`C02`. Deux familles ne partagent jamais le même numéro.
- Les fiches de conception restent `01`…`10` sans préfixe `C-`, pour ne pas
  collisionner avec `C01`/`C02`.
- Le titre du fichier reprend le numéro (`01-fondations-nestjs.md`), et le
  `README` du niveau liste les mêmes numéros dans le même ordre.

### Le README de niveau

Chaque dossier `niveau-N/` contient un `README.md` qui répond à quatre questions,
dans cet ordre :

1. **Objectif** : ce que le lecteur sait faire à la fin, en une phrase.
2. **Porte de sortie** : les preuves qui autorisent à dire « niveau franchi »
   (code qui compile, tests qui passent, mesures datées et reproductibles).
3. **Étapes** : un tableau `N° | sujet | état`, avec le lien du document quand il
   existe et « à venir » sinon.
4. **Où est le code** : un lien vers `atlas-core/`, et rien de plus.

Le `README` ne raconte **pas** un autre parcours et ne recopie pas le programme.
Il dit seulement où se trouve le niveau dans l'ordre officiel.

### La place dans PARCOURS.md

- `PARCOURS.md` reste **la seule source d'ordre de lecture**. Quand un niveau
  s'ouvre, on ajoute son étape au parcours débutant et, si besoin, une ligne dans
  les raccourcis avancés.
- Les README de niveau, de bloc et de chapitre renvoient à `PARCOURS.md` ; ils ne
  décrivent pas un ordre parallèle.
- Si un niveau change l'ordre, on modifie `PARCOURS.md` d'abord, puis les README
  qui le citent. Jamais l'inverse.

### Les liens vers le programme et atlas-core

- Pour la **théorie** et la carte des niveaux : `programme/PROGRAMME.md`
  (et, au besoin, `programme/CATALOGUE.md`, `programme/CAS-REELS.md`,
  `programme/LABO.md`, `programme/SOURCES.md`, `programme/METHODE.md`). Les liens
  sont relatifs et partent du fichier qui les porte.
- Pour le **code** : `atlas-core/README.md` et les fichiers du dépôt. On ne
  recopie pas de code dans un chapitre ; on décrit l'état du code au moment de la
  publication.
- Un chapitre cite le programme pour la théorie et `atlas-core/` pour la preuve.
  Il ne duplique ni l'un ni l'autre.

### Ce qui ne part jamais dans le dépôt public

Ces éléments restent dans le dépôt de travail privé et ne sont **jamais** copiés
ici :

- les **bilans internes**, les plans de restructuration et les tableaux de
  correspondance ancien → nouveau chemin ;
- les **journaux bruts** de mesure et les exports non résumés ; on publie
  seulement le résumé (machine, charge, date, versions, résultats, décision) ;
- les **chemins de machine** (`/home/…`, `/Users/…`, `C:\…`) et les noms de
  répertoires de travail personnels ;
- les secrets, jetons, mots de passe et **adresses IP réelles** ;
- toute **ville** ou **pays** qui identifierait la machine de labo ;
- les notes adressées à l'auteur, les `TODO`, les brouillons de relecture ;
- les liens internes réduits à une ancre seule (`#…`) : on lie le fichier
  complet.

Les identifiants de test locaux vivent uniquement dans `.env.example`. Le code est
sous MIT ; les textes sous CC BY 4.0.

### La règle d'or

> Ce qui est intégré depuis le dépôt de travail suit **exactement** la nouvelle
> structure : même dossier, même numérotation, même `README` de niveau, même
> place dans `PARCOURS.md`, mêmes liens vers le programme et `atlas-core`.

On ne « porte » pas une ancienne arborescence. Si un document du privé ne rentre
pas dans ce cadre, on le range d'abord, on le renomme, puis on le publie.

La procédure complète, avec les commandes de contrôle, est décrite dans
[PUBLIER-UN-NIVEAU.md](PUBLIER-UN-NIVEAU.md).

## Ajouter un niveau, pas à pas

La checklist détaillée, avec les commandes de contrôle, est dans
[PUBLIER-UN-NIVEAU.md](PUBLIER-UN-NIVEAU.md). Les étapes ci-dessous en sont le
résumé.

1. Vérifier la **porte de sortie** du niveau dans
   [programme/PROGRAMME.md](../programme/PROGRAMME.md).
2. Ajouter les chapitres dans `niveau-N/`.
3. Mettre à jour le tableau des niveaux dans [README.md](../README.md).
4. Mettre à jour [PARCOURS.md](../PARCOURS.md) et le tableau des prérequis du
   README racine.
5. Résumer les mesures dans `niveau-N/mesures.md` (machine, charge, date,
   résultats, décision). Ne pas publier les journaux bruts.
6. Vérifier que le code compile et que les tests passent.
7. Créer le tag annoté `vN` sur le commit de publication.

## Règles de publication

- Les textes tutoient le lecteur et expliquent le **pourquoi** de chaque
  brique.
- Aucune donnée personnelle, aucun secret, aucun jeton, aucune adresse réelle.
- Les identifiants de test locaux vivent uniquement dans `.env.example`.
- Les mesures sont résumées avec leur contexte : machine, charge, date,
  versions, résultats. Les journaux bruts restent hors du dépôt.
- Pas de lien interne de type ancre (`#...`) : on lie le fichier complet.
- Le code est sous MIT ; les textes sont sous CC BY 4.0.
