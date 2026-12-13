# A02 — Routes, paramètres et corps de requête

<!-- parcours-nav:start -->
> **Tu es ici : étape 2 sur 47 du parcours.** Bloc : Projet A « Carnet », chapitre A02.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 3 h · **Prérequis** : chapitre A01 · **Livrable** : un CRUD de notes
> en mémoire, avec des tests unitaires et e2e.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre une route, un paramètre de chemin et un
      corps de requête ;
- [ ] choisir la méthode HTTP et le code de statut adaptés à chaque opération ;
- [ ] écrire un contrôleur qui reçoit `@Param()` et `@Body()` ;
- [ ] déplacer le stockage dans un service injecté ;
- [ ] répondre `404` quand une note n'existe pas ;
- [ ] couvrir chaque route avec un test e2e.

**Pourquoi ce chapitre existe.** Au chapitre A01, l'API savait seulement dire
« je vais bien ». Une vraie API doit lire des ressources, en créer, en modifier
et en supprimer. Ce chapitre montre le vocabulaire HTTP de base : une route, un
identifiant dans l'URL, un corps JSON et le bon code de réponse. On garde les
notes en mémoire pour rester concentré sur HTTP ; la base de données arrivera
dans le projet B.

**Ce que l'on ne fait pas encore.** On ne valide pas encore le corps de la
requête : si un client oublie `titre`, NestJS accepte quand même la note. C'est
volontaire, et c'est le sujet du chapitre A03. On ne branche pas de base de
données, on ne gère pas l'authentification et on ne découpe pas encore les
modules en couches profondes.

**Comment lire ce chapitre.** Le dossier `A02-routes-parametres-corps` contient
déjà le code final. Tu peux le lancer tout de suite, puis refaire les étapes
dans l'ordre pour comprendre comment on y arrive. Le code du chapitre A01 est
conservé : `GET /` et `GET /sante` fonctionnent toujours.

## 2. Arborescence

### 2.1 Ce que le chapitre A01 apporte

```text
src/
  main.ts                     point d'entrée
  app.module.ts               module racine
  app.controller.ts           GET /
  app.service.ts              service de l'exemple
  sante/                      GET /sante
test/
  app.e2e-spec.ts             test e2e de GET /
  sante.e2e-spec.ts           test e2e de GET /sante
```

Ces fichiers ne changent pas, sauf `app.module.ts` qui doit maintenant importer
le module des notes.

### 2.2 Ce que ce chapitre ajoute

```text
src/
  notes/
    note.interface.ts         types Note et DonneesNote
    notes.module.ts           module du domaine « notes »
    notes.controller.ts       routes HTTP du CRUD
    notes.service.ts          stockage en mémoire et règles simples
    notes.service.spec.ts     tests unitaires du service
test/
  notes.e2e-spec.ts           tests e2e du CRUD
```

Chaque fichier est expliqué dans la section 4. Si un fichier n'est pas expliqué
ici, il n'a rien à faire dans ce chapitre.

## 3. Les étapes — 1 commit = 1 étape

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir du code final du chapitre A01 | configuration et fichiers A01 | `npm ci` puis `npm run start:dev` | `chore(a2): initialize chapter from a1` |
| 2 | Ajouter le modèle et le service | `note.interface.ts`, `notes.service.ts` | `npm run test:unit` après l'étape 4 | `feat(a2): add in-memory notes service` |
| 3 | Exposer les routes et brancher le module | `notes.controller.ts`, `notes.module.ts`, `app.module.ts` | `curl http://localhost:3000/notes` | `feat(a2): expose notes crud routes` |
| 4 | Tester le service en unitaire | `notes.service.spec.ts` | `npm run test:unit` | `test(a2): cover notes service` |
| 5 | Tester les routes en e2e | `test/notes.e2e-spec.ts` | `npm test` | `test(a2): cover notes routes` |
| 6 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(a2): add chapter guide` |

### Détail de chaque étape

#### Étape 1 — Repartir du code final du chapitre A01

**But.** Obtenir un projet qui démarre, avec le code du chapitre précédent et
des versions figées.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
cp -r A01-premier-controleur A02-routes-parametres-corps
```

Puis, dans le nouveau dossier, on adapte le nom du paquet dans `package.json` :

```json
{
  "name": "a2-routes-parametres-corps",
  "description": "Chapitre A02 : routes, paramètres et corps de requête avec un CRUD de notes en mémoire"
}
```

**Ce qui change.** Le dossier contient tout le chapitre A01. On vérifie que le
projet démarre avant d'ajouter du code.

**Vérification.**

```bash
cd A02-routes-parametres-corps
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl -s http://localhost:3000/sante
```

```json
{"statut":"ok"}
```

**Commit.**

```bash
git add A02-routes-parametres-corps
git commit -m "chore(a2): initialize chapter from a1"
```

#### Étape 2 — Ajouter le modèle et le service

**But.** Décrire une note et créer un service qui la stocke en mémoire.

**Ce qui change.** Création de `src/notes/note.interface.ts` et de
`src/notes/notes.service.ts`. Le service n'est pas encore branché : aucune route
ne l'utilise.

**Vérification.** Le serveur démarre toujours. À cette étape, le service n'est
pas encore visible par HTTP. On le testera à l'étape 4.

**Commit.**

```bash
git add A02-routes-parametres-corps/src/notes/note.interface.ts A02-routes-parametres-corps/src/notes/notes.service.ts
git commit -m "feat(a2): add in-memory notes service"
```

#### Étape 3 — Exposer les routes et brancher le module

**But.** Traduire chaque opération du service en route HTTP, puis rendre le
module visible dans l'application.

**Ce qui change.** Création de `src/notes/notes.controller.ts` et de
`src/notes/notes.module.ts`. Modification de `src/app.module.ts` pour ajouter
`NotesModule` dans `imports`.

**Vérification.**

```bash
curl -s http://localhost:3000/notes
```

```json
[]
```

Puis on crée une note :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'
```

```json
{"id":1,"titre":"Courses","contenu":"Acheter du pain","creeLe":"...","modifieLe":"..."}
```

**Commit.**

```bash
git add A02-routes-parametres-corps/src/notes/notes.controller.ts A02-routes-parametres-corps/src/notes/notes.module.ts A02-routes-parametres-corps/src/app.module.ts
git commit -m "feat(a2): expose notes crud routes"
```

#### Étape 4 — Tester le service en unitaire

**But.** Prouver les règles de stockage sans démarrer HTTP : création, lecture,
remplacement, suppression et note absente.

**Ce qui change.** Création de `src/notes/notes.service.spec.ts`.

**Vérification.**

```bash
npm run test:unit
```

```text
Test Files  3 passed (3)
     Tests  9 passed (9)
```

Trois fichiers : les deux tests hérités de A01 et le nouveau test du service.

**Commit.**

```bash
git add A02-routes-parametres-corps/src/notes/notes.service.spec.ts
git commit -m "test(a2): cover notes service"
```

#### Étape 5 — Tester les routes en e2e

**But.** Prouver que chaque route existe, renvoie le bon code et le bon corps.

**Ce qui change.** Création de `test/notes.e2e-spec.ts`. Chaque test recrée
l'application pour repartir d'un stockage vide.

**Vérification.**

```bash
npm test
```

```text
Test Files  3 passed (3)
     Tests  9 passed (9)      (tests unitaires)

Test Files  3 passed (3)
     Tests  10 passed (10)    (tests e2e)
```

**Commit.**

```bash
git add A02-routes-parametres-corps/test/notes.e2e-spec.ts
git commit -m "test(a2): cover notes routes"
```

#### Étape 6 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu
NestJS : démarrage en deux commandes, explication des fichiers, erreurs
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
git add A02-routes-parametres-corps/README.md A02-routes-parametres-corps/GUIDE.md
git commit -m "docs(a2): add chapter guide"
```

## 4. Explication fichier par fichier

### 4.1 Le vocabulaire HTTP du chapitre

Une requête HTTP se lit comme une phrase :

```text
POST /notes/1?lang=fr
^    ^      ^     ^
|    |      |     |
|    |      |     paramètre de requête (query)
|    |      paramètre de chemin (path)
|    route
méthode HTTP
```

- **La méthode** dit ce que l'on veut faire : `GET` lit, `POST` crée, `PUT`
  remplace, `DELETE` supprime.
- **La route** dit sur quelle ressource on agit. Ici, la ressource est au
  pluriel : `/notes`.
- **Le paramètre de chemin** désigne une note précise : `/notes/1`.
- **Le corps** transporte les données envoyées par le client, en JSON pour une
  API REST.
- **Le code de statut** dit ce qui s'est passé : `200` OK, `201` créé, `204`
  supprimé sans contenu, `400` requête invalide, `404` ressource absente.

Dans cette API, `GET` et `DELETE` n'utilisent pas de corps : les données
utiles sont dans l'URL. C'est pour cela que le tableau des routes indique « — »
dans la colonne « Corps » pour ces deux méthodes.

### `src/notes/note.interface.ts`

**Rôle.** Décrire la forme d'une note et celle des données acceptées en entrée.

```ts
// Le modèle métier de ce chapitre : une note du carnet.
// Les noms métier restent en français, comme dans le reste de la formation.
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  creeLe: string;
  modifieLe: string;
}

// Les données qu'un client a le droit d'envoyer pour créer ou remplacer une note.
// Au chapitre A03, cette forme sera remplacée par des DTO validés à l'exécution.
export interface DonneesNote {
  titre: string;
  contenu: string;
}
```

**Les lignes importantes.**

1. `id`, `creeLe` et `modifieLe` sont calculés par le serveur : le client ne les
   envoie pas. C'est pour cela qu'ils ne sont pas dans `DonneesNote`.
2. Les dates sont des chaînes ISO 8601 (`2026-12-04T07:16:15.982Z`), faciles à
   transporter en JSON.
3. Une interface TypeScript disparaît à la compilation : elle aide seulement à
   écrire du code correct. Elle ne vérifie rien à l'exécution. Le chapitre A03
   ajoutera cette vérification avec des DTO et `class-validator`.

**À retenir.** On sépare ce que le serveur renvoie (`Note`) de ce que le client
a le droit d'envoyer (`DonneesNote`).

**Piège.** Si tu mets `id` dans `DonneesNote`, un client pourra proposer un
identifiant et entrer en conflit avec le compteur du serveur.

### `src/notes/notes.service.ts`

**Rôle.** Stocker les notes et appliquer les règles simples du CRUD.

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import type { DonneesNote, Note } from './note.interface.js';

@Injectable()
export class NotesService {
  private readonly notes: Note[] = [];
  private prochainId = 1;

  lister(): Note[] {
    return [...this.notes];
  }

  trouver(id: number): Note {
    const note = this.notes.find((candidate) => candidate.id === id);

    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = new Date().toISOString();

    const note: Note = {
      id: this.prochainId,
      titre: donnees.titre,
      contenu: donnees.contenu,
      creeLe: maintenant,
      modifieLe: maintenant,
    };

    this.prochainId += 1;
    this.notes.push(note);

    return note;
  }

  remplacer(id: number, donnees: DonneesNote): Note {
    const note = this.trouver(id);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.modifieLe = new Date().toISOString();

    return note;
  }

  supprimer(id: number): void {
    const index = this.notes.findIndex((candidate) => candidate.id === id);

    if (index === -1) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    this.notes.splice(index, 1);
  }
}
```

**Les lignes importantes.**

1. `@Injectable()` indique que Nest peut créer et fournir cette classe. Le
   contrôleur la recevra par son constructeur.
2. `private readonly notes: Note[] = []` est le stockage. Il vit tant que
   l'application tourne. Un redémarrage vide le tableau.
3. `lister()` renvoie `[...this.notes]`, une copie. Sans les crochets, un
   appelant pourrait modifier le tableau interne du service.
4. `trouver()` lève `NotFoundException`. NestJS transforme cette exception en
   réponse `404` avec un message JSON.
5. `creer()` incrémente `prochainId` après avoir construit la note. L'identifiant
   est donc unique tant que le serveur tourne.
6. `remplacer()` réutilise `trouver()` : la règle « la note doit exister » est
   écrite une seule fois.
7. `supprimer()` utilise `findIndex` puis `splice`. Si l'index vaut `-1`, la note
   n'existe pas et on répond `404`.

**À retenir.** Un service contient la logique réutilisable. Le contrôleur ne
doit pas savoir comment les notes sont stockées.

**Piège.** `lister()` renvoie une copie du tableau, mais les objets `Note` à
l'intérieur sont les mêmes. Pour ce chapitre, c'est suffisant. Une vraie
persistance résoudra ce problème autrement.

### `src/notes/notes.controller.ts`

**Rôle.** Déclarer les routes HTTP et déléguer au service.

```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import type { DonneesNote, Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  lister(): Note[] {
    return this.notesService.lister();
  }

  @Get(':id')
  trouver(@Param('id', ParseIntPipe) id: number): Note {
    return this.notesService.trouver(id);
  }

  @Post()
  creer(@Body() donnees: DonneesNote): Note {
    return this.notesService.creer(donnees);
  }

  @Put(':id')
  remplacer(
    @Param('id', ParseIntPipe) id: number,
    @Body() donnees: DonneesNote,
  ): Note {
    return this.notesService.remplacer(id, donnees);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  supprimer(@Param('id', ParseIntPipe) id: number): void {
    this.notesService.supprimer(id);
  }
}
```

**Les lignes importantes.**

1. `@Controller('notes')` préfixe toutes les routes par `/notes`.
2. `@Get()` sans argument répond à `GET /notes`. Le chemin final est la
   concaténation du préfixe et du décorateur de méthode.
3. `@Get(':id')` répond à `GET /notes/:id`. Les deux routes cohabitent :
   `/notes` et `/notes/1` sont différents.
4. `@Param('id', ParseIntPipe)` récupère le segment `:id` et le convertit en
   entier. `GET /notes/abc` répond `400` au lieu de chercher la note `"abc"`.
5. `@Body()` récupère le corps JSON. NestJS le parse déjà : on reçoit un objet
   JavaScript, pas une chaîne.
6. `@Post()` renvoie `201` par défaut. C'est le code attendu après une création.
7. `@Delete()` renvoie `200` par défaut. `@HttpCode(HttpStatus.NO_CONTENT)`
   force `204`, car une suppression n'a rien à renvoyer.
8. La méthode `supprimer()` ne fait pas `return` du résultat : elle renvoie
   `void`, et le corps de la réponse reste vide.

**À retenir.** Un contrôleur mince lit la requête, appelle le service et renvoie
le résultat. Il ne calcule pas les identifiants et ne stocke rien.

**Piège.** Si tu ajoutes plus tard une route fixe comme `GET /notes/statistiques`,
déclare-la **avant** `@Get(':id')`. Sinon, `:id` peut intercepter
`statistiques`. Garde toujours les routes fixes avant les routes paramétrées.

### `src/notes/notes.module.ts`

**Rôle.** Regrouper le contrôleur et le service du domaine « notes ».

```ts
import { Module } from '@nestjs/common';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

@Module({
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
```

**Les lignes importantes.**

1. `controllers` déclare les routes HTTP du module.
2. `providers` déclare les classes que Nest peut injecter. Ici, `NotesService`
   sera créé une fois et partagé à l'intérieur du module.

**À retenir.** Un module est une frontière. Le contrôleur et le service qui vont
ensemble vivent dans le même module.

**Piège.** Déclarer `NotesController` dans `AppModule` sans importer
`NotesModule` fonctionnerait, mais le service ne serait pas fourni au bon
endroit. On garde le découpage par domaine.

### `src/app.module.ts`

**Rôle.** Module racine : il rend les modules visibles pour Nest.

```ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { NotesModule } from './notes/notes.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [SanteModule, NotesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

**Les lignes importantes.**

1. `imports: [SanteModule, NotesModule]` active les deux modules.
2. `AppController` et `AppService` restent l'exemple du chapitre A01.

**À retenir.** Une route `404` alors que le contrôleur existe signifie presque
toujours que son module n'est pas importé ici.

**Piège.** Ajouter un module dans `imports` ne suffit pas si le fichier du module
n'est pas importé en haut du fichier avec la bonne extension `.js`.

### `src/notes/notes.service.spec.ts`

**Rôle.** Tester le service seul, sans HTTP.

```ts
import { NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service.js';

describe('NotesService', () => {
  let service: NotesService;

  beforeEach(() => {
    service = new NotesService();
  });

  it('crée une note avec un identifiant et des dates ISO', () => {
    const note = service.creer({
      titre: 'Courses',
      contenu: 'Acheter du pain et du café',
    });

    expect(note.id).toBe(1);
    expect(note.titre).toBe('Courses');
    expect(note.creeLe).toBe(note.modifieLe);
    expect(Number.isNaN(Date.parse(note.creeLe))).toBe(false);
  });
});
```

**Les lignes importantes.**

1. `new NotesService()` suffit : le service n'a aucune dépendance à injecter.
2. `beforeEach` recrée un service neuf pour chaque test. Un test ne dépend donc
   pas de l'ordre d'exécution.
3. `toThrow(NotFoundException)` vérifie le type de l'erreur, pas seulement le
   message. C'est plus robuste.

**À retenir.** Un test unitaire est rapide et isole une règle. Il ne prouve pas
que la route est branchée : c'est le rôle du test e2e.

**Piège.** Si tu réutilises le même service entre les tests, les identifiants
continuent d'augmenter et les assertions `id === 1` échouent.

### `test/notes.e2e-spec.ts`

**Rôle.** Monter l'application complète et appeler les routes avec `supertest`.

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Notes (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('crée une note et renvoie 201', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Courses', contenu: 'Acheter du pain' })
      .expect(201);

    expect(reponse.body).toMatchObject({ id: 1, titre: 'Courses' });
  });
});
```

**Les lignes importantes.**

1. `createTestingModule({ imports: [AppModule] })` construit la vraie
   application, avec les modules et l'injection de dépendances.
2. `beforeEach` évite qu'un test dépende des notes créées par un autre.
3. `request(app.getHttpServer()).post('/notes').send({...})` envoie un vrai
   corps JSON.
4. `afterEach` ferme l'application pour libérer les ressources.

**À retenir.** Un test e2e vérifie le contrat HTTP : route, méthode, code de
statut, en-têtes et corps.

**Piège.** Si tu oublies `NotesModule` dans `AppModule`, tous ces tests
renvoient `404`. C'est exactement l'erreur que le test doit attraper.

### `package.json`, `tsconfig.json` et les configurations

**Rôle.** Mêmes outils que le chapitre A01. Aucune nouvelle dépendance n'est
nécessaire : NestJS fournit `ParseIntPipe`, `NotFoundException` et les
décorateurs HTTP.

Points importants :

1. les versions restent exactes, sans `^` ni `latest` ;
2. le projet est en ESM, donc les imports relatifs finissent par `.js` ;
3. `npm test` lance les tests unitaires puis les tests e2e ;
4. `npm run lint` analyse `src/` et `test/` avec oxlint.

**Piège.** Modifier `package.json` sans régénérer `package-lock.json` casse
`npm ci`. Ici, aucune dépendance ne change, donc le verrou de A01 reste valide
après avoir changé le nom du paquet.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `{"message":"Cannot GET /notes","statusCode":404}` | `NotesModule` n'est pas dans `imports` de `AppModule` | ajouter `NotesModule` dans `imports` |
| `GET /notes/abc` renvoie `400` | `ParseIntPipe` refuse un identifiant non numérique | utiliser un identifiant entier, par exemple `/notes/1` |
| `GET /notes/1` renvoie `404` après un redémarrage | le stockage est en mémoire et a été vidé | recréer la note ; ce comportement est normal |
| Le corps reçu est vide alors que le client envoie du JSON | l'en-tête `Content-Type: application/json` manque | ajouter l'en-tête dans `curl` ou dans le client |
| `POST /notes` répond `201` avec `titre: null` | le corps est incomplet ; A02 ne valide pas encore | c'est corrigé au chapitre A03 |
| `Error [ERR_MODULE_NOT_FOUND]` | un import relatif n'a pas l'extension `.js` | écrire `./notes.service.js` |
| `EADDRINUSE: address already in use :::3000` | un autre processus écoute sur le port 3000 | lancer avec `PORT=3001 npm run start:dev` |
| Les tests e2e renvoient `404` mais les tests unitaires passent | le module n'est pas branché dans `AppModule` | ajouter `NotesModule` dans `imports` |

### Le `404` sur `/notes`

Message exact :

```json
{"message":"Cannot GET /notes","error":"Not Found","statusCode":404}
```

Cause : le module n'est pas importé. Vérifie `src/app.module.ts` :

```ts
imports: [SanteModule, NotesModule],
```

Puis relance et vérifie :

```bash
curl -s http://localhost:3000/notes
```

Tu dois obtenir `[]` ou la liste des notes.

### Le `400` sur `/notes/abc`

Message exact :

```json
{"message":"Validation failed (numeric string is expected)","error":"Bad Request","statusCode":400}
```

Cause : `ParseIntPipe` convertit le paramètre en entier. `abc` n'est pas un
entier, donc NestJS refuse la requête avant d'appeler le contrôleur.

Correction : appeler la route avec un identifiant numérique :

```bash
curl -s http://localhost:3000/notes/1
```

### Le corps JSON vide

Si `curl` n'envoie pas `Content-Type: application/json`, NestJS ne sait pas que
le corps est du JSON. La bonne commande est :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'
```

Vérifie ensuite avec :

```bash
curl -s http://localhost:3000/notes
```

### Les notes disparaissent

Ce n'est pas une erreur : `NotesService` garde les notes dans un tableau. Un
redémarrage de `npm run start:dev` crée un nouveau service et vide le tableau.
Le projet B remplacera ce stockage par une base de données.

## 6. Exercice corrigé

### Énoncé

Ajouter un filtre de recherche à la liste : `GET /notes?recherche=pain` doit
renvoyer seulement les notes dont le titre ou le contenu contient le mot
`pain`, sans tenir compte de la casse.

### Contraintes

- [ ] la recherche est facultative : sans `recherche`, la route renvoie tout ;
- [ ] la recherche ne modifie pas le stockage ;
- [ ] la route doit être testée en e2e ;
- [ ] aucune nouvelle dépendance ;
- [ ] le contrôleur reste mince : il passe le paramètre au service.

### Indice

Le décorateur `@Query('recherche')` lit un paramètre de requête. Côté service,
`toLowerCase()` et `includes()` suffisent.

### Correction

`src/notes/notes.controller.ts` :

```ts
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import type { DonneesNote, Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  // `recherche` vient de l'URL : /notes?recherche=pain
  @Get()
  lister(@Query('recherche') recherche?: string): Note[] {
    return this.notesService.lister(recherche);
  }

  // ... le reste du contrôleur ne change pas
}
```

`src/notes/notes.service.ts` :

```ts
lister(recherche?: string): Note[] {
  const notes = [...this.notes];

  if (!recherche) {
    return notes;
  }

  const terme = recherche.toLowerCase();

  return notes.filter(
    (note) =>
      note.titre.toLowerCase().includes(terme) ||
      note.contenu.toLowerCase().includes(terme),
  );
}
```

`test/notes-recherche.e2e-spec.ts` :

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('GET /notes?recherche= (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('filtre les notes sur le titre ou le contenu', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Courses', contenu: 'Acheter du pain' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Travail', contenu: 'Préparer la réunion' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes?recherche=PAIN')
      .expect(200);

    expect(reponse.body).toHaveLength(1);
    expect(reponse.body[0].titre).toBe('Courses');
  });

  it('renvoie tout quand la recherche est absente', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Une', contenu: 'Première' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes')
      .expect(200);

    expect(reponse.body).toHaveLength(1);
  });
});
```

### Vérification

```bash
npm run test:e2e
```

Résultat attendu : tous les tests e2e passent, y compris les nouveaux. À la
main :

```bash
npm run start:dev
```

Puis, dans un second terminal :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'
curl -s "http://localhost:3000/notes?recherche=PAIN"
```

```json
[{"id":1,"titre":"Courses","contenu":"Acheter du pain","creeLe":"...","modifieLe":"..."}]
```

### Ce que l'exercice apprend

Un paramètre de requête (`@Query`) ne désigne pas une ressource, il modifie la
façon de la lire. Le contrôleur le transmet au service, qui garde la règle de
filtrage. C'est la même séparation que pour `@Param` et `@Body` : HTTP d'un
côté, logique métier de l'autre.

## 7. Pour aller plus loin

- **NestJS — Controllers** — <https://docs.nestjs.com/controllers> — les
  décorateurs `@Get`, `@Post`, `@Param`, `@Body`, `@Query` et les codes de
  statut.
- **NestJS — Pipes** — <https://docs.nestjs.com/pipes> — le rôle de
  `ParseIntPipe`, puis de `ValidationPipe` au chapitre A03.
- **MDN — Méthodes HTTP** — <https://developer.mozilla.org/fr/docs/Web/HTTP/Methods>
  — la signification de `GET`, `POST`, `PUT` et `DELETE`.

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

**Étape précédente :** [A01 — Installer NestJS et écrire un premier contrôleur](../A01-premier-controleur/GUIDE.md) · **Étape suivante :** [A03 — Validation avec DTO et pipes](../A03-validation-dto-pipes/GUIDE.md)
<!-- parcours-nav-footer:end -->
