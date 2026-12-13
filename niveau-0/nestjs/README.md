# NestJS de zéro — formation backend

<!-- parcours-nav:start -->
> **Tu es ici : étape 1 sur 47 du parcours.** Porte d'entrée du bloc Cours NestJS (étapes 1 à 5 et 26 à 39). L'étape 1 sur 47 est le chapitre A01, juste après.
> **Difficulté : légère à moyenne** — Node, puis base de données à partir de B02.
<!-- parcours-nav:end -->

> Formation progressive pour apprendre le backend avec NestJS, puis concevoir
> des systèmes qui tiennent la charge. Tout est original, en français, sous
> licence MIT, et construit uniquement à partir de la documentation officielle
> et de ressources libres.

## En une phrase

On part d'un premier contrôleur HTTP et on arrive à une API testée, sécurisée,
configurée par environnement et prête à être déployée. Chaque chapitre est un
dossier autonome : on entre dans le dossier, on lance, on lit, on code.

## Ce bloc dans le niveau 0

Ce dossier est le **cours NestJS** du niveau 0. Il se lit à l'étape 1, puis à
l'étape 4 et à l'étape 5 du parcours officiel : consulte
[PARCOURS.md](../../PARCOURS.md).

Les deux autres blocs pratiques sont séparés :

- [conception/](../conception/README.md) : la méthode de conception, à lire
  entre le projet A et le projet B ;
- [exercices/](../exercices/README.md) : dix exercices de conception, à faire
  après la méthode ;
- [projet-01/](../projet-01/README.md) : le premier projet complet, à réaliser
  après C02 ou après B01 à B12.

La CI à la racine du dépôt teste chaque chapitre dans un job matrice : Node lu
dans son `.node-version`, puis `npm ci`, `npm run lint`, `npm run typecheck`,
`npm test` et `npm run build`. Les fichiers `ci-locale.yml` présents dans les
chapitres sont des exemples locaux, pas des workflows GitHub.

## État

Le socle est en place (index, modèle de chapitre, modèle
de dépôt, versions figées, ADR sur l'ORM, CI). Les chapitres **A01** à **A05** sont
disponibles : le projet A « Carnet » est complet et vérifié depuis des dossiers
propres. Chaque chapitre se lance et se teste seul depuis son dossier.
Les chapitres **B01**, **B02**, **B03**, **B04**, **B05**, **B06**, **B07**, **B08**,
**B09**, **B10**, **B11** et **B12** ouvrent le projet B : B01 applique la méthode de
conception de `conception/10` et fournit un squelette NestJS vérifié ; B02
branche PostgreSQL, TypeORM, les migrations, un dépôt et un seed ; B03 ajoute la
création de compte, la validation des DTO, l'unicité de l'email et le hachage
Argon2id ; B04 installe l'enveloppe de réponse, la sérialisation qui retire le
hash, le format d'erreur RFC 9457 et la pagination ; B05 ajoute
l'authentification de zéro avec une session serveur, un cookie `HttpOnly`, une
garde NestJS, la déconnexion et la limitation des essais ; B06 approfondit les
tests unitaires avec des doublures, des cas limites et une couverture mesurée
par un seuil ; B07 ajoute les tests d'intégration avec une vraie base, des
migrations appliquées au démarrage, des données isolées par test, des fabriques
et des parcours complets ; B08 sort la configuration du code avec
`@nestjs/config`, des fichiers `.env` par environnement, un schéma de validation
qui empêche le démarrage si une variable manque et des secrets absents de Git ;
B09 ajoute les relations TypeORM un-à-plusieurs et plusieurs-à-plusieurs, une
migration pour la table de liaison, le chargement explicite sans `eager` et la
correction d'un problème N+1 mesuré ; B10 ajoute deux rôles (`utilisateur`,
`admin`), un décorateur `@Roles`, une garde de rôles, la vérification de
propriété d'un matériel, des refus `403` au format RFC 9457 et la liste des
comptes réservée aux administrateurs ; B11 ajoute la recherche, les filtres
combinables, le tri, la pagination après filtres, les statistiques agrégées en
SQL et des index justifiés par `EXPLAIN` ; B12 ajoute une image Docker
multi-étapes, un `docker compose` avec PostgreSQL, les migrations appliquées au
déploiement, une sonde de disponibilité `GET /sante/pret` et des logs sur la
sortie standard. Le bonus **C01** isole le TypeScript utile pour lire et écrire
ces chapitres : types et interfaces, génériques, décorateurs et métadonnées,
classes et injection, unions et narrowing, types utilitaires, mode strict, DTO
et `class-validator`. Tous ont des tests e2e ou d'intégration contre une vraie
base, sauf C01 qui se vérifie avec `tsc` strict et Vitest. Le bonus **C02** est
disponible : c'est l'exercice de révision complet à partir de `projet-01`, le
raccourcisseur d'URL, réécrit avec TypeORM, l'authentification, les droits, les
requêtes avancées, Docker et trois niveaux de tests.

## Pour qui

- Tu sais ouvrir un terminal, créer un dossier et lancer une commande.
- Tu as déjà vu un peu de JavaScript ou de TypeScript. Si ce n'est pas le cas,
  le bonus **C01** reprend le TypeScript utile pour NestJS.
- Tu veux apprendre le backend, pas le front-end. Tous les exercices se testent
  avec `curl`, Bruno, Postman, des tests unitaires ou des tests e2e.
- Tu disposes de 12 à 15 heures par semaine. La formation seule demande environ
  6 à 8 semaines ; prends le temps de refaire les exercices.

## Ce que tu vas savoir faire

À la fin du parcours :

- expliquer le cycle d'une requête dans NestJS ;
- écrire des routes, des DTO, des services et des modules propres ;
- modéliser une base PostgreSQL avec des migrations versionnées ;
- hacher un mot de passe, gérer une session ou un jeton, protéger une route ;
- écrire des tests unitaires, d'intégration et e2e ;
- séparer la configuration du code et refuser de démarrer si elle est fausse ;
- gérer des relations entre entités et des droits admin/utilisateur ;
- construire des requêtes avancées sans laisser fuir la logique métier ;
- préparer une application pour Docker et la production.

## Comment suivre

### 1. Installer les outils

La version recommandée est **Node.js 26 LTS**. Le minimum accepté par le socle
est détaillé dans [`docs/VERSIONS.md`](docs/VERSIONS.md).

```bash
node --version
npm --version
```

Avec `nvm` :

```bash
nvm install 26
nvm use 26
```

### 2. Choisir un chapitre

Les chapitres se suivent dans l'ordre. Le tableau du parcours indique le dossier
prévu, la notion et le livrable. Un chapitre n'est jamais un simple extrait :
c'est un dépôt complet qui se lance seul.

### 3. Boucle de travail

Pour chaque chapitre :

```bash
cd A01-premier-controleur
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl http://localhost:3000/sante
```

Puis, avant de passer au chapitre suivant :

```bash
npm run lint
npm test
npm run build
```

Lis [`GUIDE-CHAPITRE.md`](GUIDE-CHAPITRE.md) : il donne le déroulé exact, la
règle « 1 commit = 1 étape », l'explication fichier par fichier, les erreurs
fréquentes, l'exercice corrigé et les liens pour aller plus loin.

### 4. Rythme conseillé

| Moment | Action |
|---|---|
| Jour 1 | Lire l'objectif, lancer le chapitre, obtenir la première réponse HTTP |
| Jour 2 | Refaire les étapes sans regarder, puis l'exercice |
| Jour 3 | Relire les erreurs fréquentes, vérifier lint, tests et build |
| Fin de chapitre | Écrire une phrase : ce que tu sais faire et ce qui reste flou |

Ne copie pas le code sans le lire. Le but n'est pas d'avoir un dépôt qui marche,
c'est de pouvoir le réécrire demain.

## Où se situent les chapitres

Ce bloc n'est pas un parcours parallèle : l'ordre officiel est dans
[PARCOURS.md](../../PARCOURS.md). Les chapitres du cours interviennent à trois
moments :

| Étape du parcours | Contenu de ce bloc |
|---|---|
| 1 | A01 à A05, projet A « Carnet » |
| 4 | B01 à B12, projet B « Prêt de matériel » |
| 5 | C01, puis C02 |

Entre l'étape 1 et l'étape 4, le parcours passe par la conception (étape 2) et
les exercices (étape 3). Après C02 viennent `projet-01` (étape 6) et le fil
rouge avec `atlas-core` (étape 7).

### Projet A — Carnet (les bases)

Une petite API de notes pour comprendre NestJS sans se perdre dans la base de
données.

| Chapitre | Notion | Dossier prévu | État |
|---|---|---|---|
| A01 | Installer, CLI, premier contrôleur, cycle d'une requête | `A01-premier-controleur` | disponible |
| A02 | Routes, paramètres, corps de requête | `A02-routes-parametres-corps` | disponible |
| A03 | Validation avec DTO et pipes | `A03-validation-dto-pipes` | disponible |
| A04 | Services et dépôts, injection de dépendances | `A04-services-depot-injection` | disponible |
| A05 | Modules : découper le code | `A05-modules-decoupage` | disponible |

### Phase 1 bis — Concevoir avant de coder

Cette phase se place entre le projet A et le projet B. Elle apprend à écrire un
besoin, un cahier des charges, un modèle de données, des diagrammes, un modèle
de menaces et une stratégie de tests. Le chapitre B01 l'applique aussitôt.

| Module | Contenu |
|---|---|
| 01 | Étude préalable : besoin, existant, faisabilité, risques |
| 02 | Cahier des charges : fonctionnel, contraintes, critères d'acceptation |
| 03 | Merise : MCD, MLD, MPD, règles de gestion |
| 04 | UML et C4 : cas d'utilisation, classes, séquence, architecture |
| 05 | Modélisation métier : DDD, event storming, contextes |
| 06 | Choisir sa base de données avec une grille de décision |
| 07 | Sécurité dès la conception : STRIDE, OWASP, données personnelles |
| 08 | Choisir son architecture et son hébergement |
| 09 | Organisation, découpage, estimation, stratégie de tests |
| 10 | Dossier de conception complet, appliqué au projet B |

Le livrable de cette phase est le dossier `conception/`, écrit dans le dépôt de
travail à côté de `niveau-0/nestjs`. Le chapitre B01 applique ce dossier au projet
B : il reprend les besoins, les règles de gestion, le modèle de données et les
routes, puis génère un squelette NestJS.

### Projet B — Prêt de matériel entre voisins (le grand projet)

Une API réaliste : des utilisateurs, des objets, des emprunts, des droits, des
tests avec une vraie base et un déploiement.

| Chapitre | Notion | Dossier prévu | État |
|---|---|---|---|
| B01 | Conception : besoins, modèle, routes | `B01-conception` | disponible |
| B02 | Base de données, ORM, migrations | `B02-base-de-donnees-orm` | disponible |
| B03 | Utilisateurs : création, validation, hachage | `B03-utilisateurs` | disponible |
| B04 | Réponses : sérialisation, intercepteurs, erreurs | `B04-reponses-serialisation` | disponible |
| B05 | Authentification : mot de passe, session, garde | `B05-authentification` | disponible |
| B06 | Tests unitaires approfondis : doublures, cas limites, couverture | `B06-tests-unitaires` | disponible |
| B07 | Tests d'intégration avec une vraie base | `B07-tests-integration` | disponible |
| B08 | Configuration par environnement | `B08-configuration` | disponible |
| B09 | Relations entre entités | `B09-relations` | disponible |
| B10 | Droits : admin et utilisateur | `B10-droits` | disponible |
| B11 | Requêtes avancées : recherche, statistiques | `B11-requetes-avancees` | disponible |
| B12 | Mise en production : Docker, déploiement | `B12-mise-en-production` | disponible |

### Bonus

| Chapitre | Notion | Dossier prévu | État |
|---|---|---|---|
| C01 | TypeScript utile pour NestJS | `C01-typescript-pour-nestjs` | disponible |
| C02 | Révision finale : le raccourcisseur d'URL | `C02-revision-raccourcisseur` | disponible |

## Organisation du dépôt

```text
niveau-0/nestjs/
  README.md                 ce fichier : l'index et le parcours
  GUIDE-CHAPITRE.md         le modèle que chaque chapitre doit suivre
  LICENSE                   licence MIT
  .editorconfig             règles communes d'édition
  .node-version             version de Node recommandée
  docs/
    VERSIONS.md             versions figées et vérifiées
    adr/
      README.md             index des décisions
      0001-orm.md           choix TypeORM ou Prisma pour le projet B
  modele-depot/             fichiers à copier pour créer un chapitre
```

La CI des chapitres est à la racine du dépôt : `.github/workflows/ci.yml`
découvre les chapitres avec `scripts/lister-chapitres.mjs`, puis lance `npm ci`,
`npm run lint`, `npm run typecheck`, `npm test` et `npm run build` dans chaque
dossier. Les fichiers `ci-locale.yml` d'un chapitre sont des exemples locaux.

Chaque chapitre suivra cette forme :

```text
A01-premier-controleur/
  README.md                 objectif et démarrage rapide
  GUIDE.md                  le guide complet du chapitre
  package.json              versions exactes
  package-lock.json         verrou des dépendances
  src/
  test/
  ci-locale.yml             exemple local de CI, non exécuté par GitHub
```

## La règle d'or des chapitres

1. **Un dossier = un dépôt autonome.** `npm ci && npm run start:dev` doit
   fonctionner sans lire un autre chapitre.
2. **Un commit = une étape.** Le message est en anglais, au format
   `type(scope): action`.
3. **Tout fichier est expliqué.** Son rôle, les lignes importantes et les pièges
   sont dans le `GUIDE.md` du chapitre.
4. **Les tests passent.** `npm test` obligatoire ; tests e2e dès qu'il y a des
   routes ; `npm run lint` et `npm run build` verts.
5. **Les versions sont figées.** Pas de `^` ni de `latest` pour les paquets.
   La seule plage autorisée est `engines.node`, car Node est fourni par la
   machine et non par npm. Le `package-lock.json` est commité.
6. **Aucun secret dans le dépôt.** Les fichiers `.env` sont ignorés ;
   `.env.example` montre seulement les noms des variables.
7. **Les sources sont citées.** Documentation officielle NestJS, TypeORM,
   PostgreSQL, MDN et RFC. Aucun texte ni code d'un cours payant.
8. **Les commentaires sont en français.** Les identifiants techniques restent
   lisibles et cohérents ; les messages de commit sont en anglais.

## Versions et outils

Le socle utilise NestJS 12, Node.js 26 LTS, TypeScript 6, Vitest 5, oxlint,
Prettier, TypeORM 1 et PostgreSQL. Les numéros exacts, la date de vérification
et les commandes `npm view` sont dans [`docs/VERSIONS.md`](docs/VERSIONS.md).

Le choix de l'ORM est expliqué dans
[`docs/adr/0001-orm.md`](docs/adr/0001-orm.md) : TypeORM est retenu pour le
projet B, avec des migrations versionnées et `synchronize: false`.

## Portes de validation

Le parcours est relu à des moments précis avant de continuer :

1. après le chapitre A01, pour valider le format ;
2. après le projet A complet ;
3. avant la publication publique de la formation ;
4. après l'étape 0 du parcours atlas ;
5. avant chaque capstone de l'atlas.

Une porte n'est pas une formalité : si une explication n'est pas claire, on la
réécrit avant d'ajouter un chapitre.

## Sources

Les explications partent de la documentation officielle et de ressources libres :

- NestJS — <https://docs.nestjs.com/first-steps>
- NestJS — bases de données : <https://docs.nestjs.com/techniques/database>
- NestJS — tests : <https://docs.nestjs.com/fundamentals/testing>
- NestJS — recette Prisma : <https://docs.nestjs.com/recipes/prisma>
- TypeORM — <https://typeorm.io/>
- TypeORM 1.0 — <https://typeorm.io/blog/typeorm-1-0/>
- Prisma 7 — <https://www.prisma.io/blog/announcing-prisma-orm-7-0-0>
- PostgreSQL — <https://www.postgresql.org/docs/>
- MDN — <https://developer.mozilla.org/fr/>
- RFC 9457 (erreurs HTTP) — <https://www.rfc-editor.org/rfc/rfc9457.html>

Chaque chapitre cite ses propres sources. La liste des versions et des liens de
référence est tenue dans [`docs/VERSIONS.md`](docs/VERSIONS.md) et dans les ADR.
Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).

<!-- parcours-nav-footer:start -->
---

**Début du parcours.** · **Étape suivante :** [A01 — Installer NestJS et écrire un premier contrôleur](A01-premier-controleur/GUIDE.md)
<!-- parcours-nav-footer:end -->
