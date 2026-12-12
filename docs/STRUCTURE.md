# Structure du dépôt et ajout des niveaux

Ce dépôt grandit **niveau par niveau**. Le niveau 0 est publié ; le niveau 1 est
en cours. Les niveaux suivants s'ajouteront sans réécrire l'histoire : un
dossier `niveau-N/` et un tag annoté `vN` apparaissent au moment de la
publication, pas avant.

## Arborescence actuelle

```text
.
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE              # code : MIT
├── LICENSE-docs         # textes : CC BY 4.0
├── .github/workflows/   # CI : lint, typecheck, tests, build, image, compose, liens
├── scripts/             # outils de vérification (liens Markdown)
├── docs/
│   └── STRUCTURE.md     # ce fichier
├── programme/           # le programme complet, stable entre les niveaux
│   ├── PROGRAMME.md
│   ├── CATALOGUE.md
│   ├── CAS-REELS.md
│   ├── LABO.md
│   ├── SOURCES.md
│   └── METHODE.md
├── niveau-0/
│   ├── README.md
│   ├── 01-...md ... 06-...md   # les six chapitres du niveau 0
│   ├── conception/            # la méthode de conception C-1 à C-10 et ses modèles
│   └── fondations-nestjs/     # le cours NestJS, les exercices, le projet de synthèse
│       ├── nestjs-de-zero/    # chapitres A1–A5, B1–B12, C1–C2
│       ├── exercices/         # dix exercices de system design
│       └── projet-01/         # capstone : raccourcisseur d'URL
└── atlas-core/          # le fil rouge NestJS + PostgreSQL
    ├── src/             # le code de l'API (auth, users, workspaces, tasks, …)
    ├── test/            # unitaires, intégration, bout en bout, contrat
    ├── migrations/      # migrations réversibles
    ├── load/            # scénarios de charge (k6 et lanceurs Node)
    └── docs/            # architecture, modèle de données, sécurité, runbook
```

## Le principe : un dossier par niveau

Chaque niveau publié reçoit son propre dossier :

```text
niveau-0/   N0 — fondations et mesure
niveau-1/   N1 — le fil rouge, dix étapes mesurées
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

## Tags Git

Chaque niveau publié reçoit un tag de version :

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

## Ajouter un niveau, pas à pas

1. Vérifier la **porte de sortie** du niveau dans `programme/PROGRAMME.md`.
2. Ajouter les chapitres dans `niveau-N/`.
3. Mettre à jour le tableau des niveaux dans `README.md`.
4. Résumer les mesures dans `niveau-N/mesures.md` (machine, charge, date,
   résultats, décision). Ne pas publier les journaux bruts.
5. Vérifier que le code compile et que les tests passent.
6. Créer le tag annoté `vN` sur le commit de publication.

## Règles de publication

- Les textes tutoient le lecteur et expliquent le **pourquoi** de chaque
  brique.
- Aucune donnée personnelle, aucun secret, aucun jeton, aucune adresse réelle.
- Les identifiants de test locaux vivent uniquement dans `.env.example`.
- Les mesures sont résumées avec leur contexte : machine, charge, date,
  versions, résultats. Les journaux bruts restent hors du dépôt.
- Pas de lien interne de type ancre (`#...`) : on lie le fichier complet.
- Le code est sous MIT ; les textes sont sous CC BY 4.0.
