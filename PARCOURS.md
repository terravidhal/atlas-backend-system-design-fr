# Par où commencer

Ce fichier est **la seule source d'ordre de lecture**. Les README de chaque
bloc disent seulement à quelle étape ils se trouvent ; ils ne proposent pas un
autre parcours.

## Comment utiliser ce dépôt

1. Lis cette page en entier, une fois.
2. Pour un débutant, suis le tableau « Tous les fichiers, dans l'ordre » : c'est
   la liste complète, ligne par ligne. Les autres tableaux montrent le même
   ordre, groupé par bloc.
3. Dans chaque dossier, ouvre **le fichier indiqué** dans la colonne
   « Fichier à ouvrir ». Ne devine pas : le chemin exact est donné.
4. Suis ce fichier jusqu'au bout. En haut, tu vois « Tu es ici : étape X sur
   47 ». En bas, tu trouves « Étape suivante » et « Étape précédente ».
5. Parfois, le lien passe d'abord par un court `GUIDE.md` de bloc. C'est la
   porte d'entrée du bloc, pas une étape de plus : il porte le même numéro que
   la première fiche, puis il t'y mène. Continue, tu n'es pas perdu.
6. Passe à l'étape suivante seulement quand la checklist de fin est cochée (ou,
   pour un exercice, quand la grille d'auto-évaluation est remplie).
7. Si tu ne sais pas quoi installer, ou si tu es perdu, lis
   [docs/AVANT-DE-COMMENCER.md](docs/AVANT-DE-COMMENCER.md).
8. Les étapes de lecture (conception, exercices) ne demandent aucune
   installation. Le code commence à l'étape 1.

> **Règle simple.** Un dossier peut contenir beaucoup de fichiers. Tu n'as pas
> à tous les ouvrir. Ouvre le fichier indiqué, puis suis les liens qu'il donne.

La **difficulté** indiquée ici parle de la machine, pas du niveau intellectuel :
**légère** = Node seul ou lecture seule ; **moyenne** = base de données ou
Docker ; **lourde** = machine puissante ou mesures de charge.

## Le niveau 0 contient cinq blocs

| Bloc | Chemin | Point d'entrée (fichier à ouvrir) | Difficulté | Rôle | Volume `.md` |
|---|---|---|---|---|---|
| Fil rouge | `niveau-0/fil-rouge/` | [GUIDE.md](niveau-0/fil-rouge/GUIDE.md) | lourde | six chapitres qui construisent et mesurent `atlas-core` | environ 10 000 mots |
| Cours NestJS | `niveau-0/nestjs/` | [README.md](niveau-0/nestjs/README.md) | légère à moyenne | cours progressif A01 à C02 | environ 275 000 mots |
| Conception | `niveau-0/conception/` | [GUIDE.md](niveau-0/conception/GUIDE.md) | légère | dix fiches et dix modèles, de l'étude préalable au dossier complet | environ 81 000 mots |
| Exercices | `niveau-0/exercices/` | [GUIDE.md](niveau-0/exercices/GUIDE.md) | légère | dix exercices de conception chronométrés | environ 47 000 mots |
| Projet 01 | `niveau-0/projet-01/` | [GUIDE.md](niveau-0/projet-01/GUIDE.md) | moyenne | premier projet complet : conception et API d'un raccourcisseur d'URL | environ 10 000 mots |

Le niveau 0 fait environ **425 000 mots** : ce n'est pas un « socle minimum » de
10 000 mots, c'est le plus gros bloc de texte du dépôt. Les six chapitres du fil
rouge sont la partie visible, pas la totalité du travail.

**Numérotation** : les chapitres NestJS sont `A01`…`A05`, `B01`…`B12`,
`C01`/`C02`. Les fiches de conception sont `01`…`10`, sans préfixe : elles ne
collisionnent donc pas avec les chapitres `C01`/`C02`.

## Parcours débutant NestJS

Si tu sais programmer mais que tu débutes avec NestJS, suis ce parcours dans
l'ordre.

| Étape | Contenu | Fichier à ouvrir | Difficulté | Prérequis |
|---:|---|---|---|---|
| 1 | Projet A « Carnet » | [A01 — Premier contrôleur](niveau-0/nestjs/A01-premier-controleur/GUIDE.md) | légère | Node 26.14 recommandé, un peu de TypeScript |
| 2 | Concevoir avant de coder | [Guide du bloc Conception](niveau-0/conception/GUIDE.md) | légère | A01 à A05 |
| 3 | S'entraîner à concevoir | [Guide du bloc Exercices](niveau-0/exercices/GUIDE.md) | légère | conception 01 à 10 |
| 4 | Projet B « Prêt de matériel » | [B01 — Concevoir le projet](niveau-0/nestjs/B01-conception/GUIDE.md) | moyenne | A01 à A05, conception |
| 5 | TypeScript et révision | [C01 — TypeScript](niveau-0/nestjs/C01-typescript-pour-nestjs/GUIDE.md) | légère puis moyenne | B01 à B12 ; pour C02, lire la conception de `projet-01` |
| 6 | Premier projet complet | [Guide du projet 01](niveau-0/projet-01/GUIDE.md) | moyenne | C02, ou au minimum B01 à B12 |
| 7 | Fil rouge et mesure | [Guide du bloc Fil rouge](niveau-0/fil-rouge/GUIDE.md) | lourde | Node 24.22.1, PostgreSQL 18 |

## Niveau 1, en préparation

Le niveau 1 poursuit le fil rouge `atlas-core/`. Tant qu'il n'est pas publié,
ses étapes ne modifient pas le parcours linéaire de 47 étapes ci-dessous. Les
résultats déjà mesurés sont dans :

- [niveau-1/README.md](niveau-1/README.md) — cadre, porte de sortie et tableau
  des étapes ;
- [01 — Load balancer et service sans état](niveau-1/01-load-balancer-et-service-sans-etat.md)
  — résultats mesurés des health checks trop strict (E1) et trop laxiste
  (E2, prouvé le 23 décembre 2026), et essai de proxy saturé (E3, mesuré le
  24 décembre 2026, non prouvé) ;
- [Mesures du niveau 1](niveau-1/mesures.md) — résumé des campagnes.

## Tous les fichiers, dans l'ordre

Ce tableau donne **chaque fichier à ouvrir**, dans l'ordre officiel. C'est la
carte complète du parcours.

| N° | Étape | Fichier à ouvrir | Difficulté |
|---:|---:|---|---|
| 1 | 1 | [A01 — Installer NestJS et écrire un premier contrôleur](niveau-0/nestjs/A01-premier-controleur/GUIDE.md) | légère |
| 2 | 1 | [A02 — Routes, paramètres et corps de requête](niveau-0/nestjs/A02-routes-parametres-corps/GUIDE.md) | légère |
| 3 | 1 | [A03 — Validation avec DTO et pipes](niveau-0/nestjs/A03-validation-dto-pipes/GUIDE.md) | légère |
| 4 | 1 | [A04 — Services, dépôt et injection de dépendances](niveau-0/nestjs/A04-services-depot-injection/GUIDE.md) | légère |
| 5 | 1 | [A05 — Modules : découper notes et étiquettes](niveau-0/nestjs/A05-modules-decoupage/GUIDE.md) | légère |
| 6 | 2 | [01 — Étude préalable](niveau-0/conception/01-etude-prealable.md) | légère |
| 7 | 2 | [02 — Cahier des charges](niveau-0/conception/02-cahier-des-charges.md) | légère |
| 8 | 2 | [03 — Merise](niveau-0/conception/03-merise.md) | légère |
| 9 | 2 | [04 — UML et C4](niveau-0/conception/04-uml-c4.md) | légère |
| 10 | 2 | [05 — DDD et event storming](niveau-0/conception/05-ddd-event-storming.md) | légère |
| 11 | 2 | [06 — Choisir sa base](niveau-0/conception/06-choisir-sa-base.md) | légère |
| 12 | 2 | [07 — Sécurité dès la conception](niveau-0/conception/07-securite-des-la-conception.md) | légère |
| 13 | 2 | [08 — Architecture et hébergement](niveau-0/conception/08-architecture-hebergement.md) | légère |
| 14 | 2 | [09 — Organisation et tests](niveau-0/conception/09-organisation-tests.md) | légère |
| 15 | 2 | [10 — Dossier de conception complet](niveau-0/conception/10-dossier-de-conception-complet.md) | légère |
| 16 | 3 | [01 — Raccourcisseur d'URL](niveau-0/exercices/01-raccourcisseur-url.md) | légère |
| 17 | 3 | [02 — Limiteur de requêtes](niveau-0/exercices/02-limiteur-requetes.md) | légère |
| 18 | 3 | [03 — Cache distribué](niveau-0/exercices/03-cache-distribue.md) | légère |
| 19 | 3 | [04 — Système de connexion](niveau-0/exercices/04-systeme-connexion.md) | légère |
| 20 | 3 | [05 — Service de notifications](niveau-0/exercices/05-service-notifications.md) | légère |
| 21 | 3 | [06 — File de tâches planifiées](niveau-0/exercices/06-file-taches-planifiees.md) | légère |
| 22 | 3 | [07 — Paiement](niveau-0/exercices/07-paiement.md) | légère |
| 23 | 3 | [08 — Recherche et autocomplétion](niveau-0/exercices/08-recherche-autocompletion.md) | légère |
| 24 | 3 | [09 — Fil d'actualité](niveau-0/exercices/09-fil-actualite.md) | légère |
| 25 | 3 | [10 — Réservation et billetterie](niveau-0/exercices/10-reservation-billetterie.md) | légère |
| 26 | 4 | [B01 — Concevoir le projet « Prêt de matériel »](niveau-0/nestjs/B01-conception/GUIDE.md) | légère |
| 27 | 4 | [B02 — Base de données, ORM et migrations](niveau-0/nestjs/B02-base-de-donnees-orm/GUIDE.md) | moyenne |
| 28 | 4 | [B03 — Comptes utilisateurs, validation et hachage](niveau-0/nestjs/B03-utilisateurs/GUIDE.md) | moyenne |
| 29 | 4 | [B04 — Réponses, sérialisation et erreurs](niveau-0/nestjs/B04-reponses-serialisation/GUIDE.md) | moyenne |
| 30 | 4 | [B05 — Authentification de zéro](niveau-0/nestjs/B05-authentification/GUIDE.md) | moyenne |
| 31 | 4 | [B06 — Tests unitaires approfondis](niveau-0/nestjs/B06-tests-unitaires/GUIDE.md) | moyenne |
| 32 | 4 | [B07 — Tests d'intégration avec une vraie base](niveau-0/nestjs/B07-tests-integration/GUIDE.md) | moyenne |
| 33 | 4 | [B08 — Configuration par environnement](niveau-0/nestjs/B08-configuration/GUIDE.md) | moyenne |
| 34 | 4 | [B09 — Relations entre entités](niveau-0/nestjs/B09-relations/GUIDE.md) | moyenne |
| 35 | 4 | [B10 — Droits : admin et utilisateur](niveau-0/nestjs/B10-droits/GUIDE.md) | moyenne |
| 36 | 4 | [B11 — Requêtes avancées](niveau-0/nestjs/B11-requetes-avancees/GUIDE.md) | moyenne |
| 37 | 4 | [B12 — Mise en production](niveau-0/nestjs/B12-mise-en-production/GUIDE.md) | moyenne |
| 38 | 5 | [C01 — TypeScript utile pour NestJS](niveau-0/nestjs/C01-typescript-pour-nestjs/GUIDE.md) | légère |
| 39 | 5 | [C02 — Révision finale : le raccourcisseur d'URL](niveau-0/nestjs/C02-revision-raccourcisseur/GUIDE.md) | moyenne |
| 40 | 6 | [Guide du projet 01](niveau-0/projet-01/GUIDE.md) | moyenne |
| 41 | 7 | [01 — Fondations : le squelette d'`atlas-core`](niveau-0/fil-rouge/01-fondations-nestjs.md) | moyenne |
| 42 | 7 | [02 — Observabilité et première baseline](niveau-0/fil-rouge/02-observabilite-et-premiere-baseline.md) | lourde |
| 43 | 7 | [03 — Mesurer par paliers et chercher le genou](niveau-0/fil-rouge/03-mesurer-par-paliers.md) | lourde |
| 44 | 7 | [04 — Authentification, sessions et isolation multi-tenant](niveau-0/fil-rouge/04-auth-et-isolation.md) | lourde |
| 45 | 7 | [05 — Contrat, CI et déploiement vérifié](niveau-0/fil-rouge/05-contrat-ci-deploiement.md) | lourde |
| 46 | 7 | [06 — La mesure conteneurisée : le trou refermé](niveau-0/fil-rouge/06-mesure-conteneurisee.md) | lourde |
| 47 | 7 | [atlas-core — le code à lancer et à mesurer](atlas-core/README.md) | lourde |

## Avant une partie lourde

Certaines étapes demandent plus que Node. Elles sont annoncées ici, et aussi en
haut du fichier concerné.

| Moment | Ce qu'il faut | Alternative si la machine est faible |
|---|---|---|
| B02, première base de données | PostgreSQL 18, ou Docker, ou le PostgreSQL embarqué du chapitre | GitHub Codespaces |
| B12 et C02, Docker | Docker et environ 4 Go de mémoire libre | GitHub Codespaces, ou lire sans exécuter Docker |
| Fil rouge, chapitres 02 à 06 | 4 cœurs et 8 Go conseillés pour mesurer | GitHub Codespaces 4 cœurs, ou lire sans mesurer |

Le détail des installations et des limites de Codespaces est dans
[docs/AVANT-DE-COMMENCER.md](docs/AVANT-DE-COMMENCER.md).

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
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm ; PostgreSQL 18 à partir de B02 |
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
- Chaque fichier affiche « Tu es ici : étape X sur 47 » et, en bas, un lien vers
  l'étape suivante et l'étape précédente.
- Les raccourcis sont **explicites** : ils disent ce qui est sauté et ce qui
  reste obligatoire.
- Aucun README de bloc ne propose un autre ordre. Il dit seulement : « ce bloc
  est l'étape N du parcours ; voir `PARCOURS.md` ».

Pour la carte complète des niveaux et des capstones, lis ensuite
[programme/PROGRAMME.md](programme/PROGRAMME.md).
