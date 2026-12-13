# Par où commencer

Ce fichier est **la seule source d'ordre de lecture**. Les README de chaque
bloc disent seulement à quelle étape ils se trouvent ; ils ne proposent pas un
autre parcours.

Le niveau 0 contient cinq blocs :

| Bloc | Chemin | Rôle | Volume `.md` |
|---|---|---|---:|
| Fil rouge | `niveau-0/fil-rouge/` | six chapitres qui construisent et mesurent `atlas-core` | environ 10 000 mots |
| Cours NestJS | `niveau-0/nestjs/` | cours progressif A01 à C02 | environ 275 000 mots |
| Conception | `niveau-0/conception/` | dix fiches et dix modèles, de l'étude préalable au dossier complet | environ 81 000 mots |
| Exercices | `niveau-0/exercices/` | dix exercices de conception chronométrés | environ 47 000 mots |
| Projet 01 | `niveau-0/projet-01/` | premier projet complet : conception et API d'un raccourcisseur d'URL | environ 10 000 mots |

Le niveau 0 fait environ **425 000 mots** : ce n'est pas un « socle minimum » de
10 000 mots, c'est le plus gros bloc de texte du dépôt. Les six chapitres du fil
rouge sont la partie visible, pas la totalité du travail.

**Numérotation** : les chapitres NestJS sont `A01`…`A05`, `B01`…`B12`,
`C01`/`C02`. Les fiches de conception sont `01`…`10`, sans préfixe : elles ne
collisionnent donc pas avec les chapitres `C01`/`C02`.

## Parcours débutant NestJS

Si tu sais programmer mais que tu débutes avec NestJS, suis ce parcours dans
l'ordre.

| Étape | Contenu | Chemin | Prérequis |
|---:|---|---|---|
| 1 | Projet A « Carnet » | `niveau-0/nestjs/A01` à `A05` | Node 26.14 recommandé, un peu de TypeScript |
| 2 | Concevoir avant de coder | `niveau-0/conception/01` à `10` | A01 à A05 |
| 3 | S'entraîner à concevoir | `niveau-0/exercices/01` à `10` | conception 01 à 10 |
| 4 | Projet B « Prêt de matériel » | `niveau-0/nestjs/B01` à `B12` | A01 à A05, conception |
| 5 | TypeScript et révision | `niveau-0/nestjs/C01`, puis `C02` | B01 à B12 ; pour C02, lire la conception de `projet-01` |
| 6 | Premier projet complet | `niveau-0/projet-01/` | C02, ou au minimum B01 à B12 |
| 7 | Fil rouge et mesure | `niveau-0/fil-rouge/01` à `06`, puis `atlas-core/` | Node 24.22.1, PostgreSQL 18 |

### Point de vigilance sur C02 et `projet-01`

C02 est une révision qui part de la conception de `projet-01`. L'ordre officiel
la place avant la réalisation de `projet-01` : tu lis d'abord
`niveau-0/projet-01/README.md` et ses documents de conception, puis tu fais C02,
puis tu réalises l'API. Le README de C02 et celui de `projet-01` disent
« lire la conception », pas « avoir déjà codé le projet ».

Les exercices 01 à 10 citent parfois les chapitres B02, B04 et B05. Ce sont des
**lectures d'approfondissement**, pas des prérequis : tu peux faire les
exercices avant le projet B.

## Raccourcis explicites pour profils avancés

| Profil | Raccourci | Ce que tu sautes | Ce que tu ne sautes pas |
|---|---|---|---|
| Tu connais déjà NestJS | commence à `conception/01` | A01 à A05 | B01 à B12, fil rouge |
| Tu connais déjà la conception | commence à `B01` | la lecture linéaire de conception 01 à 10 | exercices 01 à 10, au moins en révision |
| Tu veux mesurer tout de suite | `fil-rouge/01` à `06` + `atlas-core/` | A/B/C et conception | lire `conception/10` comme exemple |
| Tu es faible en TypeScript | `C01` avant `B01` | rien d'autre | C01 reste un atelier, pas un prérequis de A |
| Tu prépares un entretien | `conception/01` à `10` + `exercices/01` à `10` | le code NestJS | la méthode et les calculs |
| Tu vises la production | B01 à B12 + `fil-rouge/05` et `06` + `atlas-core/` | « Carnet » si tu connais NestJS | tests, migrations, observabilité |

## Prérequis par partie

| Partie | Node | Autres prérequis |
|---|---|---|
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm |
| `niveau-0/conception/` et `niveau-0/exercices/` | aucun | lecture seule |
| `niveau-0/projet-01/` | 24.22.1, aligné sur `atlas-core` | npm ; PGlite pour les tests |
| `niveau-0/fil-rouge/` et `atlas-core/` | 24.22.1 ; minimum 24.7 | PostgreSQL 18, Docker optionnel, k6 optionnel |

## Trois projets, trois buts

| Projet | Où | But |
|---|---|---|
| « Carnet » | `niveau-0/nestjs/A01` à `A05` | apprendre NestJS sans base de données |
| « Prêt de matériel » | `niveau-0/nestjs/B01` à `B12` | apprendre le backend complet : base, auth, droits, tests |
| `atlas-core` | `niveau-0/fil-rouge/01` à `06` + `atlas-core/` | mesurer une API réelle et nommer les goulots |

Le même cas « Prêt de matériel » est aussi le dossier de conception complet de
`niveau-0/conception/10` : c'est un modèle avant d'être une implémentation.

Le raccourcisseur d'URL revient trois fois, avec trois rôles distincts :
l'[exercice 01](niveau-0/exercices/01-raccourcisseur-url.md) est une réponse de
conception chronométrée, [projet-01](niveau-0/projet-01/README.md) est la
livraison simple en SQL direct, et [C02](niveau-0/nestjs/C02-revision-raccourcisseur/README.md)
est la révision avancée avec TypeORM, authentification, droits et Docker.

## Règle de lecture

- Le parcours officiel est **linéaire** pour un débutant.
- Les raccourcis sont **explicites** : ils disent ce qui est sauté et ce qui
  reste obligatoire.
- Aucun README de bloc ne propose un autre ordre. Il dit seulement : « ce bloc
  est l'étape N du parcours ; voir `PARCOURS.md` ».

Pour la carte complète des niveaux et des capstones, lis ensuite
[programme/PROGRAMME.md](programme/PROGRAMME.md).
