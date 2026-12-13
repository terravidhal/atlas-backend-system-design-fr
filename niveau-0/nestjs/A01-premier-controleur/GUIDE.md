# A01 — Installer NestJS et écrire un premier contrôleur

<!-- parcours-nav:start -->
> **Tu es ici : étape 1 sur 47 du parcours.** Bloc : Projet A « Carnet », chapitre A01.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 2 h · **Prérequis** : aucun · **Livrable** : une API qui répond sur
> `GET /sante` avec `{"statut":"ok"}`.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] installer Node.js et la CLI NestJS, et vérifier leurs versions ;
- [ ] créer un projet avec `nest new` et expliquer les fichiers générés ;
- [ ] écrire un contrôleur qui répond à `GET /sante` ;
- [ ] raconter le cycle d'une requête dans NestJS ;
- [ ] écrire un test unitaire et un test e2e qui prouvent que la route existe ;
- [ ] lancer `npm ci && npm run start:dev` sur un dossier propre.

**Pourquoi ce chapitre existe.** Un backend commence par une question très
concrète : « est-ce que mon serveur répond ? ». Avant la base de données, avant
l'authentification, il faut une application qui démarre, une route qui répond et
un test qui le prouve. Ce chapitre installe ce socle minimum.

**Ce que l'on ne fait pas encore.** On ne valide pas les entrées (DTO, pipes),
on ne crée pas de service métier, on ne branche pas de base de données et on ne
gère pas l'authentification. Ces sujets arrivent dans les chapitres suivants. Ici,
on se concentre sur le chemin HTTP : une requête entre, un contrôleur répond.

**Comment lire ce chapitre.** Le dossier `A01-premier-controleur` est déjà prêt :
tu peux le lancer immédiatement. Les commandes de création sont expliquées pour
que tu puisses refaire le projet dans un dossier temporaire et comprendre ce que
la CLI a généré.

## 2. Arborescence

### 2.1 Ce que la CLI génère

`nest new` crée un projet complet. Les fichiers importants pour ce chapitre sont :

```text
a1-premier-controleur/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : déclare les modules utilisés
    app.controller.ts           exemple de contrôleur : GET /
    app.service.ts              exemple de service injecté
    app.controller.spec.ts      exemple de test unitaire
  test/
    app.e2e-spec.ts             exemple de test e2e
  package.json                  scripts et dépendances
  package-lock.json             verrou des dépendances (à commiter)
  tsconfig.json                 configuration TypeScript
  tsconfig.build.json           configuration du build
  nest-cli.json                 configuration de la CLI Nest
  vitest.config.ts              configuration des tests unitaires
  vitest.config.e2e.ts          configuration des tests e2e
  .oxlintrc.json                règles de lint
  .prettierrc                   règles de formatage
  .gitignore                    fichiers à ne jamais commiter
  README.md                     démarrage rapide (fourni par le chapitre)
  GUIDE.md                      ce cours
  LICENSE                       licence MIT
  ci-locale.yml                 exemple local de vérification du chapitre
```

La CLI peut aussi créer un `README.md` générique. Ce chapitre fournit son
propre `README.md` : c'est le seul document de démarrage utile ici.

### 2.2 Ce que ce chapitre ajoute

```text
src/
  sante/
    sante.module.ts             module de la route de santé
    sante.controller.ts         contrôleur : GET /sante
    sante.controller.spec.ts    test unitaire du contrôleur
test/
  sante.e2e-spec.ts             test e2e de GET /sante
```

Chaque ligne est expliquée dans la section 4. Si un fichier n'est pas expliqué
ici, il n'a rien à faire dans ce chapitre.

## 3. Les étapes — 1 commit = 1 étape

### Préparation — installer Node.js et la CLI

Node.js exécute le JavaScript côté serveur. npm est livré avec Node.js et
installe les paquets. La CLI NestJS est l'outil qui crée et lance un projet.

```bash
node --version
npm --version
```

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0**
est recommandé. Avec `nvm` :

```bash
nvm install 26
nvm use 26
nvm alias default 26
```

Sans `nvm`, installe Node depuis la page officielle :
<https://nodejs.org/en/download>.

Installe ensuite la CLI NestJS avec une version exacte :

```bash
npm install --global @nestjs/cli@12.0.15
nest --version
```

Si tu ne veux pas installer la CLI globalement, remplace `nest` par
`npx @nestjs/cli@12.0.15` dans les commandes suivantes. `npx` télécharge la CLI
dans un cache temporaire, puis l'exécute.

> **Pourquoi une version exacte ?** Une formation doit pouvoir être rejouée dans
> six mois. `latest` change sans prévenir. Les versions de ce chapitre sont
> listées dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md) et vérifiées avec
> `npm view`.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Créer le projet et figer les versions | `package.json`, `package-lock.json`, configuration | `npm ci` puis `npm run start:dev` | `chore(a1): initialize chapter project` |
| 2 | Ajouter le contrôleur de santé | `src/sante/sante.controller.ts` | `curl http://localhost:3000/sante` renvoie `404` (normal) | `feat(a1): add health controller` |
| 3 | Brancher le module de santé | `src/sante/sante.module.ts`, `src/app.module.ts` | `curl http://localhost:3000/sante` renvoie `200` | `feat(a1): register health module` |
| 4 | Tester le contrôleur en unitaire | `src/sante/sante.controller.spec.ts` | `npm run test:unit` | `test(a1): cover health controller` |
| 5 | Tester la route en e2e | `test/sante.e2e-spec.ts` | `npm test` | `test(a1): cover health route` |
| 6 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(a1): add chapter guide` |

### Détail de chaque étape

#### Étape 1 — Créer le projet et figer les versions

**But.** Obtenir un projet NestJS qui démarre, avec des versions exactes et un
verrou de dépendances reproductible.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
nest new a1-premier-controleur --package-manager npm --skip-git --strict --no-observe --skip-skills
```

La CLI met le nom du dossier en minuscules, car npm exige des noms de paquet en
minuscules. Le dossier de ce chapitre est ensuite renommé en
`A01-premier-controleur` :

```bash
mv a1-premier-controleur A01-premier-controleur
```

Les options utilisées :

- `--package-manager npm` : utilise npm et crée `package-lock.json` ;
- `--skip-git` : ne crée pas un deuxième dépôt Git dans le dossier ;
- `--strict` : active TypeScript en mode strict ;
- `--no-observe` : ne branche pas le service d'observation NestJS Observe, qui
  demanderait des clés et enverrait de la télémétrie.

**Ce qui change.** La CLI crée l'arborescence de la section 2.1. Dans ce dépôt,
le `package.json` généré est remplacé par une version aux **versions exactes** :
`@nestjs/core` `12.6.3`, `@nestjs/cli` `12.0.15`, TypeScript `6.0.3`, Vitest
`5.1.2`, etc. On supprime aussi les dépendances inutiles à ce chapitre, comme
`@nestjs/observe`.

Ensuite, on installe les dépendances pour créer `package-lock.json` :

```bash
npm install
```

> Dans le dossier fourni, le verrou existe déjà : utilise `npm ci`, pas
> `npm install`. `npm ci` installe exactement ce qui est dans le verrou.

**Vérification.**

```bash
cd A01-premier-controleur
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl http://localhost:3000/
```

Sortie attendue (le projet généré répond sur `/`) :

```text
Hello World!
```

**Commit.**

```bash
git add A01-premier-controleur
git commit -m "chore(a1): initialize chapter project"
```

#### Étape 2 — Ajouter le contrôleur de santé

**But.** Écrire une classe qui sait répondre à `GET /sante`.

**Ce qui change.** Création de `src/sante/sante.controller.ts`. Le fichier n'est
pas encore branché dans l'application : la route n'existe donc pas encore.

**Vérification.** Le serveur démarre, mais la route renvoie `404` :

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
git add A01-premier-controleur/src/sante/sante.controller.ts
git commit -m "feat(a1): add health controller"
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
git add A01-premier-controleur/src/sante/sante.module.ts A01-premier-controleur/src/app.module.ts
git commit -m "feat(a1): register health module"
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
Test Files  2 passed (2)
     Tests  2 passed (2)
```

Deux fichiers : le test de l'exemple généré et le test du contrôleur de santé.

**Commit.**

```bash
git add A01-premier-controleur/src/sante/sante.controller.spec.ts
git commit -m "test(a1): cover health controller"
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
Test Files  2 passed (2)
     Tests  2 passed (2)      (tests unitaires)

Test Files  2 passed (2)
     Tests  3 passed (3)      (tests e2e)
```

**Commit.**

```bash
git add A01-premier-controleur/test/sante.e2e-spec.ts
git commit -m "test(a1): cover health route"
```

#### Étape 6 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu
NestJS : démarrage en trois commandes, explication des fichiers, erreurs
fréquentes et exercice.

**Ce qui change.** Création de `README.md` et `GUIDE.md`.

**Vérification.** Les trois commandes de sortie doivent passer :

```bash
npm run lint
npm test
npm run build
```

**Commit.**

```bash
git add A01-premier-controleur/README.md A01-premier-controleur/GUIDE.md
git commit -m "docs(a1): add chapter guide"
```

## 4. Explication fichier par fichier

### 4.1 Le cycle d'une requête

Avant de lire le code, garde cette image : une requête HTTP traverse toujours
NestJS dans le même ordre. Les étapes qui ne sont pas encore utilisées dans ce
chapitre existent quand même ; elles ne font simplement rien.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant H as Serveur HTTP (Express)
    participant N as NestJS
    participant M as Middleware
    participant G as Guards
    participant I as Interceptors
    participant P as Pipes
    participant Ctl as Contrôleur
    participant S as Service

    C->>H: GET /sante
    H->>N: requête HTTP
    N->>M: middleware
    M->>G: guards (autorisation)
    G->>I: interceptors (avant)
    I->>P: pipes (validation, transformation)
    P->>Ctl: méthode du contrôleur
    Ctl->>S: appel éventuel d'un service
    S-->>Ctl: résultat
    Ctl-->>I: valeur de retour
    I-->>N: interceptors (après)
    N-->>H: réponse HTTP
    H-->>C: 200 + JSON

    Note over N: En cas d'erreur, un exception filter transforme<br/>l'exception en réponse HTTP.
```

Ce qui est vraiment actif dans A01 :

1. le **serveur HTTP** (Express, via `@nestjs/platform-express`) reçoit la
   requête ;
2. NestJS trouve la route grâce au décorateur `@Get()` du contrôleur ;
3. le **contrôleur** exécute `verifier()` et renvoie un objet JavaScript ;
4. NestJS sérialise cet objet en JSON et renvoie `200 OK`.

Les guards, pipes et interceptors seront ajoutés dans les chapitres suivants.
La documentation officielle du cycle complet est ici :
<https://docs.nestjs.com/faq/request-lifecycle>.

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
   graphe de modules, de contrôleurs et de services.
2. `app.listen(process.env.PORT ?? 3000)` : démarre l'écoute HTTP. `??` choisit
   `3000` si `PORT` n'est pas défini.
3. `await bootstrap()` : lance la fonction asynchrone. Sans `await`, une erreur
   au démarrage ne serait pas correctement remontée.

**À retenir.** `main.ts` ne contient pas de route. Il démarre l'application.

**Piège.** Le nom du fichier importé doit finir par `.js` en ESM, même si le
fichier source est `app.module.ts`. C'est la règle des imports Node.js en mode
`nodenext`.

### `src/app.module.ts`

**Rôle.** Module racine. Il déclare les modules que l'application utilise.

```ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { SanteModule } from './sante/sante.module.js';

// Le module racine est le point de départ de l'application.
// Un module n'est actif que s'il est importé ici : c'est le piège classique
// quand une route renvoie 404 alors que le contrôleur existe.
@Module({
  imports: [SanteModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

**Les lignes importantes.**

1. `imports: [SanteModule]` : rend le module de santé visible pour Nest.
2. `controllers: [AppController]` : garde l'exemple généré, qui répond sur `/`.
3. `providers: [AppService]` : déclare le service que `AppController` reçoit.

**À retenir.** Un module est une frontière. Un contrôleur déclaré dans un module
non importé n'est jamais enregistré.

**Piège.** Ajouter `SanteController` directement dans `AppModule` fonctionnerait,
mais casserait le découpage : le module `SanteModule` ne servirait plus à rien.
On préfère un module par sujet.

### `src/app.controller.ts` et `src/app.service.ts`

**Rôle.** Exemple fourni par `nest new`, conservé comme repère. Il montre une
route `GET /` dont la réponse vient d'un service.

```ts
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

// Exemple fourni par `nest new`. Il montre le chemin minimal :
// une route GET / dont la réponse vient d'un service injecté.
@Controller()
export class AppController {
  // Nest crée AppService et le passe au constructeur.
  // L'injection de dépendances sera expliquée en détail au chapitre A04.
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
```

```ts
import { Injectable } from '@nestjs/common';

// Un service contient du code réutilisable.
// Ici, la règle est triviale : renvoyer un texte fixe.
@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
```

**Les lignes importantes.**

1. `@Controller()` sans argument : la route de base est `/`.
2. `@Get()` : la méthode répond à une requête `GET`.
3. `constructor(private readonly appService: AppService)` : Nest injecte le
   service. On reverra ce mécanisme au chapitre A04.
4. `@Injectable()` : indique que la classe peut être fournie par le conteneur
   d'injection de Nest.

**À retenir.** Un contrôleur traduit HTTP en appel de code. Un service contient
le code réutilisable. Ici, la séparation est volontairement minuscule.

**Piège.** Ne mets pas de règle métier dans un contrôleur. Même pour un exemple,
la méthode délègue au service.

### `src/sante/sante.module.ts`

**Rôle.** Regrouper le contrôleur de santé dans un module dédié.

```ts
import { Module } from '@nestjs/common';
import { SanteController } from './sante.controller.js';

// Un module regroupe ce qui va ensemble : ici, le contrôleur de santé.
// Plus tard, il contiendra aussi les services et les dépôts du même domaine.
@Module({
  controllers: [SanteController],
})
export class SanteModule {}
```

**Les lignes importantes.**

1. `controllers: [SanteController]` : enregistre le contrôleur quand le module
   est importé.
2. `export class SanteModule {}` : la classe est vide pour l'instant, mais elle
   porte la frontière du domaine « santé ».

**À retenir.** Un module peut être petit. Son rôle est de rendre explicite ce
qui va ensemble.

**Piège.** Oublier d'importer `SanteModule` dans `AppModule` donne un `404`,
même si le contrôleur est parfait.

### `src/sante/sante.controller.ts`

**Rôle.** Répondre à `GET /sante`.

```ts
import { Controller, Get } from '@nestjs/common';

// Un contrôleur traduit une requête HTTP en appel de code.
// Il ne contient pas de règle métier : ici, la règle est volontairement triviale.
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
4. `: { statut: string }` : le type de retour est explicite, donc le compilateur
   vérifie la forme de la réponse.

**À retenir.** Le chemin final est la concaténation du préfixe du contrôleur et
du chemin de la méthode. `@Controller('sante')` + `@Get()` donne `/sante`.
`@Get('heure')` donnerait `/sante/heure`.

**Piège.** Deux `@Get()` identiques dans le même contrôleur créent une route en
double. NestJS démarre mais le comportement n'est pas celui attendu.

### `src/sante/sante.controller.spec.ts`

**Rôle.** Test unitaire du contrôleur, sans HTTP.

```ts
import { SanteController } from './sante.controller.js';

// Test unitaire : on teste le contrôleur seul, sans HTTP et sans Nest.
// C'est rapide, mais cela ne prouve pas que la route est bien branchée.
describe('SanteController', () => {
  it('retourne le statut ok', () => {
    const controleur = new SanteController();

    expect(controleur.verifier()).toEqual({ statut: 'ok' });
  });
});
```

**Les lignes importantes.**

1. `new SanteController()` : aucune dépendance à injecter, donc l'instanciation
   directe suffit.
2. `expect(...).toEqual(...)` : compare la structure complète de l'objet.

**À retenir.** Un test unitaire vérifie une règle isolée. Il ne remplace pas un
test e2e : il ne prouve pas que la route est branchée.

**Piège.** Un test unitaire vert ne garantit pas que `/sante` répond. C'est
exactement pour cela que l'étape 5 ajoute un test e2e.

### `test/sante.e2e-spec.ts`

**Rôle.** Test e2e : monte la vraie application et appelle la route HTTP.

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Test e2e : la vraie application est montée en mémoire, puis appelée en HTTP.
// Il prouve que la route existe et que le module est bien branché.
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

**Les lignes importantes.**

1. `Test.createTestingModule({ imports: [AppModule] })` : construit
   l'application complète, comme `main.ts`, mais sans ouvrir de port réseau.
2. `app.init()` : initialise les modules, contrôleurs et services.
3. `request(app.getHttpServer()).get('/sante')` : `supertest` appelle la route en
   mémoire. Aucun serveur séparé n'est nécessaire.
4. `afterAll` ferme l'application pour libérer les ressources.

**À retenir.** Un test e2e vérifie le contrat HTTP : code de statut, en-têtes et
corps. C'est le test qui prouve qu'un utilisateur peut réellement appeler la
route.

**Piège.** Si tu oublies `SanteModule` dans `AppModule`, ce test renvoie `404`.
C'est volontaire : le test attrape exactement l'erreur de branchement.

### `test/app.e2e-spec.ts`

**Rôle.** Test e2e de l'exemple généré. Il vérifie que `GET /` répond
`Hello World!`. Il est conservé pour montrer qu'un projet peut avoir plusieurs
tests e2e, chacun avec son propre fichier.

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

**À retenir.** Les versions sont écrites sans `^` ni `latest`. C'est une règle
du socle : un chapitre doit être reproductible.

**Piège.** Modifier `package.json` sans regénérer `package-lock.json` casse
`npm ci` en CI. Après une modification de dépendance, lance `npm install`, puis
commit les deux fichiers ensemble.

### `tsconfig.json` et `tsconfig.build.json`

**Rôle.** `tsconfig.json` configure TypeScript pour tout le projet ;
`tsconfig.build.json` restreint le build au dossier `src/`.

Points importants :

1. `module` et `moduleResolution` valent `nodenext` : le projet est en ESM, donc
   les imports relatifs finissent par `.js`.
2. `experimentalDecorators` et `emitDecoratorMetadata` sont activés : NestJS
   repose sur les décorateurs (`@Controller`, `@Get`, `@Module`).
3. `strict` est activé : TypeScript refuse les types implicites dangereux.
4. `tsconfig.build.json` exclut `test/` et les fichiers `*.spec.ts` du build de
   production.

**Piège.** Si tu enlèves `.js` d'un import relatif, le build peut passer mais
Node échoue au démarrage avec `ERR_MODULE_NOT_FOUND`.

### `vitest.config.ts` et `vitest.config.e2e.ts`

**Rôle.** Les tests unitaires et les tests e2e n'ont pas le même périmètre.

1. `vitest.config.ts` ne prend que `src/**/*.spec.ts`.
2. `vitest.config.e2e.ts` ne prend que `test/**/*.e2e-spec.ts` et laisse plus de
   temps aux hooks (`15 000 ms`).

**À retenir.** Séparer les deux configurations permet de lancer les tests e2e
seulement quand l'application complète est nécessaire.

### `.oxlintrc.json`, `.prettierrc` et la CI

**Rôle.** Garder un style homogène et attraper les erreurs simples.

- oxlint vérifie le code. La règle `typescript/no-floating-promises` interdit
  d'oublier `await` sur une promesse.
- Prettier formate les fichiers TypeScript.
- `ci-locale.yml` lance `npm ci`, `npm run lint`, `npm test` et
  `npm run build` sur Node 22, 24 et 26. C'est un exemple local : la CI réelle
  est `.github/workflows/ci.yml` à la racine du dépôt. Elle lit le Node de
  chaque chapitre dans son `.node-version` et ajoute `npm run typecheck`.

**À retenir.** La CI ne fait rien de magique : elle rejoue les commandes que tu
dois lancer en local.

### `.gitignore` et les secrets

**Rôle.** Empêcher de commiter `node_modules/`, `dist/`, les logs et les
fichiers `.env`.

Ce chapitre n'a besoin d'aucune variable secrète. `PORT` est facultatif et a une
valeur par défaut. Aucun fichier `.env` réel ne doit être créé ni commité.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `{"message":"Cannot GET /sante","error":"Not Found","statusCode":404}` | `SanteModule` n'est pas dans `imports` de `AppModule` | ajouter `SanteModule` dans `imports` |
| `Error: listen EADDRINUSE: address already in use :::3000` | un autre processus écoute déjà sur le port 3000 | lancer avec `PORT=3001 npm run start:dev` ou arrêter l'autre processus |
| `nest: command not found` | la CLI Nest n'est pas installée ou n'est pas dans le `PATH` | `npm install --global @nestjs/cli@12.0.15`, ou utiliser `npx @nestjs/cli@12.0.15` |
| `Error [ERR_MODULE_NOT_FOUND]: Cannot find module ...` | un import relatif n'a pas l'extension `.js`, ou le chemin est faux | écrire `./sante/sante.module.js` et vérifier le chemin |
| `TS2307: Cannot find module './sante.controller.js'` | fichier absent, mauvais dossier ou mauvaise casse | vérifier l'arborescence et la casse du nom |
| `npm ci` échoue avec `npm ci can only install packages when your package.json and package-lock.json are in sync` | `package-lock.json` absent ou périmé | lancer `npm install`, puis commiter `package.json` et `package-lock.json` |
| Le test e2e renvoie `404` alors que le test unitaire passe | le module n'est pas branché dans `AppModule` | ajouter `SanteModule` dans `imports`, puis relancer `npm test` |

### Le `404` sur une route qui existe

C'est l'erreur la plus fréquente de ce chapitre. Le message exact est :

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
au démarrage avec `ERR_MODULE_NOT_FOUND`. Vérifie ensuite avec :

```bash
npm run start
```

## 6. Exercice corrigé

### Énoncé

Ajouter une route `GET /sante/heure` qui renvoie l'heure courante au format
ISO 8601 :

```json
{ "heure": "2026-12-04T07:15:00.000Z" }
```

### Contraintes

- [ ] la route doit être testée en e2e ;
- [ ] aucune nouvelle dépendance ;
- [ ] le contrôleur reste mince : une ligne de retour, pas de logique lourde ;
- [ ] la route existante `GET /sante` doit continuer à fonctionner.

### Indice

`@Get('heure')` ajoute un segment après le préfixe `sante`. Pour produire une
date ISO 8601, `new Date().toISOString()` suffit.

### Correction

`src/sante/sante.controller.ts` :

```ts
import { Controller, Get } from '@nestjs/common';

@Controller('sante')
export class SanteController {
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }

  // Une route plus précise peut cohabiter avec la route racine du contrôleur.
  // On renvoie une chaîne ISO 8601, facile à parser côté client.
  @Get('heure')
  heure(): { heure: string } {
    return { heure: new Date().toISOString() };
  }
}
```

`test/sante-heure.e2e-spec.ts` :

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('GET /sante/heure (e2e)', () => {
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

  it('renvoie une heure ISO 8601', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante/heure');

    expect(reponse.status).toBe(200);
    expect(reponse.body.heure).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });
});
```

### Vérification

```bash
npm run test:e2e
```

Résultat attendu : tous les tests e2e passent, y compris les trois tests
existants. Tu peux aussi vérifier à la main :

```bash
npm run start:dev
curl -s http://localhost:3000/sante/heure
```

Exemple de sortie réelle :

```json
{"heure":"2026-12-04T07:16:15.982Z"}
```

### Ce que l'exercice apprend

Le chemin d'une route est composé par le préfixe du contrôleur et le chemin de
la méthode. Ajouter une route ne demande pas un nouveau module : tant que le
contrôleur est déjà branché, la nouvelle méthode est découverte automatiquement
par Nest. Et un test e2e vérifie le contrat HTTP, pas seulement la méthode.

## 7. Pour aller plus loin

- **NestJS — First steps** — <https://docs.nestjs.com/first-steps> — la page
  officielle qui reprend l'installation, la structure et le premier lancement.
- **NestJS — Controllers** — <https://docs.nestjs.com/controllers> — les
  décorateurs `@Controller`, `@Get`, `@Post` et la composition des chemins.
- **NestJS — Request lifecycle** — <https://docs.nestjs.com/faq/request-lifecycle>
  — l'ordre exact de middleware, guards, interceptors, pipes, contrôleur et
  filters, pour comprendre le schéma de la section 4.1.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] Les tests e2e passent, car le chapitre ajoute des routes.
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Les sources sont citées et libres.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [NestJS de zéro — formation backend](../README.md) · **Étape suivante :** [A02 — Routes, paramètres et corps de requête](../A02-routes-parametres-corps/GUIDE.md)
<!-- parcours-nav-footer:end -->
