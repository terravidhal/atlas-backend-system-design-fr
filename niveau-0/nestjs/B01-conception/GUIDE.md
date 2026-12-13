# B01 — Concevoir le projet « Prêt de matériel entre voisins »

<!-- parcours-nav:start -->
> **Tu es ici : étape 26 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B01.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 6 à 8 h · **Prérequis** : A01 à A05, puis 01 à 10 ·
> **Livrable** : un dossier de conception appliqué au projet B, et un squelette
> NestJS qui répond sur `GET /sante`.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] appliquer la méthode de conception de 10 à un projet concret ;
- [ ] écrire une fiche projet, des besoins et des règles de gestion ;
- [ ] produire un modèle de données pour les utilisateurs, le matériel et les
      emprunts ;
- [ ] décrire les routes de l'API dans un tableau et dans un contrat OpenAPI ;
- [ ] justifier les choix techniques, avec leurs alternatives et leurs refus ;
- [ ] distinguer une **hypothèse**, une **mesure** et une **décision proposée** ;
- [ ] générer un squelette NestJS vide, le lancer et prouver la santé par un
      test unitaire et un test e2e.

**Pourquoi ce chapitre existe.** Un backend ne commence pas par `nest new`. Il
commence par des questions : qui utilise le système, quelles règles protègent les
données, quelles routes existent, quelle base choisir, que refuse-t-on de faire.
Si on saute ces questions, on code vite une réponse à la mauvaise question.

Le chapitre B01 fait le lien entre la méthode (`conception/01` à `10`) et le
code. Il produit les documents qui rendront les chapitres B02 à B12 possibles,
puis il crée le squelette NestJS qui accueillera ce code.

```mermaid
flowchart LR
    A["Projet A<br/>Carnet<br/>A01 → A05"] --> C["Méthode<br/>01 → 10"]
    C --> B01["B01<br/>dossier de conception<br/>+ squelette NestJS"]
    B01 --> B02["B02<br/>base de données,<br/>ORM, migrations"]
    B02 --> B03["B03 → B12<br/>code métier"]
```

**Ce que l'on ne fait pas encore.** On ne branche pas PostgreSQL, on n'installe
pas TypeORM, on n'écrit pas l'authentification et on n'implémente pas les routes
métier. B01 conçoit et prépare le terrain. La base arrive en B02, les comptes en
B03, l'authentification en B05.

**Comment lire ce chapitre.** Le dossier est déjà prêt : tu peux le lancer
immédiatement. Lis d'abord les objectifs et l'arborescence, puis rejoue les
étapes. Les documents de `docs/` sont des exemples remplis : lis-les, critique-les
et adapte-les à ton propre groupe de voisins.

## 2. Arborescence

```text
B01-conception/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : importe le module de santé
    sante/
      sante.module.ts           module qui regroupe la route de santé
      sante.controller.ts       contrôleur : GET /sante
      sante.controller.spec.ts  test unitaire du contrôleur
  test/
    sante.e2e-spec.ts           test e2e : monte l'application et appelle /sante
  docs/
    00-projet.md                fiche projet, périmètre, risques
    01-exigences.md             acteurs, besoins, règles de gestion, erreurs
    02-modele-donnees.md        entités, diagramme ER, contraintes, index
    03-routes-api.md            tableau des routes et cas importants
    04-choix-techniques.md      architecture, base, ORM, sécurité, refus
    05-postgresql-local.md      Docker Compose ou embedded-postgres
    adr/
      README.md                 index des décisions
      0001-orm.md               TypeORM, statut proposé
      0002-monolithe-modulaire.md  architecture, statut proposé
  openapi.yaml                  contrat d'API minimal (OpenAPI 3.1)
  docker-compose.yml            PostgreSQL local, préparé pour B02
  .env.example                  noms des variables, aucune valeur secrète
  package.json                  versions exactes et scripts
  package-lock.json             verrou des dépendances (à commiter)
  tsconfig.json                 configuration TypeScript
  tsconfig.build.json           configuration du build
  nest-cli.json                 configuration de la CLI Nest
  vitest.config.ts              configuration des tests unitaires
  vitest.config.e2e.ts          configuration des tests e2e
  .oxlintrc.json                règles de lint
  .prettierrc                   règles de formatage
  .gitignore                    fichiers à ne jamais commiter
  README.md                     démarrage rapide
  GUIDE.md                      ce cours
  LICENSE                       licence MIT
  ci-locale.yml                 exemple local de vérification du chapitre
```

Chaque fichier important est expliqué dans la section 4. Si un fichier n'est pas
expliqué, il n'a rien à faire dans le chapitre.

## 3. Les étapes — 1 commit = 1 étape

### Préparation — installer Node.js et la CLI

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

Avec `nvm` :

```bash
nvm install 26
nvm use 26
nvm alias default 26
```

Sans `nvm`, installe Node depuis la page officielle :
<https://nodejs.org/en/download>. La CLI NestJS n'est pas nécessaire pour lire ce
chapitre : le dossier contient déjà ses scripts. Si tu veux la créer toi-même,
utilise une version exacte :

```bash
npm install --global @nestjs/cli@12.0.15
nest --version
```

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Créer le squelette et figer les versions | `package.json`, `package-lock.json`, configuration | `npm ci` puis `npm run start:dev` | `chore(b1): initialize chapter project` |
| 2 | Ajouter le contrôleur de santé | `src/sante/sante.controller.ts` | `curl /sante` renvoie `404` (normal) | `feat(b1): add health controller` |
| 3 | Brancher le module de santé | `src/sante/sante.module.ts`, `src/app.module.ts` | `curl /sante` renvoie `200` | `feat(b1): register health module` |
| 4 | Tester le contrôleur en unitaire | `src/sante/sante.controller.spec.ts` | `npm run test:unit` | `test(b1): cover health controller` |
| 5 | Tester la route en e2e | `test/sante.e2e-spec.ts` | `npm test` | `test(b1): cover health route` |
| 6 | Écrire la fiche projet et les exigences | `docs/00-projet.md`, `docs/01-exigences.md` | relecture de cohérence | `docs(b1): add project brief and requirements` |
| 7 | Écrire le modèle de données | `docs/02-modele-donnees.md` | chaque relation a une clé étrangère | `docs(b1): add data model` |
| 8 | Écrire les routes et le contrat | `docs/03-routes-api.md`, `openapi.yaml` | le YAML se parse | `docs(b1): add api routes and contract` |
| 9 | Écrire les choix techniques et PostgreSQL local | `docs/04-choix-techniques.md`, `docs/05-postgresql-local.md`, `docker-compose.yml`, `.env.example` | revue des refus et des versions | `docs(b1): add technical decisions` |
| 10 | Écrire les ADR | `docs/adr/README.md`, `docs/adr/0001-orm.md`, `docs/adr/0002-monolithe-modulaire.md` | chaque décision a un statut | `docs(b1): add architecture decision records` |
| 11 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(b1): add chapter guide` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Créer le squelette et figer les versions

**But.** Obtenir un projet NestJS qui démarre, avec des versions exactes et un
verrou de dépendances reproductible.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
nest new b1-conception --package-manager npm --skip-git --strict --no-observe --skip-skills
```

La CLI met le nom du dossier en minuscules, car npm exige des noms de paquet en
minuscules. Le dossier de ce chapitre est ensuite renommé en `B01-conception` :

```bash
mv b1-conception B01-conception
```

Les options utilisées :

- `--package-manager npm` : utilise npm et crée `package-lock.json` ;
- `--skip-git` : ne crée pas un deuxième dépôt Git dans le dossier ;
- `--strict` : active TypeScript en mode strict ;
- `--no-observe` : ne branche pas le service d'observation NestJS Observe ;
- `--skip-skills` : n'ajoute pas les fichiers d'aide supplémentaires de la CLI.

**Ce qui change.** Le `package.json` généré est remplacé par une version aux
**versions exactes** : `@nestjs/core` `12.6.3`, `@nestjs/cli` `12.0.15`,
TypeScript `6.0.3`, Vitest `5.1.2`, etc. On supprime les dépendances inutiles à
ce chapitre. On supprime aussi l'exemple `AppController` / `AppService` : le
squelette doit rester vide, avec seulement la route de santé.

**Vérification.**

```bash
cd B01-conception
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl http://localhost:3000/sante
```

À cette étape, la réponse est `404` : le contrôleur n'existe pas encore, ou son
module n'est pas branché. C'est normal.

**Commit.**

```bash
git add B01-conception/package.json B01-conception/package-lock.json B01-conception/tsconfig.json B01-conception/tsconfig.build.json B01-conception/nest-cli.json B01-conception/vitest.config.ts B01-conception/vitest.config.e2e.ts B01-conception/.oxlintrc.json B01-conception/.prettierrc B01-conception/.gitignore B01-conception/.editorconfig B01-conception/.gitattributes B01-conception/.node-version B01-conception/LICENSE B01-conception/ci-locale.yml
git commit -m "chore(b1): initialize chapter project"
```

#### Étape 2 — Ajouter le contrôleur de santé

**But.** Écrire une classe qui sait répondre à `GET /sante`.

**Ce qui change.** Création de `src/sante/sante.controller.ts`. Le fichier n'est
pas encore branché dans l'application : la route n'existe donc pas encore.

**Vérification.**

```bash
curl http://localhost:3000/sante
```

```json
{"message":"Cannot GET /sante","error":"Not Found","statusCode":404}
```

C'est normal. Un contrôleur n'est actif que si son module est importé par le
module racine. C'est le piège numéro un de ce chapitre.

**Commit.**

```bash
git add B01-conception/src/sante/sante.controller.ts
git commit -m "feat(b1): add health controller"
```

#### Étape 3 — Brancher le module de santé

**But.** Déclarer le contrôleur dans un module, puis importer ce module dans le
module racine pour que Nest le découvre.

**Ce qui change.** Création de `src/sante/sante.module.ts` et ajout de
`SanteModule` dans `imports` de `src/app.module.ts`.

**Vérification.**

```bash
curl -sI http://localhost:3000/sante
curl -s http://localhost:3000/sante
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"statut":"ok"}
```

**Commit.**

```bash
git add B01-conception/src/sante/sante.module.ts B01-conception/src/app.module.ts
git commit -m "feat(b1): register health module"
```

#### Étape 4 — Tester le contrôleur en unitaire

**But.** Prouver le comportement de la méthode `verifier()` sans démarrer HTTP.

**Ce qui change.** Création de `src/sante/sante.controller.spec.ts`. Le test
instancie directement le contrôleur : c'est rapide et isolé.

**Vérification.**

```bash
npm run test:unit
```

```text
Test Files  1 passed (1)
     Tests  1 passed (1)
```

**Commit.**

```bash
git add B01-conception/src/sante/sante.controller.spec.ts
git commit -m "test(b1): cover health controller"
```

#### Étape 5 — Tester la route en e2e

**But.** Prouver que la route HTTP existe vraiment, que le module est branché et
que la réponse a le bon code et le bon corps.

**Ce qui change.** Création de `test/sante.e2e-spec.ts`. Le test monte
l'application complète avec `Test.createTestingModule`, puis utilise `supertest`
pour appeler `GET /sante`.

**Vérification.**

```bash
npm test
```

```text
Test Files  1 passed (1)
     Tests  1 passed (1)      (tests unitaires)

Test Files  1 passed (1)
     Tests  2 passed (2)      (tests e2e)
```

**Commit.**

```bash
git add B01-conception/test/sante.e2e-spec.ts
git commit -m "test(b1): cover health route"
```

#### Étape 6 — Écrire la fiche projet et les exigences

**But.** Poser le problème avant la solution : qui utilise le système, ce qu'il
doit faire, ce qu'il doit refuser, et dans quelles limites.

**Ce qui change.** Création de `docs/00-projet.md` et `docs/01-exigences.md`.

- La fiche projet tient en une page : but, périmètre, hors périmètre, critères de
  réussite, risques.
- Les exigences ont des identifiants stables : `F-xx` pour le fonctionnel,
  `RG-xx` pour les règles de gestion, `E-xx` pour les cas d'erreur, `NF-xx` pour
  le non fonctionnel.
- Chaque règle de gestion indique sa protection : contrainte de base ou test.
- Les cibles non mesurées sont marquées « à définir après baseline ».

**Vérification.** Relis les deux documents et pose-toi ces questions :

- chaque acteur a-t-il des droits et des interdits ?
- chaque `F-xx` a-t-elle une règle ou un critère ?
- chaque `RG-xx` a-t-elle une protection ?
- aucun chiffre n'est-il présenté comme mesuré alors qu'il est supposé ?

**Commit.**

```bash
git add B01-conception/docs/00-projet.md B01-conception/docs/01-exigences.md
git commit -m "docs(b1): add project brief and requirements"
```

#### Étape 7 — Écrire le modèle de données

**But.** Traduire le métier en trois tables : `utilisateur`, `materiel`,
`emprunt`.

**Ce qui change.** Création de `docs/02-modele-donnees.md`.

Le document contient :

- un diagramme ER en Mermaid ;
- un dictionnaire de données ;
- les contraintes `UNIQUE`, `CHECK`, `FOREIGN KEY` et l'exclusion qui empêche
  deux emprunts actifs de se chevaucher ;
- les index utiles ;
- le plan des migrations ;
- les règles de suppression et de conservation.

**Vérification.** Chaque relation du diagramme correspond-elle à une clé
étrangère réelle ? Chaque règle `RG-xx` est-elle protégée par une contrainte ou
par un test ? Les dates sont-elles cohérentes (`retour_prevu_le > debut_le`) ?

**Commit.**

```bash
git add B01-conception/docs/02-modele-donnees.md
git commit -m "docs(b1): add data model"
```

#### Étape 8 — Écrire les routes et le contrat

**But.** Décrire les routes avant de les coder, avec un cas heureux et un cas
d'erreur pour chacune.

**Ce qui change.** Création de `docs/03-routes-api.md` et `openapi.yaml`.

Le tableau des routes indique la méthode, le chemin, l'authentification, le code
de succès, les codes d'erreur et le rôle. Le contrat OpenAPI reprend ces routes
avec les schémas d'entrée et de sortie. Les erreurs utilisent
`application/problem+json` (RFC 9457).

**Vérification.** Le fichier YAML doit se parser. Avec Python :

```bash
python3 -c "import yaml; yaml.safe_load(open('openapi.yaml')); print('YAML OK')"
```

Puis vérifie à l'œil :

- chaque route du tableau est-elle dans `openapi.yaml` ?
- chaque route a-t-elle au moins un cas d'erreur ?
- les noms de ressources sont-ils au pluriel ?

**Commit.**

```bash
git add B01-conception/docs/03-routes-api.md B01-conception/openapi.yaml
git commit -m "docs(b1): add api routes and contract"
```

#### Étape 9 — Écrire les choix techniques et PostgreSQL local

**But.** Justifier les choix structurants et préparer la base du chapitre B02,
sans la brancher maintenant.

**Ce qui change.** Création de `docs/04-choix-techniques.md`,
`docs/05-postgresql-local.md`, `docker-compose.yml`, `.env.example`, et mise à
jour de `.gitignore` pour ignorer `.pgdata/`.

Les choix sont écrits avec le statut **« proposé, à valider par le décideur »** :
NestJS 12, PostgreSQL 18.7, TypeORM 1.1.4 (ADR-0001), monolithe modulaire
(ADR-0002), session serveur et Argon2id plus tard.

Pour PostgreSQL en local, le document explique deux options :

- **Docker Compose** si Docker est accessible ;
- **`embedded-postgres@18.7.0-beta.19`** si Docker ne l'est pas.

**Vérification.** Vérifie que le fichier Compose est lisible :

```bash
docker compose config
```

Si Docker n'est pas installé, cette commande échoue : ce n'est pas grave, le
document explique l'option B. Vérifie aussi que `.env.example` ne contient aucun
secret réel.

**Commit.**

```bash
git add B01-conception/docs/04-choix-techniques.md B01-conception/docs/05-postgresql-local.md B01-conception/docker-compose.yml B01-conception/.env.example B01-conception/.gitignore
git commit -m "docs(b1): add technical decisions"
```

#### Étape 10 — Écrire les ADR

**But.** Garder une trace courte de chaque décision structurante, avec ses
alternatives et ses conséquences.

**Ce qui change.** Création de `docs/adr/README.md`, `docs/adr/0001-orm.md` et
`docs/adr/0002-monolithe-modulaire.md`.

Chaque ADR contient :

- un statut : `proposé`, `accepté`, `remplacé` ou `abandonné` ;
- le contexte et le problème ;
- la décision ;
- les alternatives et pourquoi elles ne sont pas retenues ;
- les conséquences positives et négatives.

**Vérification.** Chaque décision structurante de `docs/04-choix-techniques.md`
a-t-elle un ADR ou une justification ? Aucun ADR n'est-il présenté comme déjà
accepté pour ce parcours ?

**Commit.**

```bash
git add B01-conception/docs/adr
git commit -m "docs(b1): add architecture decision records"
```

#### Étape 11 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu le
projet : démarrage en trois commandes, index des documents, erreurs fréquentes,
exercice et checklist.

**Ce qui change.** Création de `README.md` et `GUIDE.md`.

**Vérification.** Les commandes de sortie doivent passer :

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B01-conception/README.md B01-conception/GUIDE.md
git commit -m "docs(b1): add chapter guide"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin de la méthode

B01 applique la méthode de 10 dans cet ordre :

```mermaid
flowchart TD
    A["Besoin<br/>00 et 01"] --> B["Règles de gestion<br/>01"]
    B --> C["Modèle de données<br/>02"]
    C --> D["Routes et contrat<br/>03 et openapi.yaml"]
    D --> E["Choix techniques<br/>04 et ADR"]
    E --> F["Squelette NestJS<br/>src/"]
    F --> G["Tests de santé<br/>unitaire et e2e"]
```

On ne code pas une route avant de savoir quelle règle elle applique, quelles
données elle touche et quel format d'erreur elle renvoie.

### 4.2 Les diagrammes du dossier

Les diagrammes ne décorent pas : chacun répond à une question précise. Trois
diagrammes suffisent pour B01.

**Cas d'usage.** Qui peut faire quoi ?

```mermaid
flowchart LR
    V["Visiteur"] --> UC1["Créer un compte"]
    U["Utilisateur"] --> UC2["Publier un matériel"]
    U --> UC3["Demander un prêt"]
    U --> UC4["Accepter ou refuser"]
    U --> UC5["Déclarer le retour"]
    M["Modérateur"] --> UC6["Suspendre un compte"]
    UC3 -.->|"include"| UC7["Vérifier la disponibilité"]
    UC4 -.->|"include"| UC8["Vérifier le propriétaire"]
```

**Séquence — cas heureux.** Comment se passe une demande de prêt ?

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant DB as PostgreSQL
    E->>API: POST /emprunts {materiel_id, dates}
    API->>API: valider le corps et la session
    API->>S: demanderEmprunt(...)
    S->>DB: chercher le matériel et les emprunts actifs
    DB-->>S: matériel libre
    S->>DB: INSERT emprunt (en_attente)
    DB-->>S: ok
    S-->>API: emprunt créé
    API-->>E: 201 Created
```

**Séquence — cas d'erreur.** Que se passe-t-il si les dates sont déjà prises ?

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant DB as PostgreSQL
    E->>API: POST /emprunts {dates déjà prises}
    API->>S: demanderEmprunt(...)
    S->>DB: INSERT emprunt
    DB-->>S: violation pas_de_chevauchement
    S-->>API: conflit de dates
    API-->>E: 409 Conflict + problem+json
```

**États d'un emprunt.** Quelles transitions sont autorisées ?

```mermaid
stateDiagram-v2
    [*] --> en_attente
    en_attente --> accepte: le prêteur accepte
    en_attente --> refuse: le prêteur refuse
    en_attente --> annule: l'emprunteur annule
    accepte --> en_cours: début du prêt
    accepte --> annule: annulation avant le début
    en_cours --> termine: retour déclaré
    en_cours --> litige: signalement
    litige --> termine: résolution
    refuse --> [*]
    annule --> [*]
    termine --> [*]
```

**Règle.** Une transition non dessinée est interdite. Par exemple, un emprunt
`termine` ne revient jamais à `en_cours`.

### `src/main.ts`

**Rôle.** Point d'entrée du programme. Il crée l'application Nest et démarre le
serveur HTTP.

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

// NestFactory crée l'application à partir du module racine.
// On écoute sur 3000 par défaut, et sur PORT si la variable existe.
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
```

**Les lignes importantes.**

1. `NestFactory.create(AppModule)` : Nest lit le module racine et construit le
   graphe de modules et de contrôleurs.
2. `app.listen(process.env.PORT ?? 3000)` : démarre l'écoute HTTP. `??` choisit
   `3000` si `PORT` n'est pas défini.
3. `await bootstrap()` : lance la fonction asynchrone. Sans `await`, une erreur
   au démarrage ne serait pas correctement remontée.

**À retenir.** `main.ts` ne contient pas de route. Il démarre l'application.

**Piège.** En ESM, un import relatif doit finir par `.js`, même si le fichier
source est `app.module.ts`.

### `src/app.module.ts`

**Rôle.** Module racine. Il déclare le module de santé.

```ts
import { Module } from '@nestjs/common';
import { SanteModule } from './sante/sante.module.js';

// Le module racine est le point de départ de l'application.
// B01 est volontairement vide : pas de base, pas de service métier.
@Module({
  imports: [SanteModule],
})
export class AppModule {}
```

**À retenir.** Un module n'est actif que s'il est importé ici.

**Piège.** Ajouter `SanteController` directement dans `AppModule` fonctionnerait,
mais casserait la frontière du module. On préfère un module par sujet.

### `src/sante/sante.module.ts`

**Rôle.** Regrouper le contrôleur de santé dans un module dédié.

```ts
import { Module } from '@nestjs/common';
import { SanteController } from './sante.controller.js';

// Un module regroupe ce qui va ensemble : ici, le contrôleur de santé.
@Module({
  controllers: [SanteController],
})
export class SanteModule {}
```

**À retenir.** Un module peut être petit. Son rôle est de rendre explicite ce
qui va ensemble.

**Piège.** Oublier d'importer `SanteModule` dans `AppModule` donne un `404`,
même si le contrôleur est parfait.

### `src/sante/sante.controller.ts`

**Rôle.** Répondre à `GET /sante`.

```ts
import { Controller, Get } from '@nestjs/common';

// Un contrôleur traduit une requête HTTP en appel de code.
// Cette route ne contient aucune règle métier : elle prouve que le serveur
// démarre et répond.
@Controller('sante')
export class SanteController {
  // GET /sante : le chemin vient de @Controller, la méthode vient de @Get.
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }
}
```

**Les lignes importantes.**

1. `@Controller('sante')` : préfixe commun à toutes les routes du contrôleur.
2. `@Get()` : méthode appelée pour `GET /sante`.
3. `return { statut: 'ok' }` : NestJS transforme cet objet en JSON.

**À retenir.** Le chemin final est la concaténation du préfixe du contrôleur et
du chemin de la méthode.

**Piège.** Deux `@Get()` identiques dans le même contrôleur créent une route en
double. NestJS démarre, mais le comportement n'est pas celui attendu.

### `src/sante/sante.controller.spec.ts`

**Rôle.** Test unitaire du contrôleur, sans HTTP.

```ts
import { SanteController } from './sante.controller.js';

// Test unitaire : on teste le contrôleur seul, sans HTTP et sans Nest.
describe('SanteController', () => {
  it('retourne le statut ok', () => {
    const controleur = new SanteController();

    expect(controleur.verifier()).toEqual({ statut: 'ok' });
  });
});
```

**À retenir.** Un test unitaire vérifie une règle isolée. Il ne prouve pas que
la route est branchée.

**Piège.** Un test unitaire vert ne garantit pas que `/sante` répond. C'est pour
cela que l'étape 5 ajoute un test e2e.

### `test/sante.e2e-spec.ts`

**Rôle.** Test e2e : monte la vraie application et appelle la route HTTP.

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('GET /sante (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('répond 200 avec {"statut":"ok"}', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante');

    expect(reponse.status).toBe(200);
    expect(reponse.headers['content-type']).toContain('application/json');
    expect(reponse.body).toEqual({ statut: 'ok' });
  });

  it('renvoie 404 pour une route inconnue sous /sante', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/sante/route-inconnue',
    );

    expect(reponse.status).toBe(404);
  });
});
```

**À retenir.** Un test e2e vérifie le contrat HTTP : code de statut, en-têtes et
corps. C'est le test qui prouve qu'un utilisateur peut réellement appeler la
route.

**Piège.** Si tu oublies `SanteModule` dans `AppModule`, ce test renvoie `404`.
C'est volontaire : le test attrape exactement l'erreur de branchement.

### `docs/00-projet.md` et `docs/01-exigences.md`

**Rôle.** Décrire le problème, les acteurs, les besoins et les règles avant le
code.

Dans `01-exigences.md`, les identifiants sont stables :

| Préfixe | Sens | Exemple |
|---|---|---|
| `F-xx` | exigence fonctionnelle | `F-06` demander un prêt |
| `RG-xx` | règle de gestion | `RG-03` pas de chevauchement |
| `E-xx` | cas d'erreur | `E-05` conflit de dates |
| `NF-xx` | exigence non fonctionnelle | `NF-04` sécurité ASVS 2 |
| `H-xx` | hypothèse | `H-01` nombre d'utilisateurs |
| `Q-xx` | question ouverte | `Q-05` expiration d'une demande |

**À retenir.** Une règle qui n'est protégée ni par une contrainte ni par un test
n'est pas une règle : c'est une intention.

**Piège.** Écrire un chiffre sans source. Si tu ne l'as pas mesuré, écris
« hypothèse » ou « à définir après baseline ».

### `docs/02-modele-donnees.md`

**Rôle.** Traduire le métier en tables, contraintes et index.

```mermaid
erDiagram
    UTILISATEUR ||--o{ MATERIEL : "possede"
    UTILISATEUR ||--o{ EMPRUNT : "emprunte"
    MATERIEL ||--o{ EMPRUNT : "concerne"
```

Les trois règles structurantes :

1. `utilisateur.email` est `UNIQUE` : un compte par email.
2. `emprunt` a un `CHECK (retour_prevu_le > debut_le)` : les dates sont
   cohérentes.
3. `emprunt` a une contrainte `EXCLUDE` : deux emprunts actifs ne se chevauchent
   pas sur le même matériel.

**À retenir.** Une contrainte de base protège les données même si un autre
programme écrit dans la base. Un test protège le comportement de l'API.

**Piège.** Un `UNIQUE` simple sur `materiel_id` interdirait aussi les emprunts
passés. C'est pour cela qu'on utilise une contrainte d'exclusion sur une plage de
dates, avec l'extension `btree_gist`.

### `docs/03-routes-api.md` et `openapi.yaml`

**Rôle.** Décrire les routes, les entrées, les sorties et les erreurs avant de
coder.

Le tableau des routes sert à relire vite. Le fichier OpenAPI sert de contrat
précis, réutilisable par des outils et par les tests.

**À retenir.** Une route sans cas d'erreur est incomplète. `400`, `401`, `403`,
`404` et `409` doivent être prévus quand ils ont un sens.

**Piège.** Un YAML mal indenté ne se parse pas. Vérifie avec
`python3 -c "import yaml; yaml.safe_load(open('openapi.yaml'))"`.

### `docs/04-choix-techniques.md`

**Rôle.** Justifier les choix et écrire les refus.

Les décisions importantes :

- NestJS 12 pour les modules et l'injection de dépendances ;
- PostgreSQL 18.7 pour les contraintes et les transactions ;
- TypeORM 1.1.4, avec `synchronize: false` et des migrations versionnées
  (ADR-0001, statut proposé) ;
- monolithe modulaire sur une machine (ADR-0002, statut proposé) ;
- session serveur et Argon2id pour l'authentification, plus tard.

**À retenir.** Un refus est une décision. « Pas de microservices maintenant »
doit avoir une condition de réévaluation.

**Piège.** Choisir une technologie parce qu'elle est populaire. Ici, chaque choix
répond à une contrainte du projet.

### `docs/05-postgresql-local.md`, `docker-compose.yml` et `.env.example`

**Rôle.** Préparer PostgreSQL local pour B02, sans le brancher en B01.

- Si Docker est accessible : `docker compose up -d`.
- Sinon : `embedded-postgres@18.7.0-beta.19`, avec un script Node local.

**À retenir.** Le mot de passe `POSTGRES_PASSWORD` du fichier Compose est une valeur
de développement. Un vrai secret ne va jamais dans le dépôt.

**Piège.** Lancer Docker Compose et `embedded-postgres` en même temps sur le port
`5432` provoque `address already in use`.

### `docs/adr/0001-orm.md` et `docs/adr/0002-monolithe-modulaire.md`

**Rôle.** Garder la trace des décisions structurantes.

Chaque ADR est court : contexte, décision, alternatives, conséquences. Le statut
est **proposé, à valider par le décideur**.

**À retenir.** Un ADR remplacé n'est jamais supprimé. On écrit un nouvel ADR qui
référence l'ancien.

**Piège.** Écrire une décision comme si elle était déjà validée. Le statut doit
rester honnête.

### `package.json`

**Rôle.** Décrit le projet, les scripts et les versions exactes des dépendances.

Les scripts importants :

| Script | Ce qu'il fait |
|---|---|
| `npm run start:dev` | démarre Nest en mode développement avec rechargement |
| `npm run build` | compile TypeScript dans `dist/` |
| `npm run lint` | analyse le code avec oxlint |
| `npm test` | lance les tests unitaires puis les tests e2e |
| `npm run test:unit` | lance seulement les tests unitaires |
| `npm run test:e2e` | lance seulement les tests e2e |
| `npm run typecheck` | vérifie les types sans produire de fichiers |

**À retenir.** Les versions sont écrites sans `^` ni `latest`.

**Piège.** Modifier `package.json` sans regénérer `package-lock.json` casse
`npm ci` en CI.

### `tsconfig.json` et `vitest.config.*`

**Rôle.** Configurer TypeScript et les tests.

1. `module` et `moduleResolution` valent `nodenext` : le projet est en ESM, donc
   les imports relatifs finissent par `.js`.
2. `experimentalDecorators` et `emitDecoratorMetadata` sont activés : NestJS
   repose sur les décorateurs.
3. `vitest.config.ts` ne prend que `src/**/*.spec.ts`.
4. `vitest.config.e2e.ts` ne prend que `test/**/*.e2e-spec.ts`.

**Piège.** Si tu enlèves `.js` d'un import relatif, le build peut passer mais
Node échoue au démarrage avec `ERR_MODULE_NOT_FOUND`.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `{"message":"Cannot GET /sante","error":"Not Found","statusCode":404}` | `SanteModule` n'est pas dans `imports` de `AppModule` | ajouter `SanteModule` dans `imports` |
| `Error: listen EADDRINUSE: address already in use :::3000` | un autre processus écoute déjà sur le port 3000 | lancer avec `PORT=3001 npm run start:dev` ou arrêter l'autre processus |
| `nest: command not found` | la CLI Nest n'est pas installée ou n'est pas dans le `PATH` | `npm install --global @nestjs/cli@12.0.15`, ou utiliser `npx @nestjs/cli@12.0.15` |
| `Error [ERR_MODULE_NOT_FOUND]: Cannot find module ...` | un import relatif n'a pas l'extension `.js`, ou le chemin est faux | écrire `./sante/sante.module.js` et vérifier le chemin |
| `npm ci` échoue avec `package.json and package-lock.json are in sync` | le verrou est absent ou périmé | lancer `npm install`, puis commiter les deux fichiers |
| `yaml.scanner.ScannerError` | le fichier `openapi.yaml` est mal indenté | corriger l'indentation, puis relancer le parseur |
| `permission denied while trying to connect to the Docker daemon` | Docker n'est pas démarré ou l'utilisateur n'a pas les droits | démarrer Docker, ou utiliser `embedded-postgres` |
| `bind: address already in use` sur `5432` | un autre PostgreSQL écoute déjà | arrêter l'autre service ou changer le port |
| Le test e2e renvoie `404` alors que le test unitaire passe | le module n'est pas branché dans `AppModule` | ajouter `SanteModule` dans `imports`, puis relancer `npm test` |

### Le `404` sur une route qui existe

C'est l'erreur la plus fréquente. Le message exact est :

```json
{"message":"Cannot GET /sante","error":"Not Found","statusCode":404}
```

La cause est presque toujours la même : le module n'est pas importé. Vérifie
`src/app.module.ts` :

```ts
imports: [SanteModule],
```

Puis relance le serveur et vérifie :

```bash
curl -s http://localhost:3000/sante
```

Tu dois obtenir `{"statut":"ok"}`.

### Le port 3000 est déjà utilisé

Message :

```text
Error: listen EADDRINUSE: address already in use :::3000
```

Deux solutions :

```bash
PORT=3001 npm run start:dev
```

ou arrêter le programme qui utilise le port 3000. Pour vérifier que le nouveau
port répond :

```bash
curl -s http://localhost:3001/sante
```

### L'import sans `.js` en ESM

Le projet est en mode ESM (`"type": "module"`). Un import relatif doit désigner
le fichier compilé avec son extension :

```ts
import { SanteModule } from './sante/sante.module.js';
```

Si tu écris `'./sante/sante.module'`, TypeScript peut compiler, mais Node échoue
au démarrage avec `ERR_MODULE_NOT_FOUND`.

### Un YAML OpenAPI qui ne se parse pas

Message typique :

```text
yaml.scanner.ScannerError: mapping values are not allowed here
```

Cause : une valeur contient `:` sans guillemets, ou l'indentation est
incohérente. Corrige l'indentation, puis vérifie :

```bash
python3 -c "import yaml; yaml.safe_load(open('openapi.yaml')); print('YAML OK')"
```

## 6. Exercice corrigé

### Énoncé

Ajoute une règle de gestion `RG-13` : **un emprunt ne peut pas dépasser une durée
maximale fixée par la configuration**. La durée exacte n'est pas encore décidée :
elle devient la question ouverte `Q-07` (déjà présente dans `01-exigences.md`).

Puis propage la règle dans tout le dossier :

1. ajoute `RG-13` dans `docs/01-exigences.md` ;
2. ajoute un cas d'erreur `E-11` « durée trop longue » ;
3. ajoute une story `US-09` et un critère `AC-11` ;
4. ajoute une note dans `docs/02-modele-donnees.md` : la durée est vérifiée par
   l'application, car la valeur peut changer sans migration ;
5. ajoute une description dans `openapi.yaml` sur `POST /emprunts` ;
6. mets à jour la matrice de traçabilité.

### Contraintes

- [ ] aucun nom de ville ni de pays ;
- [ ] aucun chiffre inventé : la durée maximale est « à décider » ;
- [ ] la règle est **proposée, à valider par le décideur** ;
- [ ] la règle a une protection : contrôle applicatif + test ;
- [ ] le contrat OpenAPI reste valide ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

Commence par la règle. Si tu ajoutes une durée maximale, tu dois modifier :
l'exigence, le cas d'erreur, la story, le critère d'acceptation, la note du
modèle, la description OpenAPI et la matrice de traçabilité. C'est ce travail de
propagation qui rend un dossier cohérent.

### Correction — extrait

Dans `docs/01-exigences.md`, ajoute :

```markdown
| RG-13 | un emprunt ne peut pas dépasser la durée maximale fixée par la configuration | éviter les prêts sans fin | contrôle applicatif + test |
```

Puis, dans le tableau des cas d'erreur :

```markdown
| E-11 | durée d'emprunt trop longue | `400` + `application/problem+json` |
```

Et dans les stories :

```markdown
| US-09 | En tant que prêteur, je veux qu'une demande trop longue soit refusée, afin de garder un prêt raisonnable. | Should |
```

Et dans les critères :

```markdown
| AC-11 | US-09 | durée au-delà du maximum | 400 `problem+json` | e2e |
```

Dans `docs/02-modele-donnees.md`, ajoute une note :

```markdown
## Durée maximale d'un emprunt

RG-13 est vérifiée par l'application, pas par un `CHECK` : la valeur maximale
peut changer sans migration. Un test unitaire vérifie l'invariant et un test e2e
vérifie la réponse `400`.
```

Dans `openapi.yaml`, complète la description de `POST /emprunts` :

```yaml
    post:
      summary: "Demander un prêt"
      description: |
        La durée maximale est fixée par la configuration (RG-13).
        Une durée trop longue renvoie 400 au format problem+json.
```

Enfin, dans la matrice de traçabilité, ajoute :

```markdown
| prêt raisonnable | F-06 | RG-13 | US-09 | AC-11 | e2e | ADR-0002 |
```

### Vérification

```bash
python3 -c "import yaml; yaml.safe_load(open('openapi.yaml')); print('YAML OK')"
npm run lint
npm test
npm run build
```

Résultat attendu : `YAML OK`, puis tous les tests et le build passent.

### Ce que l'exercice apprend

Un dossier de conception n'est pas une collection de fichiers : c'est un
**réseau de décisions qui se répondent**. Changer une règle oblige à toucher
plusieurs documents. La matrice de traçabilité est ce qui rend ces impacts
visibles avant le code.

## 7. Pour aller plus loin

- **OpenAPI Specification 3.1.0** —
  <https://spec.openapis.org/oas/v3.1.0.html> — la référence pour écrire et
  relire `openapi.yaml`.
- **PostgreSQL — Constraints** —
  <https://www.postgresql.org/docs/current/ddl-constraints.html> — `CHECK`,
  `UNIQUE`, clés étrangères et contraintes d'exclusion.
- **OWASP ASVS 5.0.0** — <https://asvs.owasp.org/> — la liste de vérification de
  sécurité qui servira à partir de B03.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] Les tests e2e passent, car le chapitre ajoute une route.
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Aucun nom de ville ni de pays dans les exemples.
- [ ] Toutes les décisions sont « proposées, à valider par le décideur ».
- [ ] Les sources sont citées et libres.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [10 — Réservation et billetterie](../../exercices/10-reservation-billetterie.md) · **Étape suivante :** [B02 — Base de données, ORM et migrations](../B02-base-de-donnees-orm/GUIDE.md)
<!-- parcours-nav-footer:end -->
