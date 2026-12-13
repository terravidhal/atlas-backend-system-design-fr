# A05 — Modules : découper notes et étiquettes

<!-- parcours-nav:start -->
> **Tu es ici : étape 5 sur 47 du parcours.** Bloc : Projet A « Carnet », chapitre A05.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : chapitre A04 · **Livrable** : une API avec
> deux modules métier et un module partagé, dont les frontières sont testées.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer ce qu'est un module NestJS et pourquoi il existe ;
- [ ] découper deux domaines (`notes`, `etiquettes`) en modules séparés ;
- [ ] utiliser `imports` pour consommer un provider exporté ;
- [ ] utiliser `exports` pour rendre un provider visible aux autres modules ;
- [ ] créer un module partagé sans dupliquer le provider ;
- [ ] comprendre pourquoi un provider non exporté reste privé ;
- [ ] tester une frontière entre deux modules en e2e.

**Pourquoi ce chapitre existe.** Au chapitre A04, tout le domaine vivait dans un
seul module. Tant que l'application ne fait que des notes, c'est suffisant. Mais
un carnet réel range ses notes avec des étiquettes : deux sujets proches, mais
pas identiques. Si on met tout dans `NotesModule`, le module grossit, les
responsabilités se mélangent et les tests deviennent moins lisibles.

Un **module** est une frontière. Il regroupe ce qui appartient au même sujet et
décide ce qu'il montre aux autres. NestJS applique cette règle : un provider
déclaré dans un module est **privé par défaut**. Pour qu'un autre module puisse
l'injecter, il faut l'**exporter**, puis l'**importer** de l'autre côté.

**Ce que l'on ne fait pas encore.** On ne branche pas PostgreSQL et on ne découpe
pas encore en services réseau. Ici, « module » signifie un module NestJS dans
une seule application : c'est un monolithe modulaire. Le chapitre B02 ajoutera la
base de données, et le parcours atlas expliquera plus tard quand un module
pourrait devenir un service séparé.

**Comment lire ce chapitre.** Le dossier `A05-modules-decoupage` contient le code
final. Tu peux le lancer tout de suite, puis refaire les étapes dans l'ordre. Les
routes des notes restent compatibles avec A04 ; les étiquettes sont nouvelles.

## 2. Arborescence

```text
A05-modules-decoupage/
  src/
    main.ts                         crée l'application et écoute sur un port
    app.module.ts                   module racine : branche les domaines
    app.controller.ts               route d'exemple GET /
    app.service.ts                  service de l'exemple
    sante/                          route GET /sante
    common/
      validation.pipe.ts            ValidationPipe global hérité d'A03
    partage/
      horloge.service.ts            provider commun (date ISO)
      partage.module.ts             module partagé : exporte HorlogeService
    notes/
      note.interface.ts             Note, DonneesNote
      depot-notes.ts                contrat + jeton DEPOT_NOTES
      depot-notes.memoire.ts        stockage des notes en mémoire
      notes.service.ts              règles des notes + vérification des étiquettes
      notes.service.spec.ts         tests unitaires avec doublures
      notes.controller.ts           routes HTTP des notes
      notes.module.ts               assemble et importe les modules nécessaires
      dto/
        create-note.dto.ts          validation d'une note
        update-note.dto.ts          validation d'un remplacement
    etiquettes/
      etiquette.interface.ts        Etiquette, DonneesEtiquette
      depot-etiquettes.ts           contrat + jeton DEPOT_ETIQUETTES
      depot-etiquettes.memoire.ts   stockage des étiquettes en mémoire
      etiquettes.service.ts         règles des étiquettes
      etiquettes.service.spec.ts    tests unitaires
      etiquettes.controller.ts      routes HTTP des étiquettes
      etiquettes.module.ts          module qui exporte EtiquettesService
      dto/
        create-etiquette.dto.ts     validation d'une étiquette
        update-etiquette.dto.ts     validation d'un remplacement
  test/
    app.e2e-spec.ts                 route d'exemple
    sante.e2e-spec.ts               route de santé
    notes.e2e-spec.ts               CRUD des notes
    notes-validation.e2e-spec.ts    erreurs 400 des notes
    notes-injection.e2e-spec.ts     remplacement du dépôt des notes
    etiquettes.e2e-spec.ts          CRUD des étiquettes
    etiquettes-validation.e2e-spec.ts erreurs 400 des étiquettes
    modules.e2e-spec.ts             frontière notes ↔ étiquettes
    support/
      faux-depot-notes.ts           doublure des tests e2e
  package.json
  package-lock.json
  GUIDE.md
```

## 3. Les modules en un schéma

```mermaid
flowchart TD
    App["AppModule"]
    App --> Sante["SanteModule"]
    App --> Notes["NotesModule"]
    App --> Etiquettes["EtiquettesModule"]

    Notes -->|importe| Partage["PartageModule"]
    Etiquettes -->|importe| Partage
    Notes -->|importe| Etiquettes

    Partage -->|exporte| Horloge["HorlogeService"]
    Etiquettes -->|exporte| SvcEtiquettes["EtiquettesService"]
```

Deux flèches différentes :

- **importer** un module, c'est vouloir utiliser ce qu'il exporte ;
- **exporter** un provider, c'est l'autoriser à sortir du module.

`NotesModule` importe `PartageModule` et `EtiquettesModule` parce que son service
injecte `HorlogeService` et `EtiquettesService`. `EtiquettesModule` importe
`PartageModule` pour la même raison.

## 4. Les étapes — 1 commit = 1 étape

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir du code final du chapitre A04 | configuration et fichiers A04 | `npm ci` puis `npm run start:dev` | `chore(a5): initialize chapter from a4` |
| 2 | Créer le module partagé et son horloge | `partage/*`, `notes.service.ts` | `npm run typecheck` | `feat(a5): add shared clock module` |
| 3 | Ajouter le domaine des étiquettes | `etiquettes/*`, `app.module.ts` | `curl /etiquettes` répond | `feat(a5): add tags module` |
| 4 | Importer et exporter entre modules | `etiquettes.module.ts`, `notes.module.ts` | `npm run start:dev` démarre | `refactor(a5): wire module imports and exports` |
| 5 | Vérifier les étiquettes depuis les notes | `notes.service.ts`, `notes.dto` | une étiquette inconnue renvoie `404` | `feat(a5): validate note tags across modules` |
| 6 | Tester les frontières en e2e | `test/modules.e2e-spec.ts` | `npm test` | `test(a5): cover module boundaries` |
| 7 | Écrire le README et ce guide | `README.md`, `GUIDE.md` | `npm run lint && npm test && npm run build` | `docs(a5): add chapter guide` |

### Détail de chaque étape

#### Étape 1 — Repartir du code final du chapitre A04

**But.** Obtenir un projet qui démarre, avec le CRUD des notes et l'injection du
dépôt déjà en place.

**Commande.** Depuis la racine du dépôt `niveau-0/nestjs` :

```bash
cp -r A04-services-depot-injection A05-modules-decoupage
```

Puis, dans le nouveau dossier, on adapte le nom du paquet :

```json
{
  "name": "a5-modules-decoupage",
  "description": "Chapitre A05 : modules, exports/imports et module partagé"
}
```

**Vérification.**

```bash
cd A05-modules-decoupage
npm ci
npm run start:dev
```

```bash
curl -s http://localhost:3000/notes
```

```json
[]
```

**Commit.**

```bash
git add A05-modules-decoupage
git commit -m "chore(a5): initialize chapter from a4"
```

#### Étape 2 — Créer le module partagé et son horloge

**But.** Sortir la lecture de l'heure dans un provider commun, pour que les
notes et les étiquettes utilisent la même règle et que les tests puissent la
remplacer par une horloge fixe.

**Ce qui change.**

- création de `src/partage/horloge.service.ts` ;
- création de `src/partage/partage.module.ts` avec `exports: [HorlogeService]` ;
- `src/notes/notes.service.ts` injecte `HorlogeService` au lieu d'appeler
  `new Date()` directement.

**Vérification.**

```bash
npm run typecheck
```

**Commit.**

```bash
git add A05-modules-decoupage/src/partage \
        A05-modules-decoupage/src/notes/notes.service.ts
git commit -m "feat(a5): add shared clock module"
```

#### Étape 3 — Ajouter le domaine des étiquettes

**But.** Créer un second domaine complet, avec son contrôleur, son service, son
dépôt et ses DTO.

**Ce qui change.**

- création du dossier `src/etiquettes/` ;
- `src/app.module.ts` importe `EtiquettesModule` pour exposer les routes ;
- le `ValidationPipe` global du chapitre A03 s'applique aussi aux nouveaux DTO.

**Vérification.**

```bash
npm run start:dev
```

```bash
curl -s -X POST http://localhost:3000/etiquettes \
  -H "Content-Type: application/json" \
  -d '{"nom":"Travail"}'
```

```json
{"id":1,"nom":"Travail","couleur":"#6b7280","creeLe":"...","modifieLe":"..."}
```

**Commit.**

```bash
git add A05-modules-decoupage/src/etiquettes \
        A05-modules-decoupage/src/app.module.ts
git commit -m "feat(a5): add tags module"
```

#### Étape 4 — Importer et exporter entre modules

**But.** Rendre `HorlogeService` et `EtiquettesService` visibles là où ils sont
nécessaires, sans les recopier.

**Ce qui change.**

- `EtiquettesModule` importe `PartageModule` et exporte `EtiquettesService` ;
- `NotesModule` importe `PartageModule` et `EtiquettesModule`.

**Vérification.** L'application démarre sans erreur de dépendance :

```bash
npm run start:dev
```

**Commit.**

```bash
git add A05-modules-decoupage/src/etiquettes/etiquettes.module.ts \
        A05-modules-decoupage/src/notes/notes.module.ts
git commit -m "refactor(a5): wire module imports and exports"
```

#### Étape 5 — Vérifier les étiquettes depuis les notes

**But.** Empêcher une note de référencer une étiquette qui n'existe pas, sans
que le module des notes lise directement le dépôt des étiquettes.

**Ce qui change.**

- `CreateNoteDto` accepte `etiquetteIds` (facultatif, tableau d'entiers uniques) ;
- `NotesService` appelle `EtiquettesService.trouver()` pour chaque identifiant ;
- `Note` stocke `etiquetteIds`.

**Vérification.**

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Réunion","contenu":"Slides","etiquetteIds":[999]}'
```

```json
{"message":"L'étiquette 999 est introuvable.","error":"Not Found","statusCode":404}
```

**Commit.**

```bash
git add A05-modules-decoupage/src/notes/notes.service.ts \
        A05-modules-decoupage/src/notes/note.interface.ts \
        A05-modules-decoupage/src/notes/dto
git commit -m "feat(a5): validate note tags across modules"
```

#### Étape 6 — Tester les frontières en e2e

**But.** Prouver que les deux modules travaillent ensemble, et que la règle
« une étiquette doit exister » fonctionne sur de vraies routes HTTP.

**Ce qui change.**

- `test/etiquettes.e2e-spec.ts` ;
- `test/etiquettes-validation.e2e-spec.ts` ;
- `test/modules.e2e-spec.ts` ;
- mise à jour des tests existants quand le modèle de note gagne
  `etiquetteIds`.

**Vérification.**

```bash
npm test
```

```text
Test Files  5 passed (5)
     Tests  15 passed (15)    (tests unitaires)

Test Files  8 passed (8)
     Tests  37 passed (37)    (tests e2e)
```

**Commit.**

```bash
git add A05-modules-decoupage/test
git commit -m "test(a5): cover module boundaries"
```

#### Étape 7 — Écrire le README et ce guide

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais découpé
une application en modules.

**Vérification.**

```bash
npm run lint
npm test
npm run build
```

**Commit.**

```bash
git add A05-modules-decoupage/README.md A05-modules-decoupage/GUIDE.md
git commit -m "docs(a5): add chapter guide"
```

## 5. Explication fichier par fichier

### `src/partage/horloge.service.ts`

**Rôle.** Fournir l'heure courante au format ISO 8601 à tous les modules qui en
ont besoin.

```ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class HorlogeService {
  maintenant(): string {
    return new Date().toISOString();
  }
}
```

**Les lignes importantes.**

1. `@Injectable()` permet à Nest de construire et d'injecter ce service.
2. `maintenant()` centralise la lecture du temps. Si un jour on veut utiliser un
   fuseau ou une source de temps différente, on ne modifie qu'un fichier.
3. Dans les tests, on peut remplacer cette méthode par une valeur fixe : les
   dates ne dépendent plus de l'instant où le test s'exécute.

**À retenir.** Un provider partagé ne doit pas contenir de règle propre à un
domaine. L'horloge est un bon candidat : elle sert aux notes et aux étiquettes,
mais ne connaît ni l'un ni l'autre.

**Piège.** Ne mets pas de logique métier ici. Un service partagé trop riche
finit par recréer un module fourre-tout.

### `src/partage/partage.module.ts`

**Rôle.** Déclarer le provider et l'exporter.

```ts
import { Module } from '@nestjs/common';
import { HorlogeService } from './horloge.service.js';

@Module({
  providers: [HorlogeService],
  exports: [HorlogeService],
})
export class PartageModule {}
```

**Les lignes importantes.**

1. `providers: [HorlogeService]` crée l'instance dans ce module.
2. `exports: [HorlogeService]` la publie. Sans cette ligne, les modules qui
   importent `PartageModule` ne pourraient pas l'injecter.
3. Un module partagé n'a pas besoin de contrôleur : il ne expose pas de route,
   seulement des providers.

**À retenir.** `providers` = « je construis » ; `exports` = « j'autorise les
autres à l'utiliser ». Les deux sont nécessaires pour partager un service.

**Piège.** Déclarer `HorlogeService` à la fois dans `PartageModule` et dans
`NotesModule` crée **deux instances différentes**. En mémoire, cela peut
sembler marcher, mais les données ne sont plus partagées. Déclare un provider
partagé une seule fois, dans son module partagé.

### `src/etiquettes/etiquette.interface.ts`

**Rôle.** Décrire l'étiquette et les données acceptées à l'entrée.

```ts
export interface Etiquette {
  id: number;
  nom: string;
  couleur: string;
  creeLe: string;
  modifieLe: string;
}

export interface DonneesEtiquette {
  nom: string;
  couleur?: string;
}
```

**À retenir.** Le modèle métier reste simple et indépendant de NestJS. Les DTO
validés vivent dans le dossier `dto/` et ne sont pas le modèle stocké.

### `src/etiquettes/dto/create-etiquette.dto.ts`

**Rôle.** Valider le corps d'une création d'étiquette.

```ts
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateEtiquetteDto {
  @IsString({ message: 'Le nom doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le nom est obligatoire.' })
  @MaxLength(40, { message: 'Le nom ne doit pas dépasser 40 caractères.' })
  nom: string;

  @IsOptional()
  @IsString({ message: 'La couleur doit être une chaîne de caractères.' })
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'La couleur doit ressembler à #a1b2c3.',
  })
  couleur?: string;
}
```

**Les lignes importantes.**

1. `@IsOptional()` permet d'omettre `couleur`. S'il est présent, les règles
   suivantes s'appliquent quand même.
2. `@Matches(...)` impose un format hexadécimal à six chiffres. On évite ainsi
   les couleurs impossibles à afficher côté client.
3. Le DTO ne choisit pas la couleur par défaut. C'est une décision métier, donc
   elle appartient au service.

**À retenir.** Un DTO valide la forme ; le service applique les valeurs par
défaut et les règles métier.

### `src/etiquettes/etiquettes.service.ts`

**Rôle.** Porter les règles des étiquettes et utiliser le provider partagé.

```ts
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { HorlogeService } from '../partage/horloge.service.js';
import { DEPOT_ETIQUETTES } from './depot-etiquettes.js';
import type { DepotEtiquettes } from './depot-etiquettes.js';
import type { DonneesEtiquette, Etiquette } from './etiquette.interface.js';

const COULEUR_PAR_DEFAUT = '#6b7280';

@Injectable()
export class EtiquettesService {
  constructor(
    @Inject(DEPOT_ETIQUETTES)
    private readonly depot: DepotEtiquettes,
    private readonly horloge: HorlogeService,
  ) {}

  creer(donnees: DonneesEtiquette): Etiquette {
    const maintenant = this.horloge.maintenant();

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      nom: donnees.nom.trim(),
      couleur: donnees.couleur ?? COULEUR_PAR_DEFAUT,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }
}
```

**Les lignes importantes.**

1. `HorlogeService` est un provider de classe : pas besoin de `@Inject`, le type
   suffit à Nest pour trouver le jeton.
2. `DEPOT_ETIQUETTES` est une interface : il faut le jeton `Symbol` et
   `@Inject`.
3. `nom.trim()` nettoie les espaces autour du nom. C'est une petite règle
   métier, à sa place dans le service.
4. `donnees.couleur ?? COULEUR_PAR_DEFAUT` applique la valeur par défaut
   seulement si la couleur est absente ou `null`.

**À retenir.** Un service peut mélanger des providers locaux (son dépôt) et des
providers importés (l'horloge). Le module doit fournir les deux.

**Piège.** Si `EtiquettesModule` n'importe pas `PartageModule`, Nest ne peut pas
résoudre `HorlogeService`, même si le provider existe ailleurs. La visibilité est
locale au module et à ses imports.

### `src/etiquettes/etiquettes.module.ts`

**Rôle.** Déclarer le domaine des étiquettes, importer le module partagé et
exporter le service pour les autres modules.

```ts
import { Module } from '@nestjs/common';
import { PartageModule } from '../partage/partage.module.js';
import { DEPOT_ETIQUETTES } from './depot-etiquettes.js';
import { DepotEtiquettesMemoire } from './depot-etiquettes.memoire.js';
import { EtiquettesController } from './etiquettes.controller.js';
import { EtiquettesService } from './etiquettes.service.js';

@Module({
  imports: [PartageModule],
  controllers: [EtiquettesController],
  providers: [
    EtiquettesService,
    {
      provide: DEPOT_ETIQUETTES,
      useClass: DepotEtiquettesMemoire,
    },
  ],
  exports: [EtiquettesService],
})
export class EtiquettesModule {}
```

**Les lignes importantes.**

1. `imports: [PartageModule]` donne accès à `HorlogeService`.
2. `providers` contient le service local et le dépôt local.
3. `exports: [EtiquettesService]` autorise `NotesModule` à injecter ce service.
   On n'exporte pas le dépôt : il reste un détail interne. C'est une bonne
   frontière : les autres modules passent par le service, pas par le stockage.
4. `EtiquettesController` est déclaré ici : ses routes sont branchées quand le
   module est importé par `AppModule`.

**À retenir.** On exporte le service public, pas l'implémentation du stockage.
Cela permet de changer le dépôt sans casser les autres modules.

**Piège.** Si tu oublies `exports: [EtiquettesService]`, `NotesModule` reçoit
une erreur du type `Nest can't resolve dependencies of the NotesService (...)`
à l'index du service des étiquettes, même si `EtiquettesModule` est bien importé.

### `src/notes/notes.service.ts`

**Rôle.** Utiliser les providers importés pour valider les étiquettes d'une
note.

```ts
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EtiquettesService } from '../etiquettes/etiquettes.service.js';
import { HorlogeService } from '../partage/horloge.service.js';
import { DEPOT_NOTES } from './depot-notes.js';
import type { DepotNotes } from './depot-notes.js';
import type { DonneesNote, Note } from './note.interface.js';

@Injectable()
export class NotesService {
  constructor(
    @Inject(DEPOT_NOTES) private readonly depot: DepotNotes,
    private readonly horloge: HorlogeService,
    private readonly etiquettes: EtiquettesService,
  ) {}

  creer(donnees: DonneesNote): Note {
    const maintenant = this.horloge.maintenant();
    const etiquetteIds = this.verifierEtiquettes(donnees.etiquetteIds ?? []);

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      titre: donnees.titre,
      contenu: donnees.contenu,
      etiquetteIds,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  private verifierEtiquettes(ids: number[]): number[] {
    for (const id of ids) {
      this.etiquettes.trouver(id);
    }

    return [...ids];
  }
}
```

**Les lignes importantes.**

1. Le service des notes ne connaît pas le dépôt des étiquettes. Il passe par
   `EtiquettesService`, le service public exporté par l'autre module.
2. `this.etiquettes.trouver(id)` lève une `NotFoundException` si l'étiquette
   n'existe pas. La note n'est alors jamais créée.
3. `return [...ids]` renvoie une copie du tableau. Le service ne stocke pas la
   référence reçue du DTO.
4. `donnees.etiquetteIds ?? []` traite le cas où le client n'envoie pas de
   champ. Le DTO l'autorise, le service choisit le comportement par défaut.

**À retenir.** Une dépendance entre modules passe par un service exporté, pas
par un accès direct au dépôt de l'autre module. C'est ce qui garde les frontières
nettes.

**Piège.** Si tu importes `DepotEtiquettes` directement dans `NotesService`,
tu recrées un couplage au stockage de l'autre domaine. Le module des étiquettes
perd la liberté de changer son implémentation.

### `src/notes/notes.module.ts`

**Rôle.** Déclarer explicitement les modules dont le domaine a besoin.

```ts
import { Module } from '@nestjs/common';
import { EtiquettesModule } from '../etiquettes/etiquettes.module.js';
import { PartageModule } from '../partage/partage.module.js';
import { DEPOT_NOTES } from './depot-notes.js';
import { DepotNotesMemoire } from './depot-notes.memoire.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

@Module({
  imports: [PartageModule, EtiquettesModule],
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

1. `imports: [PartageModule, EtiquettesModule]` correspond exactement aux deux
   providers importés par `NotesService`.
2. On ne remet pas `HorlogeService` ni `EtiquettesService` dans `providers` :
   cela créerait des doublons ou des erreurs de résolution.
3. `DEPOT_NOTES` reste local : il n'est pas exporté, car aucun autre module n'a
   besoin de lire directement le stockage des notes.

**À retenir.** La liste `imports` d'un module est la carte de ses dépendances
externes. Si elle est incomplète, Nest échoue au démarrage, pas à l'exécution de
la route.

**Piège.** Importer un module ne suffit pas si le provider n'est pas exporté.
`imports` ouvre la porte ; `exports` décide de ce qui peut passer.

### `src/app.module.ts`

**Rôle.** Brancher les domaines de l'application.

```ts
import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { creerValidationPipe } from './common/validation.pipe.js';
import { EtiquettesModule } from './etiquettes/etiquettes.module.js';
import { NotesModule } from './notes/notes.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [SanteModule, NotesModule, EtiquettesModule],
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

1. `NotesModule` et `EtiquettesModule` sont listés une fois : leurs contrôleurs
   sont branchés et leurs providers deviennent disponibles dans l'application.
2. `PartageModule` n'est pas listé dans `AppModule`. Il est importé par les
   modules qui en ont besoin. C'est volontaire : la dépendance reste locale et
   visible à l'endroit où elle sert.
3. Le `ValidationPipe` global est toujours un provider `APP_PIPE`. Il s'applique
   donc aux DTO des étiquettes comme à ceux des notes.

**À retenir.** `AppModule` est la racine, pas un fourre-tout. Il liste les
domaines ; chaque domaine gère ses propres dépendances.

**Piège.** Ajouter `PartageModule` à `AppModule` ne rend pas `HorlogeService`
visible dans `NotesModule` pour autant. La visibilité se joue dans les `imports`
de `NotesModule`.

### `test/modules.e2e-spec.ts`

**Rôle.** Tester la frontière entre les deux modules sur de vraies routes.

```ts
it('accepte une note qui référence une étiquette existante', async () => {
  const etiquette = await request(app.getHttpServer())
    .post('/etiquettes')
    .send({ nom: 'Travail' })
    .expect(201);

  const note = await request(app.getHttpServer())
    .post('/notes')
    .send({
      titre: 'Réunion',
      contenu: 'Préparer les slides',
      etiquetteIds: [etiquette.body.id],
    })
    .expect(201);

  expect(note.body.etiquetteIds).toEqual([etiquette.body.id]);
});

it('refuse une note qui référence une étiquette inconnue', async () => {
  const reponse = await request(app.getHttpServer())
    .post('/notes')
    .send({
      titre: 'Réunion',
      contenu: 'Préparer les slides',
      etiquetteIds: [999],
    })
    .expect(404);

  expect(reponse.body.message).toBe("L'étiquette 999 est introuvable.");
});
```

**Les lignes importantes.**

1. Le test passe par HTTP : il prouve le branchement réel des modules, pas
   seulement l'injection dans un service isolé.
2. Le premier test crée une étiquette, puis utilise son identifiant dans une
   note. C'est exactement le scénario d'un client réel.
3. Le second test prouve que l'erreur du module des étiquettes traverse
   correctement le module des notes.
4. Chaque test recrée l'application : les dépôts en mémoire repartent de zéro.

**À retenir.** Un test de frontière vérifie deux choses : le cas où la
dépendance existe, et le cas où elle manque.

**Piège.** Un test qui injecte directement les services ne prouve pas que les
modules sont correctement importés et exportés. Pour cela, il faut passer par
`AppModule`.

## 6. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Nest can't resolve dependencies of the NotesService (Symbol(DEPOT_NOTES), ?, ?)` | `NotesModule` n'importe pas `PartageModule` ou `EtiquettesModule` | ajouter les deux modules dans `imports` |
| `Nest can't resolve dependencies of the EtiquettesService (Symbol(DEPOT_ETIQUETTES), ?)` | `EtiquettesModule` n'importe pas `PartageModule` | ajouter `PartageModule` dans `imports` |
| `Nest can't resolve dependencies ... EtiquettesService` | `EtiquettesModule` n'exporte pas `EtiquettesService` | ajouter `exports: [EtiquettesService]` |
| Les étiquettes se dupliquent ou se perdent | `HorlogeService` ou un dépôt est déclaré dans deux modules | déclarer chaque provider une seule fois |
| Une note accepte une étiquette inexistante | `NotesService` n'appelle pas `EtiquettesService.trouver()` | vérifier `verifierEtiquettes` |
| `Cannot find module '../partage/partage.module'` | import sans extension `.js` | écrire `../partage/partage.module.js` |
| `A circular dependency has been detected` | `NotesModule` importe `EtiquettesModule` et l'inverse | revoir la direction : un seul module doit dépendre de l'autre |
| `GET /etiquettes/abc` renvoie `500` au lieu de `400` | `ParseIntPipe` absent | ajouter `@Param('id', ParseIntPipe)` |
| Le test e2e ne voit pas une route | le module du contrôleur n'est pas importé par `AppModule` | ajouter le module dans `imports` |
| `EADDRINUSE` | un autre processus écoute sur le port 3000 | `PORT=3001 npm run start:dev` |

### Importer ne suffit pas : il faut exporter

`imports: [EtiquettesModule]` dans `NotesModule` signifie : « je veux utiliser
ce que ce module exporte ». Si `EtiquettesModule` ne contient pas
`exports: [EtiquettesService]`, le service reste privé et Nest ne peut pas
l'injecter dans `NotesService`.

Le message ressemble à :

```text
Nest can't resolve dependencies of the NotesService
(Symbol(DEPOT_NOTES), ?, ?).
Please make sure that the argument EtiquettesService at index [2]
is available in the NotesModule context.
```

Vérifie d'abord l'export, puis l'import.

### Deux instances du même provider

Si tu écris `providers: [HorlogeService]` dans `PartageModule` **et** dans
`NotesModule`, Nest construit deux objets différents. En apparence, tout
fonctionne : les deux horloges lisent la même heure. Mais si le provider garde
un état (un cache, un compteur, une connexion), les modules ne partagent plus cet
état.

Règle simple : un provider partagé est déclaré une seule fois, dans son module
partagé, puis exporté et importé.

### Dépendance circulaire

Une dépendance circulaire arrive quand deux modules s'importent mutuellement :

```ts
// etiquettes.module.ts
imports: [NotesModule] // ❌
// notes.module.ts
imports: [EtiquettesModule]
```

Nest peut parfois le tolérer avec `forwardRef`, mais c'est un pansement. Le plus
souvent, le cycle signale que les responsabilités sont mal découpées. Dans ce
chapitre, la direction est claire : les notes dépendent des étiquettes, jamais
l'inverse. Si tu as besoin d'un service des notes dans le module des étiquettes,
demande-toi si la règle n'appartient pas à un troisième module.

### Pourquoi la note renvoie 404 et non 400

Le `404` ne vient pas de la validation du corps : le format des identifiants est
valide. Il vient du service des étiquettes, qui ne trouve pas la ressource. C'est
une erreur métier de référence absente, pas une erreur de syntaxe. Le client doit
comprendre qu'il a envoyé un identifiant qui n'existe pas.

## 7. Exercice corrigé

### Énoncé

Ajouter une route `GET /notes/:id/etiquettes` qui renvoie les étiquettes
complètes d'une note :

```json
[
  { "id": 1, "nom": "Travail", "couleur": "#2563eb", "creeLe": "...", "modifieLe": "..." }
]
```

Contraintes :

- [ ] la route renvoie `404` si la note n'existe pas ;
- [ ] elle utilise `EtiquettesService`, jamais le dépôt des étiquettes ;
- [ ] une note sans étiquette renvoie un tableau vide ;
- [ ] un test e2e couvre les trois cas : note absente, note sans étiquette,
      note avec une étiquette.

### Indice

Le module des notes importe déjà `EtiquettesModule`. Ajoute une méthode au
`NotesService` qui récupère la note, puis transforme `note.etiquetteIds` en
objets via `this.etiquettes.trouver(id)`. Dans le contrôleur, place la route
avant `@Get(':id')` ? Ici, non : `:id/etiquettes` contient deux segments, il n'y
a pas de conflit avec `:id`.

### Correction

`src/notes/notes.service.ts` :

```ts
import type { Etiquette } from '../etiquettes/etiquette.interface.js';

// ... dans la classe NotesService

  // On part de la note pour connaître ses identifiants, puis on demande
  // chaque étiquette au service exporté par EtiquettesModule.
  listerEtiquettes(id: number): Etiquette[] {
    const note = this.trouver(id);

    return note.etiquetteIds.map((etiquetteId) =>
      this.etiquettes.trouver(etiquetteId),
    );
  }
```

`src/notes/notes.controller.ts` :

```ts
  // GET /notes/:id/etiquettes : deux segments, donc aucun conflit
  // avec GET /notes/:id.
  @Get(':id/etiquettes')
  listerEtiquettes(@Param('id', ParseIntPipe) id: number): Etiquette[] {
    return this.notesService.listerEtiquettes(id);
  }
```

N'oublie pas l'import du type dans le contrôleur :

```ts
import type { Etiquette } from '../etiquettes/etiquette.interface.js';
```

`test/notes-etiquettes.e2e-spec.ts` :

```ts
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('GET /notes/:id/etiquettes (e2e)', () => {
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

  it('renvoie 404 pour une note absente', async () => {
    await request(app.getHttpServer())
      .get('/notes/999/etiquettes')
      .expect(404);
  });

  it('renvoie un tableau vide pour une note sans étiquette', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Sans étiquette', contenu: 'Contenu' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes/1/etiquettes')
      .expect(200);

    expect(reponse.body).toEqual([]);
  });

  it('renvoie les étiquettes complètes de la note', async () => {
    const etiquette = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Travail', couleur: '#2563eb' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Réunion',
        contenu: 'Slides',
        etiquetteIds: [etiquette.body.id],
      })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes/1/etiquettes')
      .expect(200);

    expect(reponse.body).toEqual([
      expect.objectContaining({ id: 1, nom: 'Travail' }),
    ]);
  });
});
```

### Vérification

```bash
npm test
npm run lint
npm run build
```

Résultat attendu : les 15 tests unitaires et les 37 tests e2e existants passent
toujours, et les trois nouveaux tests aussi.

### Ce que l'exercice apprend

Un module peut exposer plusieurs cas d'usage à partir du même service exporté.
La route de lecture reste dans le module des notes, mais la donnée appartient au
module des étiquettes. On obtient une composition propre : chaque module reste
responsable de ses données, et les autres passent par son service public.

## 8. Pour aller plus loin

- **NestJS — Modules** — <https://docs.nestjs.com/modules> — la référence sur
  `imports`, `exports`, les modules globaux et les modules partagés.
- **NestJS — Providers** — <https://docs.nestjs.com/providers> — comment un
  provider est résolu, et pourquoi un module doit l'exporter pour le partager.
- **NestJS — Custom providers** — <https://docs.nestjs.com/fundamentals/custom-providers>
  — `useClass`, `useValue`, `useFactory`, `useExisting` et les jetons.
- **Martin Fowler — Bounded Context** — <https://martinfowler.com/bliki/BoundedContext.html>
  — la notion de frontière métier qui inspire le découpage en modules.

## 9. Checklist de sortie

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

**Étape précédente :** [A04 — Services, dépôt et injection de dépendances](../A04-services-depot-injection/GUIDE.md) · **Étape suivante :** [Guide du bloc Conception](../../conception/GUIDE.md)
<!-- parcours-nav-footer:end -->
