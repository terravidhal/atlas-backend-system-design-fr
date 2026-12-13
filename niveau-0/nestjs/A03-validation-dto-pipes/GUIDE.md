# A03 — Validation avec DTO et pipes

<!-- parcours-nav:start -->
> **Tu es ici : étape 3 sur 47 du parcours.** Bloc : Projet A « Carnet », chapitre A03.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 3 h · **Prérequis** : chapitre A02 · **Livrable** : un CRUD de notes
> qui refuse les corps invalides avec un `400` lisible et testé.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer pourquoi une interface TypeScript ne protège pas une API à
      l'exécution ;
- [ ] écrire un DTO avec `class-validator` ;
- [ ] brancher un `ValidationPipe` global qui fonctionne aussi dans les tests ;
- [ ] produire une erreur `400` qui indique le champ fautif et un message en
      français ;
- [ ] refuser les champs inconnus ;
- [ ] tester les cas d'erreur en e2e.

**Pourquoi ce chapitre existe.** Au chapitre A02, l'API acceptait n'importe quel
corps JSON. Un client pouvait envoyer une note sans titre, ou envoyer un nombre
à la place d'une chaîne. TypeScript ne protège pas contre cela : ses types
disparaissent à la compilation, et le client n'est pas obligé de respecter ton
code. Une API doit vérifier les données **à l'exécution**, avant de les utiliser.

**Ce que l'on ne fait pas encore.** On ne persiste pas les notes dans une base,
on ne fait pas d'authentification et on ne construit pas encore un format
d'erreur normalisé pour toute l'API (le format RFC 9457 arrive plus tard dans le
parcours). Ici, on se concentre sur une chose : refuser proprement une entrée
invalide.

**Comment lire ce chapitre.** Le dossier `A03-validation-dto-pipes` contient déjà
le code final. Tu peux le lancer tout de suite, puis refaire les étapes dans
l'ordre. Le code du chapitre A02 est conservé : le CRUD et la route `/sante`
fonctionnent toujours.

## 2. Arborescence

### 2.1 Ce que le chapitre A02 apporte

```text
src/
  notes/
    note.interface.ts         types Note et DonneesNote
    notes.module.ts           module du domaine « notes »
    notes.controller.ts       routes HTTP du CRUD
    notes.service.ts          stockage en mémoire
    notes.service.spec.ts     tests unitaires du service
test/
  notes.e2e-spec.ts           tests e2e du CRUD
```

### 2.2 Ce que ce chapitre ajoute

```text
src/
  common/
    validation.pipe.ts        fabrique du ValidationPipe et format d'erreur
  notes/
    dto/
      create-note.dto.ts      règles de validation d'une création
      update-note.dto.ts      règles de validation d'un remplacement
test/
  notes-validation.e2e-spec.ts tests e2e des erreurs 400
```

`src/app.module.ts` et `src/notes/notes.controller.ts` sont modifiés. Le service
et le modèle ne changent pas : la validation vit à l'entrée HTTP, pas dans le
stockage.

## 3. Les étapes — 1 commit = 1 étape

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir du code final du chapitre A02 | configuration et fichiers A02 | `npm ci` puis `npm run start:dev` | `chore(a3): initialize chapter from a2` |
| 2 | Ajouter les dépendances et les DTO | `package.json`, `package-lock.json`, `dto/*.ts` | `npm run build` | `feat(a3): add note DTOs with validation rules` |
| 3 | Brancher le `ValidationPipe` global | `validation.pipe.ts`, `app.module.ts` | `npm run start:dev` démarre | `feat(a3): register global validation pipe` |
| 4 | Utiliser les DTO dans le contrôleur | `notes.controller.ts` | un corps incomplet renvoie `400` | `refactor(a3): use DTOs in notes controller` |
| 5 | Tester les erreurs en e2e | `notes-validation.e2e-spec.ts` | `npm test` | `test(a3): cover validation errors` |
| 6 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(a3): add chapter guide` |

### Détail de chaque étape

#### Étape 1 — Repartir du code final du chapitre A02

**But.** Obtenir un projet qui démarre, avec le CRUD des notes du chapitre
précédent et des versions figées.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
cp -r A02-routes-parametres-corps A03-validation-dto-pipes
```

Puis, dans le nouveau dossier, on adapte le nom du paquet dans `package.json` :

```json
{
  "name": "a3-validation-dto-pipes",
  "description": "Chapitre A03 : validation des entrées avec DTO, class-validator et ValidationPipe"
}
```

**Ce qui change.** Le dossier contient tout le chapitre A02. On vérifie que le
projet démarre avant d'ajouter la validation.

**Vérification.**

```bash
cd A03-validation-dto-pipes
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl -s http://localhost:3000/notes
```

```json
[]
```

**Commit.**

```bash
git add A03-validation-dto-pipes
git commit -m "chore(a3): initialize chapter from a2"
```

#### Étape 2 — Ajouter les dépendances et les DTO

**But.** Décrire le corps accepté par l'API avec des classes et des décorateurs
lus à l'exécution.

**Commande.**

```bash
npm install class-validator@0.15.1 class-transformer@0.5.1
```

Pourquoi deux paquets ?

- `class-validator` fournit les décorateurs (`@IsString`, `@IsNotEmpty`,
  `@MaxLength`) et la fonction de validation ;
- `class-transformer` est utilisé par `ValidationPipe` pour transformer la
  valeur reçue vers le type du DTO.

**Ce qui change.** Création de `src/notes/dto/create-note.dto.ts` et de
`src/notes/dto/update-note.dto.ts`. Le contrôleur n'utilise pas encore ces
classes : aucune validation n'est active à cette étape.

**Vérification.**

```bash
npm run build
npm ls class-validator class-transformer
```

```text
a3-validation-dto-pipes@0.1.0 /chemin/vers/A03-validation-dto-pipes
├─┬ @nestjs/common@12.6.3
│ ├── class-transformer@0.5.1 deduped
│ └── class-validator@0.15.1 deduped
├── class-transformer@0.5.1
└── class-validator@0.15.1
```

**Commit.**

```bash
git add A03-validation-dto-pipes/package.json A03-validation-dto-pipes/package-lock.json A03-validation-dto-pipes/src/notes/dto
git commit -m "feat(a3): add note DTOs with validation rules"
```

#### Étape 3 — Brancher le `ValidationPipe` global

**But.** Faire lire les décorateurs des DTO à chaque requête, et transformer
les erreurs en réponse lisible.

**Ce qui change.** Création de `src/common/validation.pipe.ts`. Modification de
`src/app.module.ts` pour fournir `APP_PIPE`.

**Vérification.** Le serveur démarre toujours :

```bash
npm run start:dev
```

À cette étape, le contrôleur utilise encore `DonneesNote` (une interface). Le
pipe est actif mais ne trouve aucun décorateur à valider : le comportement ne
change pas encore. C'est normal.

**Commit.**

```bash
git add A03-validation-dto-pipes/src/common/validation.pipe.ts A03-validation-dto-pipes/src/app.module.ts
git commit -m "feat(a3): register global validation pipe"
```

#### Étape 4 — Utiliser les DTO dans le contrôleur

**But.** Remplacer les types `DonneesNote` du contrôleur par `CreateNoteDto` et
`UpdateNoteDto`. C'est le changement qui active réellement la validation.

**Ce qui change.** `src/notes/notes.controller.ts` importe les DTO et les
utilise dans `@Body()`.

**Vérification.**

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"contenu":"Acheter du pain"}'
```

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "La requête contient des données invalides.",
  "details": [
    {
      "champ": "titre",
      "messages": [
        "Le titre ne doit pas dépasser 120 caractères.",
        "Le titre est obligatoire.",
        "Le titre doit être une chaîne de caractères."
      ]
    }
  ]
}
```

**Commit.**

```bash
git add A03-validation-dto-pipes/src/notes/notes.controller.ts
git commit -m "refactor(a3): use DTOs in notes controller"
```

#### Étape 5 — Tester les erreurs en e2e

**But.** Prouver que chaque règle produit un `400` avec le bon champ et le bon
message, et qu'un corps valide continue de fonctionner.

**Ce qui change.** Création de `test/notes-validation.e2e-spec.ts`.

**Vérification.**

```bash
npm test
```

```text
Test Files  3 passed (3)
     Tests  9 passed (9)      (tests unitaires)

Test Files  4 passed (4)
     Tests  18 passed (18)    (tests e2e)
```

**Commit.**

```bash
git add A03-validation-dto-pipes/test/notes-validation.e2e-spec.ts
git commit -m "test(a3): cover validation errors"
```

#### Étape 6 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu
`class-validator` : démarrage, explication des fichiers, erreurs fréquentes et
exercice.

**Ce qui change.** Création de `README.md` et `GUIDE.md`.

**Vérification.** Les trois commandes de sortie doivent passer :

```bash
npm run lint
npm test
npm run build
```

**Commit.**

```bash
git add A03-validation-dto-pipes/README.md A03-validation-dto-pipes/GUIDE.md
git commit -m "docs(a3): add chapter guide"
```

## 4. Explication fichier par fichier

### 4.1 Interface TypeScript ou DTO ?

Au chapitre A02, le contrôleur recevait ceci :

```ts
interface DonneesNote {
  titre: string;
  contenu: string;
}

@Post()
creer(@Body() donnees: DonneesNote): Note {
  return this.notesService.creer(donnees);
}
```

Le problème : `DonneesNote` n'existe plus à l'exécution. Le navigateur ou `curl`
peut envoyer `{}`, `{ "titre": 42 }` ou `{ "titre": "", "contenu": "" }` : le
contrôleur reçoit quand même un objet et le service le stocke. TypeScript a
seulement aidé à écrire le code, il n'a rien vérifié sur la requête réelle.

Un **DTO** (Data Transfer Object) est une **classe** décorée. Une classe existe
à l'exécution, donc NestJS peut lire ses métadonnées et demander à
`class-validator` de vérifier les valeurs.

```text
Requête HTTP
   │
   ▼
ValidationPipe ──► lit les décorateurs du DTO
   │
   ├── données invalides ──► 400 avec `details`
   │
   └── données valides ─────► contrôleur
```

### `src/notes/dto/create-note.dto.ts`

**Rôle.** Décrire et valider le corps d'une création de note.

```ts
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateNoteDto {
  @IsString({ message: 'Le titre doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le titre est obligatoire.' })
  @MaxLength(120, {
    message: 'Le titre ne doit pas dépasser 120 caractères.',
  })
  titre: string;

  @IsString({ message: 'Le contenu doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le contenu est obligatoire.' })
  @MaxLength(5000, {
    message: 'Le contenu ne doit pas dépasser 5000 caractères.',
  })
  contenu: string;
}
```

**Les lignes importantes.**

1. `export class` : c'est une classe, pas une interface. Elle existe à
   l'exécution.
2. `@IsString()` vérifie que la valeur est une chaîne. Un nombre `42` est
   refusé.
3. `@IsNotEmpty()` refuse `""`, `null` et `undefined`. Sans lui, une chaîne vide
   passerait `@IsString`.
4. `@MaxLength(120)` limite la taille. On évite ainsi qu'un client envoie un
   texte immense.
5. `message` remplace le message anglais par défaut. Un message clair vaut mieux
   qu'un `titre must be a string`.
6. Les décorateurs s'exécutent tous. Pour un champ absent, tu peux donc recevoir
   plusieurs messages (`maxLength`, `isNotEmpty`, `isString`). C'est normal :
   chaque règle dit ce qu'elle attend.

**À retenir.** Un DTO décrit le contrat d'entrée. Il ne contient pas de logique
métier et ne parle pas à la base de données.

**Piège.** Si tu écris `titre?: string`, le champ devient optionnel pour
TypeScript, mais `@IsNotEmpty()` continue de le refuser s'il est absent. Pour un
vrai champ optionnel, il faut ajouter `@IsOptional()` (voir l'exercice).

### `src/notes/dto/update-note.dto.ts`

**Rôle.** Décrire le corps d'un remplacement (`PUT`).

```ts
import { CreateNoteDto } from './create-note.dto.js';

export class UpdateNoteDto extends CreateNoteDto {}
```

**Les lignes importantes.**

1. `extends CreateNoteDto` hérite des propriétés et des décorateurs.
2. `class-validator` lit aussi les décorateurs hérités : les règles de création
   s'appliquent au remplacement.
3. On garde une classe séparée pour pouvoir modifier les règles de `PUT` plus
   tard sans changer `POST`.

**À retenir.** Un DTO peut hériter d'un autre DTO. C'est utile quand deux
contrats partagent les mêmes champs.

**Piège.** Si tu remplaces `extends` par un type (`type UpdateNoteDto =
CreateNoteDto`), tu perds la classe et donc les métadonnées. `ValidationPipe`
ne pourra plus valider.

### `src/common/validation.pipe.ts`

**Rôle.** Configurer `ValidationPipe` et transformer les erreurs en réponse
lisible.

```ts
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

function formaterErreurs(
  erreurs: ValidationError[],
): Array<{ champ: string; messages: string[] }> {
  return erreurs.map((erreur) => ({
    champ: erreur.property,
    messages: Object.entries(erreur.constraints ?? {}).map(
      ([regle, message]) =>
        regle === 'whitelistValidation'
          ? `Le champ « ${erreur.property} » n'est pas autorisé.`
          : message,
    ),
  }));
}

export function creerValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (erreurs) =>
      new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'La requête contient des données invalides.',
        details: formaterErreurs(erreurs),
      }),
  });
}
```

**Les lignes importantes.**

1. `whitelist: true` supprime les propriétés qui ne sont pas déclarées dans le
   DTO.
2. `forbidNonWhitelisted: true` va plus loin : au lieu d'ignorer un champ
   inconnu, elle répond `400`. C'est plus strict et plus sûr.
3. `transform: true` demande à `class-transformer` de convertir la valeur vers
   le type attendu. Pour des chaînes, l'effet est limité, mais l'option sera
   indispensable pour les nombres et les booléens.
4. `exceptionFactory` remplace la réponse d'erreur par défaut. On garde le code
   HTTP `400`, mais on choisit le corps.
5. `erreur.property` est le nom du champ fautif. `erreur.constraints` contient
   les messages des règles qui ont échoué.
6. Le cas `whitelistValidation` est le seul message encore en anglais fourni par
   `class-validator` ; on le traduit nous-mêmes.
7. `new BadRequestException({...})` avec un objet utilise cet objet comme corps
   de réponse. C'est pour cela que le JSON contient exactement `statusCode`,
   `error`, `message` et `details`.

**À retenir.** Un pipe transforme ou valide une valeur avant qu'elle n'atteigne
le contrôleur. `ValidationPipe` est le pipe fourni par NestJS pour les DTO.

**Piège.** `statut` et `status` ne sont pas la même chose. Le format ci-dessus
garde `statusCode` pour rester proche de la réponse par défaut de NestJS. Si tu
changes les noms, pense à mettre à jour les tests et la documentation.

### `src/app.module.ts`

**Rôle.** Brancher le pipe global et importer les modules.

```ts
import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { creerValidationPipe } from './common/validation.pipe.js';
import { NotesModule } from './notes/notes.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [SanteModule, NotesModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useFactory: creerValidationPipe,
    },
  ],
})
export class AppModule {}
```

**Les lignes importantes.**

1. `APP_PIPE` vient de `@nestjs/core`, pas de `@nestjs/common`. C'est une erreur
   d'import fréquente.
2. `provide: APP_PIPE` déclare un pipe global au niveau du module racine.
3. `useFactory: creerValidationPipe` appelle notre fonction qui renvoie une
   instance configurée.
4. Ce branchement dans `AppModule` est volontaire. Si on utilisait
   `app.useGlobalPipes()` dans `main.ts`, les tests e2e qui créent l'application
   avec `Test.createTestingModule` ne passeraient pas par `main.ts` et
   n'auraient pas la validation.

**À retenir.** Un pipe global déclaré comme provider est visible partout, y
compris dans les tests qui importent `AppModule`.

**Piège.** Déclarer le pipe dans `main.ts` **et** dans `AppModule` peut exécuter
la validation deux fois. Choisis un seul endroit.

### `src/notes/notes.controller.ts`

**Rôle.** Déclarer les routes et recevoir des DTO validés.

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
import { CreateNoteDto } from './dto/create-note.dto.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import type { Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  creer(@Body() donnees: CreateNoteDto): Note {
    return this.notesService.creer(donnees);
  }

  @Put(':id')
  remplacer(
    @Param('id', ParseIntPipe) id: number,
    @Body() donnees: UpdateNoteDto,
  ): Note {
    return this.notesService.remplacer(id, donnees);
  }

  // ... les routes GET et DELETE ne changent pas
}
```

**Les lignes importantes.**

1. `@Body() donnees: CreateNoteDto` indique à NestJS le type runtime à valider.
2. Si la validation échoue, `ValidationPipe` lève une `BadRequestException`
   avant d'appeler `creer()`. La méthode n'est même pas exécutée.
3. Si la validation réussit, `donnees` est un objet `CreateNoteDto` avec
   seulement `titre` et `contenu`.
4. Le service accepte toujours `DonneesNote`. Un DTO qui a les mêmes champs est
   structurellement compatible : on ne couple pas le service au monde HTTP.

**À retenir.** Le contrôleur reçoit un objet déjà validé. Il n'a pas besoin de
vérifier `if (!donnees.titre)`.

**Piège.** Si tu gardes `@Body() donnees: DonneesNote` (l'interface), NestJS ne
sait pas quelle classe valider. La validation ne s'applique pas.

### `test/notes-validation.e2e-spec.ts`

**Rôle.** Prouver les cas d'erreur et le cas valide.

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Validation des notes (e2e)', () => {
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

  it('refuse une création sans titre', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ contenu: 'Un contenu valide' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'titre',
          messages: expect.arrayContaining(['Le titre est obligatoire.']),
        }),
      ]),
    );
  });
});
```

**Les lignes importantes.**

1. Le test importe `AppModule`, donc il hérite du `APP_PIPE` : la validation est
   la même qu'en production.
2. `.expect(400)` vérifie le code HTTP.
3. `details` est un tableau : on cherche un objet dont `champ` vaut `titre`.
4. `expect.arrayContaining` évite de figer l'ordre exact des messages, qui peut
   varier selon les décorateurs.

**À retenir.** Un test de validation vérifie trois choses : le code `400`, le
champ fautif et le message utile.

**Piège.** Si tu testes seulement `reponse.status`, tu ne prouves pas que le
client peut comprendre l'erreur. Vérifie aussi `details`.

### `package.json` et les dépendances

**Rôle.** Ajouter les deux paquets de validation avec des versions exactes.

```json
{
  "dependencies": {
    "class-transformer": "0.5.1",
    "class-validator": "0.15.1"
  }
}
```

**À retenir.** `class-validator` valide, `class-transformer` transforme.
`ValidationPipe` utilise les deux.

**Piège.** Installer seulement `class-validator` peut suffire pour des chaînes,
mais `transform: true` a besoin de `class-transformer`. Installe les deux.

### `src/notes/note.interface.ts` et `src/notes/notes.service.ts`

Ces fichiers ne changent pas. `Note` décrit la ressource renvoyée, et le service
garde les notes en mémoire. La validation est une responsabilité de la couche
HTTP, pas du stockage.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Un corps invalide renvoie `201` au lieu de `400` | le contrôleur utilise encore l'interface `DonneesNote` | utiliser `CreateNoteDto` et `UpdateNoteDto` dans `@Body()` |
| Le test e2e ne valide rien alors que le serveur valide | le pipe est branché seulement dans `main.ts` | utiliser `APP_PIPE` dans `AppModule` |
| `Nest can't resolve dependencies of the APP_PIPE` | `APP_PIPE` est importé depuis `@nestjs/common` | importer `APP_PIPE` depuis `@nestjs/core` |
| Un champ inconnu est accepté | `forbidNonWhitelisted` est absent ou à `false` | ajouter `whitelist: true` et `forbidNonWhitelisted: true` |
| Le message d'un champ inconnu reste en anglais | le cas `whitelistValidation` n'est pas traduit | garder la traduction dans `formaterErreurs` |
| `Cannot find module 'class-validator'` | dépendance non installée ou verrou périmé | `npm install`, puis commiter `package.json` et `package-lock.json` |
| `Cannot find module 'class-transformer'` | `transform: true` sans `class-transformer` | installer `class-transformer@0.5.1` |
| Un champ absent produit trois messages | `@IsString`, `@IsNotEmpty` et `@MaxLength` échouent tous | c'est normal ; le client peut afficher le premier ou les regrouper |
| `Error [ERR_MODULE_NOT_FOUND]` | un import relatif n'a pas l'extension `.js` | écrire `./dto/create-note.dto.js` |
| `EADDRINUSE: address already in use :::3000` | un autre processus écoute sur le port 3000 | lancer avec `PORT=3001 npm run start:dev` |

### Un corps invalide est accepté

Si `POST /notes` avec `{"contenu":"..."}` renvoie `201`, la validation n'est
pas active. Vérifie d'abord le contrôleur :

```ts
@Post()
creer(@Body() donnees: CreateNoteDto): Note {
  return this.notesService.creer(donnees);
}
```

Puis vérifie que `AppModule` fournit bien `APP_PIPE` :

```ts
providers: [
  AppService,
  {
    provide: APP_PIPE,
    useFactory: creerValidationPipe,
  },
],
```

Relance et vérifie :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"contenu":"Acheter du pain"}'
```

Tu dois obtenir `400` avec `details`.

### Le test e2e ne valide pas

Les tests e2e n'exécutent pas `main.ts`. Ils créent l'application avec
`Test.createTestingModule({ imports: [AppModule] })`. Si le pipe est configuré
avec `app.useGlobalPipes()` dans `main.ts`, le test ne le voit pas. La solution
est de le déclarer dans `AppModule` avec `APP_PIPE`, comme dans ce chapitre.

### `APP_PIPE` introuvable

Le message ressemble à :

```text
TS2305: Module '"@nestjs/common"' has no exported member 'APP_PIPE'.
```

`APP_PIPE` est exporté par `@nestjs/core` :

```ts
import { APP_PIPE } from '@nestjs/core';
```

### Trois messages pour un champ absent

Pour `{"contenu":"..."}`, le champ `titre` est absent. `class-validator`
exécute les trois règles :

- `@MaxLength` échoue car la valeur n'est pas une chaîne assez courte ;
- `@IsNotEmpty` échoue car la valeur est absente ;
- `@IsString` échoue car la valeur n'est pas une chaîne.

C'est normal. Le client peut afficher tous les messages ou seulement le plus
utile. Si tu veux un seul message par champ, tu peux écrire un validateur
personnalisé plus tard, mais ce n'est pas nécessaire pour ce chapitre.

### Le champ inconnu reste en anglais

Sans traduction, `class-validator` renvoie un message comme :

```text
property extra should not exist
```

Notre `formaterErreurs` remplace ce cas par :

```text
Le champ « extra » n'est pas autorisé.
```

Vérifie que la condition `regle === 'whitelistValidation'` est bien présente.

## 6. Exercice corrigé

### Énoncé

Ajouter un champ optionnel `epinglee` à la création d'une note :

- `epinglee` est un booléen ;
- s'il est absent, la note vaut `false` ;
- s'il est présent mais n'est pas un booléen, l'API répond `400` avec un message
  en français ;
- le champ apparaît dans la réponse.

### Contraintes

- [ ] `epinglee` reste optionnel : un corps avec seulement `titre` et `contenu`
      doit continuer à fonctionner ;
- [ ] la note renvoyée contient `epinglee` ;
- [ ] un test e2e couvre le cas valide et le cas invalide ;
- [ ] aucune nouvelle dépendance ;
- [ ] le service garde les notes en mémoire.

### Indice

`@IsOptional()` de `class-validator` ignore les règles suivantes quand la valeur
est `undefined`. Ajoute ensuite `@IsBoolean()`.

### Correction

`src/notes/note.interface.ts` :

```ts
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  epinglee: boolean;
  creeLe: string;
  modifieLe: string;
}

export interface DonneesNote {
  titre: string;
  contenu: string;
  epinglee?: boolean;
}
```

`src/notes/dto/create-note.dto.ts` :

```ts
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateNoteDto {
  @IsString({ message: 'Le titre doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le titre est obligatoire.' })
  @MaxLength(120, {
    message: 'Le titre ne doit pas dépasser 120 caractères.',
  })
  titre: string;

  @IsString({ message: 'Le contenu doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le contenu est obligatoire.' })
  @MaxLength(5000, {
    message: 'Le contenu ne doit pas dépasser 5000 caractères.',
  })
  contenu: string;

  // `@IsOptional()` laisse passer `undefined`, mais pas `null` ni "oui".
  @IsOptional()
  @IsBoolean({ message: 'Le champ « epinglee » doit être un booléen.' })
  epinglee?: boolean;
}
```

`src/notes/notes.service.ts`, dans `creer()` :

```ts
const note: Note = {
  id: this.prochainId,
  titre: donnees.titre,
  contenu: donnees.contenu,
  // Si le client n'envoie pas le champ, on choisit une valeur par défaut.
  epinglee: donnees.epinglee ?? false,
  creeLe: maintenant,
  modifieLe: maintenant,
};
```

`test/notes-epinglee.e2e-spec.ts` :

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Champ epinglee (e2e)', () => {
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

  it('vaut false par défaut', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Titre', contenu: 'Contenu' })
      .expect(201);

    expect(reponse.body.epinglee).toBe(false);
  });

  it('accepte true', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Titre', contenu: 'Contenu', epinglee: true })
      .expect(201);

    expect(reponse.body.epinglee).toBe(true);
  });

  it('refuse une valeur qui n’est pas un booléen', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Titre', contenu: 'Contenu', epinglee: 'oui' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'epinglee',
          messages: expect.arrayContaining([
            'Le champ « epinglee » doit être un booléen.',
          ]),
        }),
      ]),
    );
  });
});
```

### Vérification

```bash
npm test
```

Résultat attendu : les tests existants passent toujours, et les trois nouveaux
tests aussi. À la main :

```bash
npm run start:dev
```

Puis :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain","epinglee":true}'
```

```json
{"id":1,"titre":"Courses","contenu":"Acheter du pain","epinglee":true,"creeLe":"...","modifieLe":"..."}
```

### Ce que l'exercice apprend

`@IsOptional()` rend un champ facultatif sans désactiver les autres règles
lorsqu'il est présent. C'est la bonne façon de gérer un champ optionnel : le
DTO reste strict, mais toutes les combinaisons valides sont acceptées. Le
service, lui, choisit une valeur par défaut quand le champ est absent.

## 7. Pour aller plus loin

- **NestJS — Validation** — <https://docs.nestjs.com/techniques/validation> —
  la référence officielle : `ValidationPipe`, `whitelist`, `transform`,
  `exceptionFactory` et validation des paramètres.
- **class-validator** — <https://github.com/typestack/class-validator> — la liste
  complète des décorateurs (`@IsEmail`, `@IsUUID`, `@Min`, `@Matches`, etc.) et
  la validation personnalisée.
- **class-transformer** — <https://github.com/typestack/class-transformer> —
  comment transformer les valeurs reçues (`@Type`, `@Transform`) quand un DTO
  contient des nombres, des dates ou des objets imbriqués.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] Les tests e2e passent, car le chapitre ajoute des routes et des erreurs.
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

**Étape précédente :** [A02 — Routes, paramètres et corps de requête](../A02-routes-parametres-corps/GUIDE.md) · **Étape suivante :** [A04 — Services, dépôt et injection de dépendances](../A04-services-depot-injection/GUIDE.md)
<!-- parcours-nav-footer:end -->
