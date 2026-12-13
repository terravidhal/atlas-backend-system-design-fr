# A04 — Services, dépôt et injection de dépendances

<!-- parcours-nav:start -->
> **Tu es ici : étape 4 sur 47 du parcours.** Bloc : Projet A « Carnet », chapitre A04.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : chapitre A03 · **Livrable** : un CRUD de notes
> dont le service dépend d'une interface de dépôt, testé avec un faux dépôt.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer ce qu'est une dépendance et pourquoi on ne l'instancie pas à la
      main dans le service ;
- [ ] distinguer le rôle du contrôleur, du service et du dépôt ;
- [ ] écrire une interface de dépôt et une implémentation en mémoire ;
- [ ] utiliser un jeton `Symbol` pour injecter une interface ;
- [ ] enregistrer un provider avec `provide` et `useClass` ;
- [ ] remplacer ce provider par un faux dépôt dans un test unitaire ;
- [ ] remplacer un provider dans un test e2e avec `overrideProvider`.

**Pourquoi ce chapitre existe.** Au chapitre A03, `NotesService` créait lui-même
son tableau et gérait à la fois les règles (404, dates, identifiants) et le
stockage. Tant que tout tient dans un fichier, cela reste lisible. Mais le jour
où l'on veut tester les règles sans base, changer de stockage ou réutiliser le
service ailleurs, ce mélange devient un obstacle.

On sépare donc deux responsabilités :

- le **service** décide **quoi faire** : créer une note avec un identifiant et
  des dates, refuser une note absente, etc. ;
- le **dépôt** décide **où et comment stocker** : un tableau maintenant, une base
  plus tard.

Le service ne construit plus son dépôt. Il le **reçoit** : c'est l'injection de
dépendances.

**Ce que l'on ne fait pas encore.** On ne branche pas PostgreSQL, on ne fait pas
d'authentification et on ne découpe pas encore l'application en plusieurs
modules métier. Le chapitre A05 s'occupe du découpage en modules et du partage de
providers. Ici, on reste sur un seul domaine : les notes.

**Comment lire ce chapitre.** Le dossier `A04-services-depot-injection` contient
le code final. Tu peux le lancer tout de suite, puis refaire les étapes dans
l'ordre. Le contrat HTTP ne change pas : seules l'organisation interne et les
tests changent.

## 2. Arborescence

```text
A04-services-depot-injection/
  src/
    main.ts                       crée l'application et écoute sur un port
    app.module.ts                 module racine et ValidationPipe global
    app.controller.ts             route d'exemple GET /
    app.service.ts                service de l'exemple
    sante/
      sante.controller.ts         route GET /sante
      sante.module.ts             module de la route de santé
    common/
      validation.pipe.ts          ValidationPipe global hérité d'A03
    notes/
      note.interface.ts           types Note et DonneesNote
      depot-notes.ts              interface DepotNotes + jeton DEPOT_NOTES
      depot-notes.memoire.ts      implémentation en mémoire du dépôt
      notes.service.ts            règles du cas d'usage
      notes.service.spec.ts       tests unitaires avec un faux dépôt
      notes.controller.ts         routes HTTP
      notes.module.ts             assemblage des providers
      dto/
        create-note.dto.ts        règles de validation d'une création
        update-note.dto.ts        règles de validation d'un remplacement
  test/
    app.e2e-spec.ts               test de la route d'exemple
    sante.e2e-spec.ts             test de GET /sante
    notes.e2e-spec.ts             tests du CRUD
    notes-validation.e2e-spec.ts  tests des erreurs 400
    notes-injection.e2e-spec.ts   test du remplacement du dépôt
    support/
      faux-depot-notes.ts         doublure utilisée par les tests e2e
  package.json
  package-lock.json
  GUIDE.md
```

Chaque fichier important est expliqué dans la section 4.

## 3. Les étapes — 1 commit = 1 étape

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir du code final du chapitre A03 | configuration et fichiers A03 | `npm ci` puis `npm run start:dev` | `chore(a4): initialize chapter from a3` |
| 2 | Décrire le dépôt et l'implémenter en mémoire | `depot-notes.ts`, `depot-notes.memoire.ts` | `npm run typecheck` | `feat(a4): add notes repository abstraction` |
| 3 | Injecter le dépôt dans le service | `notes.service.ts`, `notes.module.ts` | `npm run start:dev` démarre | `refactor(a4): inject notes repository into service` |
| 4 | Tester le service avec un faux dépôt | `notes.service.spec.ts` | `npm run test:unit` | `test(a4): cover notes service with fake repository` |
| 5 | Remplacer le provider dans un test e2e | `test/support/faux-depot-notes.ts`, `test/notes-injection.e2e-spec.ts` | `npm run test:e2e` | `test(a4): override notes repository in e2e` |
| 6 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(a4): add chapter guide` |

### Détail de chaque étape

#### Étape 1 — Repartir du code final du chapitre A03

**But.** Obtenir un projet qui démarre, avec le CRUD validé du chapitre A03 et
des versions figées.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
cp -r A03-validation-dto-pipes A04-services-depot-injection
```

Puis, dans le nouveau dossier, on adapte le nom du paquet :

```json
{
  "name": "a4-services-depot-injection",
  "description": "Chapitre A04 : services, dépôt et injection de dépendances"
}
```

**Ce qui change.** Le dossier contient tout le chapitre A03. On vérifie que le
projet démarre avant de déplacer du code.

**Vérification.**

```bash
cd A04-services-depot-injection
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
git add A04-services-depot-injection
git commit -m "chore(a4): initialize chapter from a3"
```

#### Étape 2 — Décrire le dépôt et l'implémenter en mémoire

**But.** Séparer le stockage des règles du service.

**Ce qui change.**

- création de `src/notes/depot-notes.ts` : l'interface et le jeton
  `DEPOT_NOTES` ;
- création de `src/notes/depot-notes.memoire.ts` : une implémentation qui garde
  les notes dans un tableau ;
- `src/notes/note.interface.ts` ne change pas de forme, seuls les commentaires
  sont adaptés.

À cette étape, le service utilise encore son ancien tableau : rien ne change
encore pour l'utilisateur.

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add A04-services-depot-injection/src/notes/depot-notes.ts \
        A04-services-depot-injection/src/notes/depot-notes.memoire.ts \
        A04-services-depot-injection/src/notes/note.interface.ts
git commit -m "feat(a4): add notes repository abstraction"
```

#### Étape 3 — Injecter le dépôt dans le service

**But.** Faire dire au service « j'ai besoin d'un dépôt » au lieu de créer son
stockage lui-même, puis brancher le provider dans le module.

**Ce qui change.**

- `src/notes/notes.service.ts` reçoit `DepotNotes` dans son constructeur ;
- `src/notes/notes.module.ts` enregistre `NotesService` et le provider
  `DEPOT_NOTES` avec `useClass`.

**Vérification.** Le serveur démarre et le CRUD fonctionne :

```bash
npm run start:dev
```

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Après injection","contenu":"Toujours en mémoire"}'
```

```json
{"id":1,"titre":"Après injection","contenu":"Toujours en mémoire","creeLe":"...","modifieLe":"..."}
```

**Commit.**

```bash
git add A04-services-depot-injection/src/notes/notes.service.ts \
        A04-services-depot-injection/src/notes/notes.module.ts
git commit -m "refactor(a4): inject notes repository into service"
```

#### Étape 4 — Tester le service avec un faux dépôt

**But.** Prouver les règles du service sans démarrer Nest et sans dépendre de
l'implémentation mémoire.

**Ce qui change.** `src/notes/notes.service.spec.ts` construit un
`FauxDepotNotes` local qui respecte l'interface, puis passe ce faux au service :

```ts
const depot = new FauxDepotNotes();
const service = new NotesService(depot);
```

**Vérification.**

```bash
npm run test:unit
```

```text
Test Files  3 passed (3)
     Tests  8 passed (8)
```

**Commit.**

```bash
git add A04-services-depot-injection/src/notes/notes.service.spec.ts
git commit -m "test(a4): cover notes service with fake repository"
```

#### Étape 5 — Remplacer le provider dans un test e2e

**But.** Prouver que Nest utilise réellement le provider qu'on lui donne, et que
l'application entière fonctionne avec un autre dépôt.

**Ce qui change.**

- `test/support/faux-depot-notes.ts` : le faux dépôt partagé par les tests e2e ;
- `test/notes-injection.e2e-spec.ts` : un test qui importe `AppModule`, puis
  remplace seulement `DEPOT_NOTES`.

```ts
const moduleFixture = await Test.createTestingModule({
  imports: [AppModule],
})
  .overrideProvider(DEPOT_NOTES)
  .useValue(fauxDepot)
  .compile();
```

**Vérification.**

```bash
npm run test:e2e
```

```text
Test Files  5 passed (5)
     Tests  20 passed (20)
```

**Commit.**

```bash
git add A04-services-depot-injection/test/support/faux-depot-notes.ts \
        A04-services-depot-injection/test/notes-injection.e2e-spec.ts
git commit -m "test(a4): override notes repository in e2e"
```

#### Étape 6 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais écrit de
provider NestJS : démarrage, explications, erreurs fréquentes et exercice.

**Vérification.** Les trois commandes de sortie doivent passer :

```bash
npm run lint
npm test
npm run build
```

**Commit.**

```bash
git add A04-services-depot-injection/README.md A04-services-depot-injection/GUIDE.md
git commit -m "docs(a4): add chapter guide"
```

## 4. Explication fichier par fichier

### Le trajet d'une requête dans ce chapitre

```mermaid
flowchart LR
    C["Client HTTP"] --> Ctl["NotesController"]
    Ctl --> Svc["NotesService"]
    Svc --> Int["DepotNotes<br/>(interface)"]
    Int --> Mem["DepotNotesMemoire"]
    Svc --> Err["NotFoundException<br/>404"]
```

Le contrôleur ne connaît ni le tableau ni la future base. Le service connaît
l'interface. Seul le module sait quelle implémentation est branchée.

### `src/notes/depot-notes.ts`

**Rôle.** Décrire ce que le service attend du stockage, et fournir le jeton
d'injection.

```ts
import type { Note } from './note.interface.js';

// Un jeton d'injection est une valeur unique qui sert de nom au provider.
export const DEPOT_NOTES = Symbol('DEPOT_NOTES');

// Le service dépend de cette interface, jamais de la classe concrète.
export interface DepotNotes {
  lister(): Note[];
  trouver(id: number): Note | undefined;
  prochainId(): number;
  ajouter(note: Note): Note;
  enregistrer(note: Note): Note;
  supprimer(id: number): boolean;
}
```

**Les lignes importantes.**

1. `Symbol('DEPOT_NOTES')` crée une valeur unique. Deux Symbols différents ne
   sont jamais égaux, même s'ils ont le même texte. On évite ainsi qu'un autre
   provider nommé `'DEPOT_NOTES'` prenne la place du nôtre par erreur.
2. `interface DepotNotes` décrit les méthodes nécessaires. Une interface
   n'existe pas à l'exécution : elle ne sert qu'à TypeScript.
3. `trouver` renvoie `Note | undefined` : le dépôt dit honnêtement qu'il peut ne
   rien trouver. C'est le service qui transformera cela en `404`.
4. `prochainId()` est une petite fuite du stockage dans le service. Elle est
   assumée pour ce chapitre : elle permet au service de créer une note complète
   avant de l'envoyer au dépôt. Un modèle plus avancé confierait l'identifiant à
   la base (voir « Pour aller plus loin »).

**À retenir.** Une interface décrit un contrat. Le service dépend du contrat, pas
de l'implémentation.

**Piège.** Si tu oublies d'exporter `DEPOT_NOTES`, le module ne peut pas
l'utiliser comme clé de provider. L'erreur est un import introuvable, pas une
erreur d'injection.

### `src/notes/depot-notes.memoire.ts`

**Rôle.** Implémenter le contrat avec un tableau en mémoire.

```ts
import { Injectable } from '@nestjs/common';
import type { DepotNotes } from './depot-notes.js';
import type { Note } from './note.interface.js';

@Injectable()
export class DepotNotesMemoire implements DepotNotes {
  private readonly notes: Note[] = [];
  private prochain = 1;

  lister(): Note[] {
    return [...this.notes];
  }

  trouver(id: number): Note | undefined {
    return this.notes.find((note) => note.id === id);
  }

  prochainId(): number {
    return this.prochain;
  }

  ajouter(note: Note): Note {
    this.notes.push(note);
    this.prochain += 1;
    return note;
  }

  enregistrer(note: Note): Note {
    return note;
  }

  supprimer(id: number): boolean {
    const index = this.notes.findIndex((note) => note.id === id);

    if (index === -1) {
      return false;
    }

    this.notes.splice(index, 1);
    return true;
  }
}
```

**Les lignes importantes.**

1. `implements DepotNotes` oblige TypeScript à vérifier que toutes les méthodes
   du contrat sont présentes avec le bon type. Si tu en oublies une, le build
   échoue.
2. `@Injectable()` indique à Nest que cette classe peut être construite par le
   conteneur. Nest peut aussi instancier une classe sans ce décorateur dans
   certains cas, mais le décorateur rend l'intention explicite.
3. `lister()` renvoie une copie (`[...this.notes]`) pour que l'appelant ne
   modifie pas le tableau interne.
4. `enregistrer()` ne fait rien de spécial en mémoire, car l'objet est déjà dans
   le tableau. Une implémentation SQL ferait un `UPDATE`.
5. `supprimer()` renvoie `false` quand l'identifiant est absent. Le service
   transforme ce `false` en `NotFoundException`.

**À retenir.** L'implémentation peut changer sans toucher au service, tant que
le contrat est respecté.

**Piège.** Ne renvoie jamais directement `this.notes` : un appelant pourrait
faire `service.lister().push(...)` et modifier le stockage sans passer par le
dépôt.

### `src/notes/notes.service.ts`

**Rôle.** Porter les règles du cas d'usage et orchestrer le dépôt.

```ts
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DEPOT_NOTES } from './depot-notes.js';
import type { DepotNotes } from './depot-notes.js';
import type { DonneesNote, Note } from './note.interface.js';

@Injectable()
export class NotesService {
  constructor(
    @Inject(DEPOT_NOTES) private readonly depot: DepotNotes,
  ) {}

  lister(): Note[] {
    return this.depot.lister();
  }

  trouver(id: number): Note {
    const note = this.depot.trouver(id);

    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = new Date().toISOString();

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      titre: donnees.titre,
      contenu: donnees.contenu,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  remplacer(id: number, donnees: DonneesNote): Note {
    const note = this.trouver(id);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.modifieLe = new Date().toISOString();

    return this.depot.enregistrer(note);
  }

  supprimer(id: number): void {
    const supprimee = this.depot.supprimer(id);

    if (!supprimee) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }
  }
}
```

**Les lignes importantes.**

1. `@Inject(DEPOT_NOTES)` est indispensable. `DepotNotes` est une interface :
   elle disparaît à la compilation, donc Nest ne peut pas l'utiliser comme clé.
   Le jeton, lui, existe à l'exécution.
2. `private readonly depot` est une propriété du service. `readonly` empêche de
   remplacer le dépôt après la construction.
3. `trouver()` contient la règle métier « une note absente est un 404 ». Le
   dépôt ne connaît pas HTTP et ne lève pas cette exception.
4. `creer()` fabrique l'objet complet (identifiant, dates) puis le confie au
   dépôt. Le service décide, le dépôt stocke.
5. `remplacer()` réutilise `trouver()`, ce qui évite de dupliquer la règle du
   404.
6. `supprimer()` teste le booléen renvoyé par le dépôt.

**À retenir.** Un service peut dépendre d'autres providers. Il les déclare dans
son constructeur ; Nest les fournit à la création.

**Piège.** Si tu écris `private readonly depot: DepotNotes` sans `@Inject`,
Nest essaie de construire une classe nommée `DepotNotes`. Comme c'est une
interface, il échoue avec un message du type
`Nest can't resolve dependencies of the NotesService (?, ...)`.

### `src/notes/notes.module.ts`

**Rôle.** Assembler les providers et dire quelle implémentation correspond au
jeton.

```ts
import { Module } from '@nestjs/common';
import { DEPOT_NOTES } from './depot-notes.js';
import { DepotNotesMemoire } from './depot-notes.memoire.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

@Module({
  controllers: [NotesController],
  providers: [
    NotesService,
    {
      provide: DEPOT_NOTES,
      useClass: DepotNotesMemoire,
    },
  ],
})
export class NotesModule {}
```

**Les lignes importantes.**

1. `providers: [NotesService]` est la forme courte. Nest crée une instance et
   l'utilise quand un constructeur demande `NotesService`.
2. `provide: DEPOT_NOTES` choisit la clé demandée par le service.
3. `useClass: DepotNotesMemoire` dit à Nest : « pour cette clé, construis un
   `DepotNotesMemoire` ».
4. Le module est le seul endroit qui connaît l'implémentation concrète. C'est
   exactement ce qu'on veut : on pourra la remplacer ici, sans toucher au
   service ni au contrôleur.

**À retenir.** Un provider personnalisé associe une clé (`provide`) à une façon
de construire la valeur (`useClass`, `useValue`, `useFactory` ou `useExisting`).

**Piège.** Si le provider n'est pas dans `providers`, Nest ne peut pas résoudre
`DEPOT_NOTES`. Le message ressemble à :

```text
Nest can't resolve dependencies of the NotesService (Symbol(DEPOT_NOTES), ?).
Please make sure that the argument DEPOT_NOTES at index [0] is available in the NotesModule context.
```

### `src/notes/notes.controller.ts`

**Rôle.** Traduire HTTP en appels de service. Il ne change pas par rapport au
chapitre A03.

```ts
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  lister(): Note[] {
    return this.notesService.lister();
  }

  @Post()
  creer(@Body() donnees: CreateNoteDto): Note {
    return this.notesService.creer(donnees);
  }
}
```

**À retenir.** Le contrôleur ne sait pas que le service utilise un dépôt. Il
appelle une méthode, c'est tout.

### `src/notes/notes.service.spec.ts`

**Rôle.** Tester les règles du service avec une doublure.

```ts
class FauxDepotNotes implements DepotNotes {
  readonly notes: Note[] = [];
  readonly idsDemandes: number[] = [];
  readonly notesEnregistrees: Note[] = [];
  prochainIdentifiant = 1;

  lister(): Note[] {
    return [...this.notes];
  }

  trouver(id: number): Note | undefined {
    this.idsDemandes.push(id);
    return this.notes.find((note) => note.id === id);
  }

  prochainId(): number {
    return this.prochainIdentifiant;
  }

  ajouter(note: Note): Note {
    this.notes.push(note);
    this.prochainIdentifiant += 1;
    return note;
  }

  enregistrer(note: Note): Note {
    this.notesEnregistrees.push(note);
    return note;
  }

  supprimer(id: number): boolean {
    const index = this.notes.findIndex((note) => note.id === id);

    if (index === -1) {
      return false;
    }

    this.notes.splice(index, 1);
    return true;
  }
}

describe('NotesService avec un faux dépôt', () => {
  let depot: FauxDepotNotes;
  let service: NotesService;

  beforeEach(() => {
    depot = new FauxDepotNotes();
    service = new NotesService(depot);
  });

  it('lève une NotFoundException quand le dépôt ne trouve rien', () => {
    expect(() => service.trouver(7)).toThrow(NotFoundException);
    expect(depot.idsDemandes).toContain(7);
  });
});
```

**Les lignes importantes.**

1. Le faux dépôt respecte la même interface que le vrai. Il peut donc être
   passé au constructeur sans erreur de type.
2. `idsDemandes` et `notesEnregistrees` enregistrent les appels. On peut ainsi
   vérifier non seulement le résultat, mais aussi que le service a bien demandé
   la bonne chose.
3. Le test unitaire ne démarre pas Nest et n'ouvre pas de port. Il est rapide et
   précis.
4. `new NotesService(depot)` fonctionne parce que le constructeur est public et
   attend une interface. C'est l'avantage d'avoir séparé le contrat du
   stockage.

**À retenir.** Un faux dépôt n'est pas un mock magique : c'est une petite classe
qui respecte le contrat et permet d'observer les interactions. On préfère un
faux lisible à une simulation complète.

**Piège.** Si tu ajoutes une méthode à `DepotNotes` et que tu oublies de
l'implémenter dans le faux, TypeScript te le signale avec
`Class 'FauxDepotNotes' incorrectly implements interface 'DepotNotes'`.

### `test/notes-injection.e2e-spec.ts`

**Rôle.** Prouver que le provider peut être remplacé dans l'application
complète.

```ts
const moduleFixture: TestingModule = await Test.createTestingModule({
  imports: [AppModule],
})
  .overrideProvider(DEPOT_NOTES)
  .useValue(fauxDepot)
  .compile();

app = moduleFixture.createNestApplication();
await app.init();
```

**Les lignes importantes.**

1. On importe le vrai `AppModule` : contrôleur, service, validation et routes
   sont ceux de l'application.
2. `overrideProvider(DEPOT_NOTES)` cible uniquement ce provider.
3. `useValue(fauxDepot)` fournit une instance déjà construite.
4. L'ordre compte : `overrideProvider` doit être appelé **avant** `.compile()`.
5. Le test peut alors vérifier que `fauxDepot.notes` a reçu la note créée par
   HTTP.

**À retenir.** `overrideProvider` est l'outil officiel de Nest pour remplacer une
dépendance dans un test d'intégration ou e2e.

**Piège.** Si tu oublies `.compile()`, la méthode suivante n'existe pas. Si tu
appelles `overrideProvider` après `compile()`, le remplacement est ignoré.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Nest can't resolve dependencies of the NotesService (?, ...)` | `@Inject(DEPOT_NOTES)` absent ou provider non enregistré | ajouter l'import et le provider dans le module |
| `Nest can't resolve dependencies ... Symbol(DEPOT_NOTES)` | le provider n'est pas dans `providers` | ajouter `{ provide: DEPOT_NOTES, useClass: DepotNotesMemoire }` |
| `Cannot find module './depot-notes'` | import relatif sans extension `.js` | écrire `./depot-notes.js` |
| `Class 'FauxDepotNotes' incorrectly implements interface 'DepotNotes'` | une méthode du contrat manque | ajouter la méthode ou corriger sa signature |
| Le test unitaire ne compile pas | le constructeur du service a changé | passer le faux dépôt dans `new NotesService(depot)` |
| `overrideProvider` semble sans effet | appel après `compile()` | appeler `overrideProvider` avant `.compile()` |
| Une note absente renvoie `500` | le dépôt lève une erreur inattendue ou le service ne teste pas `undefined` | garder `if (!note) throw new NotFoundException(...)` |
| `Cannot find name 'DEPOT_NOTES'` | import oublié | `import { DEPOT_NOTES } from './depot-notes.js';` |
| Le serveur ne démarre pas, port occupé | un autre processus écoute sur 3000 | lancer `PORT=3001 npm run start:dev` |

### `Nest can't resolve dependencies of the NotesService`

Le message complet ressemble à :

```text
Nest can't resolve dependencies of the NotesService (?, Symbol(DEPOT_NOTES)).
Please make sure that the argument DEPOT_NOTES at index [0] is available in the NotesModule context.
```

Trois causes possibles :

1. le provider `DEPOT_NOTES` n'est pas déclaré dans `NotesModule` ;
2. le service n'a pas `@Inject(DEPOT_NOTES)` ;
3. le module n'est pas importé par `AppModule`.

Vérifie les trois, dans cet ordre. Puis relance :

```bash
npm run start:dev
```

### `Cannot find module './depot-notes'`

Le projet est en modules ES (`"type": "module"`). Les imports relatifs doivent
porter l'extension `.js`, même si le fichier source est un `.ts` :

```ts
import { DEPOT_NOTES } from './depot-notes.js';
```

C'est TypeScript qui transforme `.js` en `.ts` à la compilation, puis Node
trouve le `.js` généré.

### Le faux dépôt ne compile pas

TypeScript compare la classe au contrat :

```text
Class 'FauxDepotNotes' incorrectly implements interface 'DepotNotes'.
Property 'enregistrer' is missing in type 'FauxDepotNotes'.
```

Ajoute la méthode manquante. Ne mets pas `as any` : le but du contrat est
justement de t'obliger à implémenter ce que le service utilise.

### Un test e2e ignore le faux dépôt

Vérifie l'ordre :

```ts
const moduleFixture = await Test.createTestingModule({
  imports: [AppModule],
})
  .overrideProvider(DEPOT_NOTES)
  .useValue(fauxDepot)
  .compile();
```

`overrideProvider` doit être avant `compile()`. Si le test passe mais que le
faux dépôt reste vide, c'est souvent que le test utilise encore une autre
instance ou que l'application a été créée sans passer par `moduleFixture`.

## 6. Exercice corrigé

### Énoncé

Ajouter une route `GET /notes/statistiques` qui renvoie le nombre de notes :

```json
{ "total": 0 }
```

Contraintes :

- [ ] le calcul vit dans le service, pas dans le contrôleur ;
- [ ] le dépôt expose une méthode `compter(): number` ;
- [ ] le faux dépôt de test l'implémente aussi ;
- [ ] la route est déclarée avant `GET /notes/:id`, sinon `statistiques` est
      interprété comme un identifiant ;
- [ ] un test e2e couvre le cas vide et le cas avec deux notes.

### Indice

Ajoute la méthode au contrat `DepotNotes`, puis implémente-la dans les deux
dépôts. Dans le contrôleur, l'ordre des décorateurs `@Get` compte : Nest choisit
la première route qui correspond.

### Correction

`src/notes/depot-notes.ts` :

```ts
export interface DepotNotes {
  lister(): Note[];
  trouver(id: number): Note | undefined;
  prochainId(): number;
  ajouter(note: Note): Note;
  enregistrer(note: Note): Note;
  supprimer(id: number): boolean;
  // Nouvelle règle de lecture : le dépôt sait compter ses lignes.
  compter(): number;
}
```

`src/notes/depot-notes.memoire.ts` :

```ts
  compter(): number {
    return this.notes.length;
  }
```

`src/notes/notes.service.ts` :

```ts
  // Le service expose le cas d'usage ; il ne décide pas comment compter.
  compter(): number {
    return this.depot.compter();
  }
```

`src/notes/notes.controller.ts` :

```ts
  // Cette route doit être déclarée AVANT @Get(':id').
  // Sinon Nest lit « statistiques » comme un identifiant et ParseIntPipe
  // répond 400.
  @Get('statistiques')
  statistiques(): { total: number } {
    return { total: this.notesService.compter() };
  }
```

Dans les deux faux dépôts de test, ajoute :

```ts
  compter(): number {
    return this.notes.length;
  }
```

`test/notes-statistiques.e2e-spec.ts` :

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('GET /notes/statistiques (e2e)', () => {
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

  it('renvoie zéro quand le carnet est vide', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/notes/statistiques')
      .expect(200);

    expect(reponse.body).toEqual({ total: 0 });
  });

  it('compte les notes créées', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Une', contenu: 'Première' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Deux', contenu: 'Seconde' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes/statistiques')
      .expect(200);

    expect(reponse.body).toEqual({ total: 2 });
  });
});
```

### Vérification

```bash
npm test
npm run lint
npm run build
```

Résultat attendu : les tests existants passent toujours, les deux nouveaux
tests aussi.

### Ce que l'exercice apprend

Une nouvelle capacité de lecture s'ajoute au contrat du dépôt, puis se propage
au service, au contrôleur et aux doublures de test. L'ordre des routes est une
règle NestJS indépendante de l'injection : une route fixe doit être déclarée
avant une route paramétrée du même préfixe.

## 7. Pour aller plus loin

- **NestJS — Providers** — <https://docs.nestjs.com/providers> — la base de
  l'injection de dépendances : `@Injectable`, constructeur, portée et
  enregistrement.
- **NestJS — Custom providers** — <https://docs.nestjs.com/fundamentals/custom-providers>
  — `useClass`, `useValue`, `useFactory`, `useExisting` et les jetons
  d'injection. À lire avant d'écrire un provider qui dépend de la configuration.
- **NestJS — Testing** — <https://docs.nestjs.com/fundamentals/testing> —
  `Test.createTestingModule`, `overrideProvider`, `overrideGuard` et les
  stratégies de test officielles.
- **Martin Fowler — Repository** — <https://martinfowler.com/eaaCatalog/repository.html>
  — l'origine du pattern « dépôt » : une façade qui se comporte comme une
  collection en mémoire.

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

**Étape précédente :** [A03 — Validation avec DTO et pipes](../A03-validation-dto-pipes/GUIDE.md) · **Étape suivante :** [A05 — Modules : découper notes et étiquettes](../A05-modules-decoupage/GUIDE.md)
<!-- parcours-nav-footer:end -->
