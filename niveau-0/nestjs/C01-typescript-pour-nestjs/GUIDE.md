# C01 — TypeScript utile pour NestJS

<!-- parcours-nav:start -->
> **Tu es ici : étape 38 sur 47 du parcours.** Bloc : TypeScript et révision, chapitre C01.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 5 à 7 h · **Prérequis** : B12 terminé ·
> **Livrable** : un atelier TypeScript autonome, en mode strict, testé avec
> Vitest, qui relie chaque notion à un fichier réel de A01 à B12.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer la différence entre une interface et une classe à l'exécution ;
- [ ] lire et écrire une interface qui décrit une réponse ou un DTO ;
- [ ] écrire un générique comme `ResultatPagine<T>` ;
- [ ] expliquer ce qu'un décorateur attache à une classe ou à une méthode ;
- [ ] distinguer un décorateur d'une garde qui lit la métadonnée ;
- [ ] expliquer pourquoi une interface a besoin d'un jeton `Symbol` et de
      `@Inject` ;
- [ ] utiliser `as const`, une union, un prédicat de type et `never` ;
- [ ] choisir entre `Partial`, `Pick`, `Omit`, `Readonly`, `Record`,
      `ReturnType`, `Awaited` et `Parameters` ;
- [ ] expliquer ce que `strict` active dans le `tsconfig.json` de B12 ;
- [ ] écrire un DTO `class-validator` et le tester sans serveur HTTP ;
- [ ] lancer `tsc --noEmit` et Vitest sur le dossier ;
- [ ] réussir les quatre exercices corrigés.

**Pourquoi ce chapitre existe.** Les chapitres A01 à B12 écrivent du TypeScript
en permanence, mais chacun se concentre sur NestJS, TypeORM ou les tests. Un
débutant peut alors recopier `@Inject`, `Partial` ou `unknown` sans comprendre
ce que le compilateur vérifie. C01 ralentit sur les types qui reviennent dans le
code réel :

- la forme d'une réponse (`UtilisateurVue`, `MaterielReponse`) ;
- la pagination (`ResultatPagine<T>`) ;
- un décorateur de rôle (`@Roles`) et la métadonnée qu'il pose ;
- un jeton d'injection (`DEPOT_NOTES`) ;
- un `unknown` qu'on vérifie avant de l'utiliser ;
- un DTO que `class-validator` refuse à l'exécution.

Ce ne sont pas des types « théoriques ». Ce sont ceux des fichiers que tu as
déjà lus dans A01 à B12.

```mermaid
flowchart LR
    A["A01 — contrôleur<br/>@Controller, @Get"] --> C01["C01<br/>types, génériques,<br/>décorateurs, strict"]
    A04["A04 — service, dépôt<br/>@Injectable, @Inject"] --> C01
    B03["B03 — DTO<br/>class-validator"] --> C01
    B05["B05 — session<br/>unknown, narrowing"] --> C01
    B10["B10 — rôles<br/>@Roles, métadonnée"] --> C01
    B12["B12 — code final<br/>socle et versions"] --> C01
    C01 --> C02["C02 — révision"]
```

**Ce que l'on ne fait pas encore.** Aucun front-end, aucun serveur HTTP,
aucune base de données. On ne traite pas les types conditionnels avancés, les
mapped types, les template literal types, les namespaces ni TypeScript 7. On ne
change aucune décision de conception.

**Décisions validées le 6 décembre 2026, conservées sans changement.**

| Sujet | Décision |
|---|---|
| Hachage | Argon2id |
| Session | session serveur de 8 heures |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Secure` en production |
| Limitation | 5 essais par fenêtre de 15 minutes |
| Erreurs | RFC 9457, `application/problem+json` |
| ORM | TypeORM `1.1.4` |
| Compilateur | TypeScript `6.0.3` |
| Schéma | `synchronize: false`, migrations versionnées |

**Comment lire ce chapitre.** Le dossier est déjà complet et se lance seul. Lis
d'abord l'objectif et l'arborescence, puis rejoue les étapes. Les fichiers
`src/01-*` à `src/08-*` se lisent dans l'ordre : chacun reprend un extrait réel
d'un chapitre précédent, puis ajoute un ou deux tests. Les quatre exercices sont
dans `src/exercices/` et leurs corrections sont testées.

**D'où vient le code de départ.** C01 part du **code final de B12**. Il en
reprend le socle (`package.json`, `tsconfig.json`, `vitest.config.ts`,
`oxlint`) et les extraits TypeScript utiles. Il ne copie pas l'API B12 en
entier, parce que C01 est un atelier de types sans PostgreSQL : recopier
l'application complète ajouterait des fichiers que le chapitre n'explique pas.
Le dossier reste autonome : aucun fichier de B12 n'est lu à l'exécution.

## 2. Arborescence

```text
C01-typescript-pour-nestjs/
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  tsconfig.json                         strict, décorateurs, NodeNext
  tsconfig.build.json                   compilation sans les specs
  vitest.config.ts                      tests et couverture
  .oxlintrc.json                        règles du lint
  ci-locale.yml                         exemple local : lint, tests et build
  src/
    demo.ts                             démonstration exécutable
    01-types-interfaces/
      exemple.ts                        Note, UtilisateurVue, MaterielReponse
      exemple.spec.ts                   tests et vérifications de types
    02-generiques/
      exemple.ts                        ResultatPagine<T>, EnveloppeReponse<T>
      exemple.spec.ts
    03-decorateurs/
      exemple.ts                        @Controller, @Roles, SetMetadata
      exemple.spec.ts
    04-classes-injection/
      exemple.ts                        jeton Symbol, @Inject, Module
      exemple.spec.ts                   Test.createTestingModule, doublure
    05-unions-narrowing/
      exemple.ts                        as const, prédicat, never, unknown
      exemple.spec.ts
    06-types-utilitaires/
      exemple.ts                        Partial, Pick, Omit, Record, Awaited
      exemple.spec.ts
    07-strict/
      exemple.ts                        null, unknown, champ rempli plus tard
      exemple.spec.ts
    08-dto-validation/
      exemple.ts                        DTO réels de B12
      exemple.spec.ts
    exercices/
      01-compter-par-etat.ts            corrigé de l'exercice 1
      01-compter-par-etat.spec.ts
      02-page-generique.ts              corrigé de l'exercice 2
      02-page-generique.spec.ts
      03-roles-metadonnees.ts           corrigé de l'exercice 3
      03-roles-metadonnees.spec.ts
      04-dto-recherche.ts               corrigé de l'exercice 4
      04-dto-recherche.spec.ts
  docs/
    00-fil-rouge.md                     notion -> fichier -> chapitre
  EXERCICES.md                          énoncés, contraintes et indices
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Chaque fichier important est expliqué dans la section 4. Si un fichier n'est
pas expliqué ici, il n'a rien à faire dans le chapitre.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0**
est recommandé ; la vérification de ce chapitre a utilisé Node **24.22.1**.

```bash
node --version
npm --version
```

On part du **code final de B12**. Si tu ne l'as pas, le dossier livré contient
déjà le socle et les extraits. Les étapes ci-dessous montrent comment le
rejouer proprement, avec un commit par étape. Si tu suis le dossier tel quel,
passe directement à la lecture des fichiers et aux exercices.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B12 | socle, `tsconfig`, Vitest | `npm ci` puis `npm run typecheck` | `chore(c1): initialize chapter from b12` |
| 2 | Types et interfaces | `src/01-types-interfaces/` | `npx vitest run src/01-types-interfaces` | `feat(c1): add types and interfaces examples` |
| 3 | Génériques | `src/02-generiques/` | `npx vitest run src/02-generiques` | `feat(c1): add generics examples` |
| 4 | Décorateurs et métadonnées | `src/03-decorateurs/` | `npx vitest run src/03-decorateurs` | `feat(c1): add decorators and metadata examples` |
| 5 | Classes et injection | `src/04-classes-injection/` | `npx vitest run src/04-classes-injection` | `feat(c1): add classes and injection examples` |
| 6 | Unions et narrowing | `src/05-unions-narrowing/` | `npx vitest run src/05-unions-narrowing` | `feat(c1): add unions and narrowing examples` |
| 7 | Types utilitaires | `src/06-types-utilitaires/` | `npx vitest run src/06-types-utilitaires` | `feat(c1): add utility types examples` |
| 8 | Mode strict | `src/07-strict/` | `npx vitest run src/07-strict` | `feat(c1): add strict mode examples` |
| 9 | DTO et `class-validator` | `src/08-dto-validation/` | `npx vitest run src/08-dto-validation` | `feat(c1): add dto validation examples` |
| 10 | Exercices corrigés | `src/exercices/`, `EXERCICES.md` | `npm test` | `test(c1): add corrected exercises` |
| 11 | Documentation et index | `README.md`, `GUIDE.md`, `../README.md`, `../docs/VERSIONS.md` | `npm run lint && npm test && npm run build` | `docs(c1): add typescript chapter guide` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B12

**But.** Obtenir le socle et les versions du code final de B12, sans dépendre
de PostgreSQL.

**Commande.**

```bash
npm ci
npm run typecheck
```

**Ce qui change.** Le `package.json` reprend NestJS 12, TypeScript 6.0.3,
`class-validator`, `class-transformer`, `reflect-metadata`, Vitest 5.1.2 et
oxlint. C01 n'ajoute aucun paquet : il retire seulement les dépendances de base
de données et de déploiement qui ne servent pas à un atelier de types.

**Vérification.** `npm run typecheck` répond sans erreur.

**Commit.**

```bash
git add C01-typescript-pour-nestjs
git commit -m "chore(c1): initialize chapter from b12"
```

#### Étape 2 — Types et interfaces

**But.** Lire les interfaces réelles de A04 et B12 et voir ce qu'elles décrivent.

**Ce qui change.** `src/01-types-interfaces/exemple.ts` reprend `Note`,
`DonneesNote`, `UtilisateurVue`, `UtilisateurDetail`, `MaterielVue`,
`MaterielReponse` et `Probleme`. `exemple.spec.ts` vérifie que la vue publique
ne contient pas le hash.

**Vérification.**

```bash
npx vitest run src/01-types-interfaces
```

**Commit.**

```bash
git add src/01-types-interfaces
git commit -m "feat(c1): add types and interfaces examples"
```

#### Étape 3 — Génériques

**But.** Comprendre `ResultatPagine<T>` et `EnveloppeReponse<T>`.

**Ce qui change.** `src/02-generiques/exemple.ts` ajoute `paginer<T>`,
`envelopper<T>`, `premier<T>` et `indexerParId<T extends AvecId>`. Les tests
prouvent que le type des éléments est conservé.

**Vérification.**

```bash
npx vitest run src/02-generiques
```

**Commit.**

```bash
git add src/02-generiques
git commit -m "feat(c1): add generics examples"
```

#### Étape 4 — Décorateurs et métadonnées

**But.** Voir qu'un décorateur pose une donnée, et qu'une garde la relit.

**Ce qui change.** `src/03-decorateurs/exemple.ts` reprend `@Controller` et
`@Get` de A01, puis le décorateur `@Roles` de B10/B12. Le test utilise
`Reflector.getAllAndOverride` : la méthode gagne sur la classe, la classe sert
de repli.

**Vérification.**

```bash
npx vitest run src/03-decorateurs
```

**Commit.**

```bash
git add src/03-decorateurs
git commit -m "feat(c1): add decorators and metadata examples"
```

#### Étape 5 — Classes et injection

**But.** Comprendre pourquoi une interface a besoin d'un jeton et d'un
`@Inject`.

**Ce qui change.** `src/04-classes-injection/exemple.ts` reprend le dépôt de
notes de A04, son jeton `DEPOT_NOTES`, `NotesService` et `NotesModule`. Le test
monte un `TestingModule`, puis remplace le dépôt par une doublure.

**Vérification.**

```bash
npx vitest run src/04-classes-injection
```

**Commit.**

```bash
git add src/04-classes-injection
git commit -m "feat(c1): add classes and injection examples"
```

#### Étape 6 — Unions et narrowing

**But.** Lire `Role`, `EtatMateriel`, les prédicats de type et un `switch`
exhaustif.

**Ce qui change.** `src/05-unions-narrowing/exemple.ts` reprend `as const`,
`estRole`, `libelleEtat`, `estDoublonEmail(erreur: unknown)` et `sessionDe`.
Les tests vérifient le narrowing et les cas d'erreur.

**Vérification.**

```bash
npx vitest run src/05-unions-narrowing
```

**Commit.**

```bash
git add src/05-unions-narrowing
git commit -m "feat(c1): add unions and narrowing examples"
```

#### Étape 7 — Types utilitaires

**But.** Savoir choisir entre `Partial`, `Pick`, `Omit`, `Readonly`, `Record`,
`ReturnType`, `Awaited` et `Parameters`.

**Ce qui change.** `src/06-types-utilitaires/exemple.ts` reprend
`champsPublics`, `TITRES`, `ChangementsMateriel` et montre la vue publique sans
hash. Les tests vérifient chaque transformation de type.

**Vérification.**

```bash
npx vitest run src/06-types-utilitaires
```

**Commit.**

```bash
git add src/06-types-utilitaires
git commit -m "feat(c1): add utility types examples"
```

#### Étape 8 — Mode strict

**But.** Voir ce que `strict: true` refuse et comment on traite `null`,
`undefined` et `unknown`.

**Ce qui change.** `src/07-strict/exemple.ts` ajoute `emailOuRepli`,
`lireMessage`, `trouverEmail` et `ExempleChampRempliPlusTard`. Le test contient
deux `@ts-expect-error` : `tsc` doit refuser ces lignes.

**Vérification.**

```bash
npx vitest run src/07-strict
npm run typecheck
```

**Commit.**

```bash
git add src/07-strict
git commit -m "feat(c1): add strict mode examples"
```

#### Étape 9 — DTO et `class-validator`

**But.** Écrire un DTO qui vérifie réellement une entrée à l'exécution.

**Ce qui change.** `src/08-dto-validation/exemple.ts` reprend
`CreerUtilisateurDto`, `CreerMaterielDto` et `PaginationDto` de B12. Le test
utilise `plainToInstance` et `validate` sans serveur HTTP.

**Vérification.**

```bash
npx vitest run src/08-dto-validation
```

**Commit.**

```bash
git add src/08-dto-validation
git commit -m "feat(c1): add dto validation examples"
```

#### Étape 10 — Exercices corrigés

**But.** Prouver les quatre notions par quatre petits exercices.

**Ce qui change.** `src/exercices/` contient les quatre corrections et leurs
tests. `EXERCICES.md` contient les énoncés et les indices.

**Vérification.**

```bash
npm test
```

Résultat réel : 12 fichiers, 56 tests.

**Commit.**

```bash
git add src/exercices EXERCICES.md
git commit -m "test(c1): add corrected exercises"
```

#### Étape 11 — Documentation et index

**But.** Relier C01 au parcours et noter les versions.

**Ce qui change.** `README.md`, `GUIDE.md`, `docs/00-fil-rouge.md` ;
`niveau-0/nestjs/README.md` marque C01 comme disponible ; `docs/VERSIONS.md`
ajoute la vérification de C01.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add README.md GUIDE.md docs ../README.md ../docs/VERSIONS.md
git commit -m "docs(c1): add typescript chapter guide"
```

## 4. Explication fichier par fichier

### `package.json`

**Rôle.** Figer les versions et définir les commandes du chapitre.

**Les lignes importantes.**

1. `"type": "module"` : le projet est en modules ES, comme B12. Les imports
   internes se terminent par `.js`.
2. `"engines.node"` reprend la fenêtre du socle : `^22.22.3 || ^24.15.0 ||
   >=26.0.0`.
3. `build` lance `tsc -p tsconfig.build.json`, pas `nest build` : C01 n'a pas
   d'application Nest à compiler.
4. `test` lance `vitest run`.
5. `typecheck` lance `tsc --noEmit` : c'est lui qui vérifie réellement les
   types, y compris les `expectTypeOf`.
6. `lint` lance `oxlint --type-aware src/`.
7. Aucune version n'utilise `^` ni `latest`.

**À retenir.** Un chapitre de types doit prouver deux choses : que le code
s'exécute (Vitest) et que les types sont corrects (`tsc`).

**Piège.** Croire que Vitest vérifie les types. Il exécute le JavaScript
transpilé ; `expectTypeOf` ne fait rien à l'exécution. C'est `tsc --noEmit` qui
lit les assertions de type.

### `tsconfig.json`

**Rôle.** Décrire le TypeScript du chapitre.

**Les lignes importantes.**

1. `"module": "nodenext"` et `"moduleResolution": "nodenext"` : les imports
   doivent inclure l'extension `.js`, même en TypeScript. C'est la règle de
   B12.
2. `"experimentalDecorators": true` : active les décorateurs historiques
   utilisés par NestJS (`@Controller`, `@Injectable`, `@Inject`).
3. `"emitDecoratorMetadata": true` : TypeScript écrit le type des paramètres
   du constructeur dans une métadonnée `design:paramtypes`. C'est ce que Nest
   lit pour résoudre une dépendance de classe.
4. `"strict": true` : active `strictNullChecks`, `noImplicitAny`,
   `strictFunctionTypes`, etc.
5. `"strictPropertyInitialization": false` : les DTO de `class-validator`
   déclarent `nom!: string` et sont remplis après `new`. B12 désactive cette
   vérification pour la même raison.
6. `"types": ["vitest/globals", "node"]` : donne `describe`, `it`, `expect`,
   `vi`, `process` et `Reflect` sans import.

**À retenir.** `strict` n'est pas qu'une option de style : il attrape les
`null` oubliés, les paramètres implicitement `any` et les champs non
initialisés.

**Piège.** Activer `strict` sans `strictPropertyInitialization: false` casse
tous les DTO qui utilisent `!`. Ce n'est pas une erreur du DTO : c'est le
compilateur qui ne sait pas que `ValidationPipe` le remplira.

### `tsconfig.build.json`

**Rôle.** Compiler seulement le code exécutable.

**Les lignes importantes.**

1. `extends` reprend `tsconfig.json`.
2. `rootDir: "./src"` et `outDir: "./dist"`.
3. `exclude: ["**/*.spec.ts"]` : les tests ne partent pas dans `dist/`.
4. `"types": ["node"]` : la démonstration n'a pas besoin des globals Vitest.

**À retenir.** Un artefact exécutable ne contient pas les tests.

**Piège.** Laisser `rootDir: "."` produit `dist/src/demo.js` au lieu de
`dist/demo.js`, et `npm start` ne trouve plus le fichier.

### `vitest.config.ts`

**Rôle.** Dire à Vitest quels fichiers sont des tests et quels seuils de
couverture appliquer.

**Les lignes importantes.**

1. `include: ['src/**/*.spec.ts']` : chaque test reste à côté de son exemple.
2. `passWithNoTests: false` : un dossier sans test échoue, il ne passe pas en
   silence.
3. `coverage.include: ['src/**/*.ts']` et `exclude` des specs et de `demo.ts`.
4. Seuils `85 / 80 / 85 / 85`. La mesure réelle est plus haute : 97,58 % des
   instructions, 92,64 % des branches, 100 % des fonctions, 97,50 % des lignes.

**À retenir.** La couverture est un garde-fou contre une baisse silencieuse,
pas un concours de pourcentage.

**Piège.** Mettre `passWithNoTests: true` masque un chemin `include` cassé.

### `src/01-types-interfaces/exemple.ts`

**Rôle.** Montrer des interfaces réelles de A04 et B12, et la différence entre
la forme du domaine et la forme HTTP.

**Les lignes importantes.**

1. `interface Note` et `DonneesNote` viennent de A04,
   `src/notes/note.interface.ts`. `DonneesNote` ne contient que les champs
   qu'un client peut envoyer.
2. `UtilisateurVue` et `UtilisateurDetail` viennent de B12,
   `src/utilisateurs/domain/depot-utilisateur.ts`. `extends` ajoute le hash
   dans la vue interne.
3. `MaterielVue` vient de B12, `src/catalogue/domain/depot-materiel.ts`.
   `description: string | null` est une union qui dit « chaîne ou absence ».
4. `MaterielReponse` vient de B12, `src/catalogue/catalogue.controller.ts`.
   `creeLe` est une `Date` dans le domaine et une `string` ISO dans la
   réponse : ce sont deux formes différentes.
5. `Probleme` vient de B12, `src/common/filtres/filtre-exceptions-http.ts`.
   `erreurs?` et `retry_after_secondes?` sont facultatifs.
6. `versVuePublique` recopie champ par champ. Elle ne peut pas renvoyer le
   hash par accident.
7. `versReponse` convertit la date avec `toISOString()`.

**À retenir.** Une interface est une forme de compilation. Elle n'existe plus à
l'exécution : un client peut envoyer n'importe quoi. C'est pour cela que B03
ajoute des DTO.

**Piège.** Croire qu'une interface valide les données. Elle ne valide rien.
`UtilisateurVue` ne protège pas une route ; `class-validator` le fait.

### `src/01-types-interfaces/exemple.spec.ts`

**Rôle.** Prouver la forme et l'absence du hash.

**Les lignes importantes.**

1. `expectTypeOf(versVuePublique).parameter(0).toEqualTypeOf<UtilisateurDetail>()`
   vérifie la signature à la compilation.
2. `expect('motDePasseHash' in vue).toBe(false)` vérifie le comportement à
   l'exécution.
3. `expectTypeOf<UtilisateurDetail>().toExtend<UtilisateurVue>()` vérifie
   l'héritage.

**À retenir.** Un bon test de types vérifie une signature ; un bon test
d'exécution vérifie une valeur.

**Piège.** Écrire `expectTypeOf` dans un fichier que `tsc` ne lit pas. Ici,
`tsconfig.json` inclut `src/**/*.ts`, donc les tests sont vérifiés.

### `src/02-generiques/exemple.ts`

**Rôle.** Montrer `ResultatPagine<T>` et `EnveloppeReponse<T>` de B12, puis
deux fonctions génériques.

**Les lignes importantes.**

1. `ResultatPagine<T>` vient de B12,
   `src/catalogue/domain/resultat-pagine.ts`. `T` est le type des éléments.
2. `EnveloppeReponse<T>` vient de B12,
   `src/common/interception/enveloppe-reponse.interceptor.ts`. `T` est le
   contenu de `donnees`.
3. `paginer<T>` reprend le calcul de `CatalogueService.listerMateriels`
   (B12) : `Math.ceil(total / taille)`.
4. `envelopper<T>` reprend la forme de B04/B12.
5. `premier<T>(elements: readonly T[]): T | undefined` montre qu'un générique
   peut être contraint par un tableau en lecture seule.
6. `indexerParId<T extends AvecId>` montre une contrainte `extends` : `T` doit
   avoir un `id: number`. C'est la même idée que `Repository<Materiel>` de
   TypeORM, qui connaît l'entité qu'il manipule.

**À retenir.** Un générique ne sert pas à écrire `any`. Il sert à garder le
lien entre l'entrée et la sortie.

**Piège.** `function identity<T>(x: T): T` est correct ; `function
identity(x: any): any` perd l'information. Le second compile, mais l'appelant
ne sait plus ce qu'il reçoit.

### `src/02-generiques/exemple.spec.ts`

**Rôle.** Prouver que le type des éléments est conservé.

**Les lignes importantes.**

1. `const page: ResultatPagine<number> = paginer(...)` vérifie l'affectation.
2. `expectTypeOf(page.elements).toEqualTypeOf<number[]>()` vérifie le type.
3. `expectTypeOf(enveloppe).toEqualTypeOf<EnveloppeReponse<{ statut: string }>>()`
   vérifie que `T` vaut bien `{ statut: string }`.
4. `expectTypeOf(premier([10, 20])).toEqualTypeOf<number | undefined>()`
   vérifie le retour possiblement absent.

**À retenir.** Un test de type se lit comme une phrase : « ceci doit avoir
exactement ce type ».

**Piège.** `toEqualTypeOf` est strict : `{ a: number }` et `{ a?: number }` ne
sont pas égaux. Utilise `toExtend` quand tu veux seulement vérifier qu'un type
en couvre un autre.

### `src/03-decorateurs/exemple.ts`

**Rôle.** Montrer un décorateur Nest et une métadonnée.

**Les lignes importantes.**

1. `import 'reflect-metadata';` doit être exécuté avant les décorateurs de
   `class-validator`. Sans lui, `Reflect.getMetadata` n'existe pas.
2. `@Controller('sante')` et `@Get()` viennent de A01,
   `src/sante/sante.controller.ts`. Nest lit ces décorateurs pour construire
   la table des routes.
3. `ROLES_KEY = 'roles'` vient de B12,
   `src/auth/decorators/roles.decorator.ts`. La garde et le décorateur doivent
   utiliser la même clé.
4. `Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles)` est une
   fabrique de décorateur. `@Roles('admin')` appelle `Roles`, qui renvoie le
   décorateur qui écrit la métadonnée.
5. `@Roles('admin')` sur `ControleurAdministration` pose une règle de classe.
6. `@Roles('admin', 'utilisateur')` sur `lireProfil` pose une règle de
   méthode.

**À retenir.** Un décorateur n'exécute pas la règle. Il attache une donnée.
`GardeRoles` (B12, `src/auth/garde-roles.ts`) lit cette donnée avec
`Reflector.getAllAndOverride`.

**Piège.** Croire que `@Roles('admin')` protège la route. Sans la garde
`GardeRoles` et sans `@UseGuards`, la métadonnée ne sert à rien.

### `src/03-decorateurs/exemple.spec.ts`

**Rôle.** Relire la métadonnée comme le fait Nest.

**Les lignes importantes.**

1. `Reflect.getMetadata(ROLES_KEY, cible)` lit la valeur brute.
2. `new Reflector().getAllAndOverride<Role[]>(ROLES_KEY, [methode, classe])`
   reproduit exactement B12 : la méthode gagne, la classe sert de repli.
3. `methodeDe` accède à la méthode par son nom pour éviter l'avertissement
   `unbound-method` d'oxlint.
4. Le dernier test appelle les méthodes des classes : un décorateur ne change
   pas le comportement d'une classe ordinaire.

**À retenir.** Une métadonnée est une valeur attachée à une cible (classe,
méthode, propriété). `Reflector` n'est qu'une lecture pratique.

**Piège.** Lire la métadonnée sur la mauvaise cible. Une règle posée sur la
méthode n'est pas sur la classe, et inversement. `getAllAndOverride` gère les
deux.

### `src/04-classes-injection/exemple.ts`

**Rôle.** Montrer pourquoi l'injection d'une interface a besoin d'un jeton.

**Les lignes importantes.**

1. `DEPOT_NOTES = Symbol('DEPOT_NOTES')` vient de A04,
   `src/notes/depot-notes.ts`. Un `Symbol` est unique : deux modules peuvent
   écrire le même texte sans collision.
2. `interface DepotNotes` décrit le contrat. Elle n'existe pas à l'exécution.
3. `DepotNotesMemoire implements DepotNotes` : `implements` vérifie à la
   compilation que la classe respecte le contrat, mais ne change pas le type
   de la classe.
4. `NotesService` reçoit `@Inject(DEPOT_NOTES) private readonly depot:
   DepotNotes`. Sans `@Inject`, Nest ne trouverait aucun jeton : le type est
   une interface, donc effacé.
5. `private readonly depot` est une propriété de paramètre : TypeScript crée
   le champ et affecte la valeur.
6. `@Module({ providers: [NotesService, { provide: DEPOT_NOTES, useClass:
   DepotNotesMemoire }] })` vient de A04,
   `src/notes/notes.module.ts`. `useClass` choisit l'implémentation.

**À retenir.** Une classe est un jeton d'injection ; une interface ne l'est
pas. Pour une interface, on fournit un jeton explicite et `@Inject`.

**Piège.** Écrire `constructor(private readonly depot: DepotNotes) {}` sans
`@Inject`. Nest démarre alors avec une erreur « Nest can't resolve
dependencies ».

### `src/04-classes-injection/exemple.spec.ts`

**Rôle.** Monter un module Nest sans HTTP et remplacer le dépôt.

**Les lignes importantes.**

1. `Test.createTestingModule({ imports: [NotesModule] }).compile()` monte le
   conteneur d'injection de A04.
2. `module.get(NotesService)` récupère l'instance.
3. `overrideProvider(DEPOT_NOTES).useValue(fauxDepot)` remplace
   l'implémentation par une doublure.
4. Les tests de création, remplacement et suppression couvrent le service.
5. `expectTypeOf<DepotNotesMemoire>().toExtend<DepotNotes>()` vérifie le
   contrat.

**À retenir.** L'injection permet de tester les règles du service sans base,
sans réseau et sans serveur HTTP.

**Piège.** Oublier `await` devant `compile()` : le module n'est pas prêt et
`get` échoue.

### `src/05-unions-narrowing/exemple.ts`

**Rôle.** Montrer les unions de B12 et le narrowing qui les rend utilisables.

**Les lignes importantes.**

1. `ROLES = ['utilisateur', 'admin'] as const` vient de B12,
   `src/utilisateurs/domain/role.ts`. `as const` garde les littéraux.
2. `Role = (typeof ROLES)[number]` transforme le tableau en union
   `'utilisateur' | 'admin'`.
3. `estRole(valeur: unknown): valeur is Role` est un prédicat de type. Après
   `if (estRole(valeur))`, le compilateur sait que `valeur` est un `Role`.
4. `ETATS_MATERIEL` et `TRIS_MATERIEL` viennent de B12,
   `src/catalogue/domain/depot-materiel.ts`.
5. `libelleEtat` utilise un `switch` exhaustif. Le `default` affecte l'état à
   `never` : si un état est ajouté, le compilateur refuse le fichier.
6. `estDoublonEmail(erreur: unknown)` vient de B12,
   `src/utilisateurs/utilisateurs.service.ts`. On vérifie la forme avant de
   lire `code` et `constraint`.
7. `RequeteAuthentifiee` a un champ `sessionActive?`. `sessionDe` transforme
   cette possibilité en garantie, sinon elle lève une erreur claire.
8. `descriptionAffichable` utilise `??` pour remplacer `null`.

**À retenir.** Une union n'est pas un `any` déguisé. Le compilateur t'oblige à
traiter chaque cas ou à vérifier la forme avant usage.

**Piège.** Utiliser `erreur.message` sur un `unknown` : `tsc` refuse. C'est
voulu. Vérifie `instanceof Error`, `typeof` ou la forme de l'objet.

### `src/05-unions-narrowing/exemple.spec.ts`

**Rôle.** Prouver les branches et les cas limites.

**Les lignes importantes.**

1. `estRole('admin')`, `estRole('superadmin')`, `estRole(42)` couvrent le prédicat.
2. `if (estRole(valeur)) { expectTypeOf(valeur).toEqualTypeOf<Role>(); }`
   prouve le narrowing à la compilation.
3. `libelleEtat` est testé sur les trois états.
4. `estDoublonEmail` est testé avec `code` direct, `driverError` imbriqué,
   une autre contrainte, `null`, une chaîne et un code non textuel.
5. `sessionDe({})` lève l'erreur prévue.

**À retenir.** Un narrowing se teste avec au moins un cas vrai et un cas faux.

**Piège.** Tester seulement le cas heureux. Les erreurs de forme sont
justement ce que `unknown` oblige à traiter.

### `src/06-types-utilitaires/exemple.ts`

**Rôle.** Montrer les transformations de types les plus utiles.

**Les lignes importantes.**

1. `Partial<UtilisateurReponse>` vient de B12,
   `src/utilisateurs/utilisateurs.controller.ts` : `champsPublics` construit
   une réponse partielle.
2. `ChangementsMateriel = Partial<Pick<NouveauMateriel, 'nom' | 'etat' |
   'description'>>` exprime la même idée que l'interface
   `ChangementsMateriel` de B12,
   `src/catalogue/domain/depot-materiel.ts` : seuls trois champs sont
   modifiables, et tous sont facultatifs.
3. `Record<number, string>` vient de B12,
   `src/common/filtres/filtre-exceptions-http.ts` : `TITRES` associe un code
   HTTP à un titre.
4. `Omit<UtilisateurReponse, 'motDePasseHash'>` retire le hash.
5. `Readonly<Pick<VuePublique, 'id' | 'email' | 'nom'>>` fige une vue de
   lecture.
6. `Awaited<ReturnType<typeof chargerVue>>` déballe une promesse.
7. `Parameters<typeof rechercher>[0]` récupère le type du paramètre.

**À retenir.** Les types utilitaires évitent de recopier une interface pour
chaque variante. Ils gardent un lien avec la forme d'origine.

**Piège.** `Omit` ne protège pas à l'exécution. Si tu construis un objet avec
le hash, il est toujours là ; c'est `class-transformer` et `@Exclude` (B04) qui
le retirent avant l'envoi.

### `src/06-types-utilitaires/exemple.spec.ts`

**Rôle.** Vérifier chaque transformation de type.

**Les lignes importantes.**

1. `expectTypeOf(champs).toEqualTypeOf<Partial<UtilisateurReponse>>()`.
2. `expectTypeOf<ChangementsMateriel>().toEqualTypeOf<{ nom?: string; etat?:
   string; description?: string | null }>()`.
3. `expectTypeOf<VuePublique>().not.toHaveProperty('motDePasseHash')`.
4. `expectTypeOf<VueChargee>().toEqualTypeOf<UtilisateurVue>()` prouve que
   `Awaited` a bien déballé la promesse.
5. `lecture.nom = 'Autre'` est précédé d'un `@ts-expect-error` : `Readonly`
   doit refuser l'affectation.

**À retenir.** `@ts-expect-error` est une preuve : sans l'erreur attendue,
`tsc` signale une directive inutilisée. C'est exactement l'erreur TS2578 que
nous avons rencontrée.

**Piège.** Mettre `@ts-expect-error` sur la mauvaise ligne. La directive ne
couvre que la ligne suivante.

### `src/07-strict/exemple.ts`

**Rôle.** Montrer ce que `strict` refuse et comment le satisfaire.

**Les lignes importantes.**

1. `UtilisateurStrict` a `email?` et `supprimeLe: Date | null`.
2. `emailOuRepli` utilise `??` pour traiter l'absence.
3. `estSupprime` compare explicitement à `null`.
4. `lireMessage(erreur: unknown)` vérifie `instanceof Error`, puis `typeof`,
   puis renvoie un repli. Aucun `any`.
5. `trouverEmail` renvoie `string | null` : l'appelant doit traiter les deux
   cas.
6. `ExempleChampRempliPlusTard` déclare `nom!: string`. C'est le même motif
   que les DTO de B12, par exemple `src/catalogue/dto/creer-materiel.dto.ts`.

**À retenir.** `strict` déplace les erreurs de l'exécution vers la compilation.
C'est plus tôt et moins cher.

**Piège.** Mettre `!` partout pour faire taire le compilateur. Le `!` est une
promesse ; si le champ n'est pas rempli, l'erreur revient à l'exécution.

### `src/07-strict/exemple.spec.ts`

**Rôle.** Prouver les branches strictes.

**Les lignes importantes.**

1. `emailOuRepli` est testé avec et sans email.
2. `estSupprime` est testé avec `null` et une date.
3. `lireMessage` est testé avec `Error`, une chaîne et un objet quelconque ;
   `expectTypeOf(lireMessage).parameter(0).toBeUnknown()` vérifie la signature.
4. `trouverEmail` renvoie `null` quand l'identifiant manque.
5. Deux `@ts-expect-error` prouvent que `null` et `42` ne sont pas des
   `string`.

**À retenir.** Un test peut prouver qu'une erreur de compilation existe. C'est
utile pour une règle de type.

**Piège.** Croire que le test échoue à l'exécution. `vitest` exécute les lignes
et elles passent ; c'est `tsc` qui vérifie la directive.

### `src/08-dto-validation/exemple.ts`

**Rôle.** Montrer les DTO réels de B12 et leurs décorateurs.

**Les lignes importantes.**

1. `import 'reflect-metadata';` doit passer avant les imports de
   `class-validator`.
2. `CreerUtilisateurDto` vient de B12,
   `src/utilisateurs/dto/creer-utilisateur.dto.ts`. `@Transform` normalise
   l'email avant `@IsEmail`.
3. `@Length(1, 120)` et `@MinLength(12)` donnent les messages en français.
4. `CreerMaterielDto` vient de B12,
   `src/catalogue/dto/creer-materiel.dto.ts`. `@IsOptional` laisse passer
   l'absence ; `@IsIn(['neuf', 'bon', 'use'])` ferme les valeurs.
5. `PaginationDto` vient de B12,
   `src/catalogue/dto/pagination.dto.ts`. `@Type(() => Number)` convertit le
   texte de l'URL avant `@IsInt`.
6. `mot_de_passe!: string` : le `!` est nécessaire parce que `strict` est
   actif et que la classe est remplie après `new`.

**À retenir.** Une interface disparaît ; un DTO reste. `ValidationPipe`
(B03/B12) lit les décorateurs à l'exécution et renvoie un 400 avant le service.

**Piège.** Valider un objet littéral sans `plainToInstance`. `validate` a
besoin d'une instance de la classe pour retrouver les décorateurs. B12 fait
`plainToInstance` avant `validate` dans ses tests et `ValidationPipe` le fait
pour les routes.

### `src/08-dto-validation/exemple.spec.ts`

**Rôle.** Tester les DTO sans HTTP.

**Les lignes importantes.**

1. `analyser` fait `plainToInstance`, `validate`, puis aplatit
   `constraints`.
2. Le premier test vérifie la normalisation de l'email et du nom.
3. Le deuxième vérifie deux messages d'erreur exacts.
4. Le troisième vérifie qu'une description absente reste `undefined` et
   qu'une description vide devient `null`.
5. Le quatrième vérifie un état inconnu.
6. Les deux derniers vérifient la conversion de pagination et les bornes.

**À retenir.** Un DTO se teste sans serveur : c'est une classe ordinaire plus
des décorateurs.

**Piège.** Oublier `await` devant `validate` : la promesse n'est pas résolue et
les erreurs ne sont jamais lues.

### `src/exercices/01-compter-par-etat.ts`

**Rôle.** Corrigé de l'exercice 1.

**Les lignes importantes.**

1. `estEtatMateriel(valeur: string): valeur is EtatMateriel` vérifie
   l'appartenance à `ETATS_MATERIEL`.
2. `Record<EtatMateriel, number>` initialise les trois clés à zéro.
3. La boucle ignore un état inconnu au lieu de planter.

**À retenir.** Un `Record` exhaustif et un prédicat de type rendent le
compteur sûr.

**Piège.** Initialiser seulement les clés rencontrées : le résultat n'aurait
plus le type `Record<EtatMateriel, number>`.

### `src/exercices/02-page-generique.ts`

**Rôle.** Corrigé de l'exercice 2.

**Les lignes importantes.**

1. `pageDe<T>` garde le type des éléments.
2. `page < 1` et `taille < 1` lèvent une erreur claire.
3. `Math.ceil(total / taille)` calcule le nombre de pages.

**À retenir.** Une fonction générique peut aussi valider ses paramètres.

**Piège.** Diviser par zéro quand `taille` vaut `0` : la vérification est
avant le calcul.

### `src/exercices/03-roles-metadonnees.ts`

**Rôle.** Corrigé de l'exercice 3.

**Les lignes importantes.**

1. `Roles` est une fabrique qui appelle `SetMetadata`.
2. `rolesDeMethode` vérifie que la cible est bien une fonction avant
   `Reflect.getMetadata`.
3. `rolesDeClasse` lit la métadonnée de la classe.
4. Une valeur absente ou non tableau renvoie `[]`.

**À retenir.** `Reflect.getMetadata` accepte une cible objet/fonction. Vérifier
la cible évite une erreur à l'exécution.

**Piège.** Typer le résultat en `Role[]` sans vérifier : `Reflect` renvoie
`any`. Le `Array.isArray` est la barrière.

### `src/exercices/04-dto-recherche.ts`

**Rôle.** Corrigé de l'exercice 4.

**Les lignes importantes.**

1. `RechercheMaterielsDto extends PaginationDto` réutilise `page` et `taille`.
2. `q` est facultatif, normalisé, entre 2 et 80 caractères.
3. `etat` et `tri` utilisent `@IsIn([...ETATS_MATERIEL])` et
   `@IsIn([...TRIS_MATERIEL])`.
4. `tri` vaut `'recent'` par défaut.

**À retenir.** Un DTO peut hériter d'un autre DTO : les décorateurs du parent
sont conservés.

**Piège.** Écrire `@IsIn(ETATS_MATERIEL)` sans spread : `@IsIn` attend un
tableau mutable, pas un tuple en lecture seule. Le spread crée un tableau
ordinaire.

### `src/demo.ts`

**Rôle.** Exécuter une petite démonstration après `npm run build`.

**Les lignes importantes.**

1. `paginer` affiche la pagination.
2. `envelopper` affiche l'enveloppe et son horodatage.
3. `normaliserEmail`, `libelleEtat`, `titreHttp` affichent des résultats
   simples.
4. `new CreerMaterielDto()` montre qu'un DTO est une classe.
5. `compterParEtat` affiche le corrigé de l'exercice 1.

**À retenir.** Un chapitre de types peut quand même produire un artefact
exécutable, sans serveur.

**Piège.** Lancer `npm start` avant `npm run build` : `dist/demo.js` n'existe
pas encore.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `TypeError: Reflect.getMetadata is not a function` | `reflect-metadata` n'est pas importé avant `class-validator` | ajouter `import 'reflect-metadata';` en premier |
| `TS2578: Unused '@ts-expect-error' directive` | la directive ne couvre pas la ligne qui échoue | la placer juste avant l'affectation fautive |
| `TS2540: Cannot assign to 'nom' because it is a read-only property` | `Readonly` fait son travail | garder l'erreur et la prouver avec `@ts-expect-error` |
| `TS2345: Argument of type 'unknown' is not assignable to parameter of type 'Object'` | `Reflect.getMetadata` reçoit un `unknown` | vérifier `typeof cible === 'function'` avant l'appel |
| `TS2564: Property 'nom' has no initializer` | `strictPropertyInitialization` est actif | initialiser, ou utiliser `!` pour un DTO rempli après `new` |
| `TS18048: 'x' is possibly 'undefined'` | `strictNullChecks` est actif | tester `undefined` ou utiliser `??` |
| `TS7006: Parameter 'x' implicitly has an 'any' type` | `noImplicitAny` est actif | écrire le type du paramètre |
| `Cannot find module './exemple.js'` | l'import n'a pas l'extension `.js` en NodeNext | ajouter `.js`, même en TypeScript |
| `error TS1479: ... is a CommonJS module` | mélange ESM/CJS | garder `"type": "module"` et NodeNext |
| `No test files found` | chemin `include` faux ou fichier hors `src/` | vérifier `vitest.config.ts` |
| `Avoid referencing unbound methods` | une méthode est passée sans son `this` | capturer la méthode par son nom ou utiliser `vi.fn` |
| `Coverage for branches ... does not meet threshold` | des branches ne sont pas testées | ajouter un test de cas faux ou une valeur invalide |

### Le vrai `Reflect.getMetadata is not a function`

Le premier lancement de `src/08-dto-validation/exemple.spec.ts` a échoué :

```text
TypeError: Reflect.getMetadata is not a function
 ❯ node_modules/src/decorators/type.decorator.ts:15:44
```

Cause : `class-validator` utilise `Reflect.getMetadata` au chargement de la
classe, avant que `reflect-metadata` ne soit exécuté. Correction : ajouter
`import 'reflect-metadata';` en premier dans `exemple.ts` et dans
`src/exercices/04-dto-recherche.ts`. Vérification : `npm test` repasse.

### Le vrai `Unused '@ts-expect-error' directive`

Dans `src/06-types-utilitaires/exemple.spec.ts`, la directive était placée
avant la déclaration `const lecture`, alors que l'erreur se produisait sur
l'affectation `lecture.nom = 'Autre'` :

```text
src/06-types-utilitaires/exemple.spec.ts(87,5): error TS2578: Unused '@ts-expect-error' directive.
src/06-types-utilitaires/exemple.spec.ts(89,13): error TS2540: Cannot assign to 'nom' because it is a read-only property.
```

Correction : déplacer la directive juste avant l'affectation. C'est une vraie
erreur rencontrée pendant l'écriture du chapitre.

### Le vrai `unknown` et `Reflect`

Dans `src/exercices/03-roles-metadonnees.ts`, `Reflect.getMetadata` recevait un
`unknown` :

```text
src/exercices/03-roles-metadonnees.ts(19,48): error TS2345: Argument of type 'unknown' is not assignable to parameter of type 'Object'.
```

Correction : vérifier que la cible est une fonction avant l'appel.

```ts
if (typeof methode !== 'function') {
  return [];
}
```

Cela évite aussi une erreur à l'exécution quand le nom de méthode n'existe
pas.

### Pourquoi `strictPropertyInitialization` est à `false`

B12 garde `strict: true` mais désactive `strictPropertyInitialization`. Les DTO
déclarent `nom!: string` et sont remplis par `plainToInstance` ou par
`ValidationPipe` après `new`. Le compilateur ne peut pas le savoir. Le `!` est
une promesse explicite, pas un contournement général.

### Pourquoi `expectTypeOf` ne suffit pas avec Vitest

`expectTypeOf` ne fait rien à l'exécution. Vitest transpile et exécute le
fichier, mais ne vérifie pas les types. C'est `npm run typecheck` qui lit les
assertions. Les deux commandes sont nécessaires :

```bash
npm run typecheck
npm test
```

## 6. Exercices corrigés

### Exercice 1 — compter les matériels par état

#### Énoncé

Écris `compterParEtat(materiels: readonly MaterielVue[]):
Record<EtatMateriel, number>`. La fonction compte les matériels par état
(`neuf`, `bon`, `use`) et ignore un état inconnu.

#### Contraintes

- [ ] utiliser `EtatMateriel` et `ETATS_MATERIEL` de la notion 5 ;
- [ ] ne pas écrire `any` ;
- [ ] renvoyer les trois clés, même quand le total vaut zéro ;
- [ ] ajouter un prédicat de type `estEtatMateriel`.

#### Indice

Un `Record<EtatMateriel, number>` se construit avec les trois clés initialisées
à `0`. Un prédicat de type ressemble à `valeur is EtatMateriel`.

#### Correction

```ts
import type { MaterielVue } from '../01-types-interfaces/exemple.js';
import {
  ETATS_MATERIEL,
  type EtatMateriel,
} from '../05-unions-narrowing/exemple.js';

export function estEtatMateriel(valeur: string): valeur is EtatMateriel {
  return (ETATS_MATERIEL as readonly string[]).includes(valeur);
}

export function compterParEtat(
  materiels: readonly MaterielVue[],
): Record<EtatMateriel, number> {
  const compteur: Record<EtatMateriel, number> = {
    neuf: 0,
    bon: 0,
    use: 0,
  };

  for (const materiel of materiels) {
    if (estEtatMateriel(materiel.etat)) {
      compteur[materiel.etat] += 1;
    }
  }

  return compteur;
}
```

#### Vérification

```bash
npx vitest run src/exercices/01-compter-par-etat.spec.ts
```

Résultat attendu : 2 tests passés.

#### Ce que l'exercice apprend

Un `Record` exhaustif et un prédicat de type rendent un compteur sûr : une
valeur inconnue ne peut pas être comptée par accident.

### Exercice 2 — une page générique

#### Énoncé

Écris `pageDe<T>(elements, page, taille, total)` qui renvoie un
`ResultatPagine<T>`. Le nombre de pages est arrondi au-dessus et les valeurs
invalides lèvent une erreur claire.

#### Contraintes

- [ ] réutiliser `ResultatPagine<T>` et `Pagination` de la notion 2 ;
- [ ] refuser `page < 1` et `taille < 1` ;
- [ ] conserver le type des éléments ;
- [ ] aucun `any`.

#### Indice

`Math.ceil(total / taille)` donne le nombre de pages. Le tableau d'éléments
n'est pas modifié.

#### Correction

```ts
import type {
  Pagination,
  ResultatPagine,
} from '../02-generiques/exemple.js';

export function pageDe<T>(
  elements: T[],
  page: number,
  taille: number,
  total: number,
): ResultatPagine<T> {
  if (page < 1) {
    throw new Error('Le numéro de page doit être au moins 1.');
  }

  if (taille < 1) {
    throw new Error('La taille de page doit être au moins 1.');
  }

  const pagination: Pagination = {
    page,
    taille,
    total,
    nombre_pages: Math.ceil(total / taille),
  };

  return { elements, pagination };
}
```

#### Vérification

```bash
npx vitest run src/exercices/02-page-generique.spec.ts
```

Résultat attendu : 3 tests passés.

#### Ce que l'exercice apprend

Un générique n'est pas réservé aux listes de `string`. Il garde le type de
n'importe quel élément, et il peut quand même valider ses paramètres.

### Exercice 3 — rôles et métadonnées

#### Énoncé

Recrée le décorateur `@Roles` de B10/B12 et deux fonctions
`rolesDeMethode(prototype, nom)` et `rolesDeClasse(classe)` qui lisent la
métadonnée. Sans règle, elles renvoient un tableau vide.

#### Contraintes

- [ ] utiliser `SetMetadata` de `@nestjs/common` ;
- [ ] exporter `ROLES_KEY` ;
- [ ] importer `reflect-metadata` avant les décorateurs ;
- [ ] une méthode inconnue renvoie `[]` sans planter.

#### Indice

`Reflect.getMetadata(ROLES_KEY, cible)` renvoie la valeur posée par
`SetMetadata`. Vérifie que la valeur est bien un tableau avant de la typer.

#### Correction

```ts
import 'reflect-metadata';
import { SetMetadata } from '@nestjs/common';
import type { Role } from '../05-unions-narrowing/exemple.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export function rolesDeMethode(
  prototype: object,
  nomMethode: string,
): Role[] {
  const methode = (prototype as Record<string, unknown>)[nomMethode];

  if (typeof methode !== 'function') {
    return [];
  }

  const roles = Reflect.getMetadata(ROLES_KEY, methode);

  return Array.isArray(roles) ? (roles as Role[]) : [];
}

export function rolesDeClasse(classe: object): Role[] {
  const roles = Reflect.getMetadata(ROLES_KEY, classe);

  return Array.isArray(roles) ? (roles as Role[]) : [];
}
```

#### Vérification

```bash
npx vitest run src/exercices/03-roles-metadonnees.spec.ts
```

Résultat attendu : 3 tests passés.

#### Ce que l'exercice apprend

Un décorateur pose une donnée ; une fonction séparée la relit. C'est la
séparation qui rend `GardeRoles` testable sans monter une application HTTP.

### Exercice 4 — le DTO de recherche

#### Énoncé

Écris `RechercheMaterielsDto`, qui étend `PaginationDto` et ajoute `q`
(facultatif, 2 à 80 caractères), `etat` (facultatif, `neuf`, `bon` ou `use`) et
`tri` (`recent` par défaut, ou `nom`).

#### Contraintes

- [ ] normaliser `q`, `etat` et `tri` en minuscules sans espaces ;
- [ ] utiliser `@IsOptional`, `@IsString`, `@MinLength`, `@MaxLength`,
      `@IsIn` et `@Transform` ;
- [ ] les valeurs autorisées viennent de `ETATS_MATERIEL` et `TRIS_MATERIEL` ;
- [ ] un état ou un tri inconnu produit un message en français.

#### Indice

`ListerMaterielsDto` de B11/B12 fait exactement cela. Ici, tu l'écris depuis
les constantes de la notion 5.

#### Correction

```ts
import 'reflect-metadata';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationDto } from '../08-dto-validation/exemple.js';
import {
  ETATS_MATERIEL,
  type EtatMateriel,
  TRIS_MATERIEL,
  type TriMateriel,
} from '../05-unions-narrowing/exemple.js';

export class RechercheMaterielsDto extends PaginationDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'La recherche doit être une chaîne.' })
  @MinLength(2, {
    message: 'La recherche doit contenir au moins 2 caractères.',
  })
  @MaxLength(80, {
    message: 'La recherche ne doit pas dépasser 80 caractères.',
  })
  q?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn([...ETATS_MATERIEL], {
    message: "L'état doit valoir neuf, bon ou use.",
  })
  etat?: EtatMateriel;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn([...TRIS_MATERIEL], {
    message: 'Le tri doit valoir recent ou nom.',
  })
  tri: TriMateriel = 'recent';
}
```

#### Vérification

```bash
npx vitest run src/exercices/04-dto-recherche.spec.ts
```

Résultat attendu : 4 tests passés.

#### Ce que l'exercice apprend

Un DTO peut hériter d'un autre DTO. `@IsIn` a besoin d'un tableau ordinaire :
le spread `[...ETATS_MATERIEL]` transforme le tuple en lecture seule.

### Vérifier les quatre exercices d'un coup

```bash
npm test
```

Résultat réel : **12 fichiers, 56 tests**.

## 7. Pour aller plus loin

- **TypeScript — Everyday Types** —
  <https://www.typescriptlang.org/docs/handbook/2/everyday-types.html> — les
  types de base, les interfaces, les unions et les littéraux.
- **TypeScript — Generics** —
  <https://www.typescriptlang.org/docs/handbook/2/generics.html> — comment
  écrire une fonction ou une interface qui garde le type de ses éléments.
- **NestJS — Providers** — <https://docs.nestjs.com/providers> — l'injection
  de dépendances, les classes comme jetons et les interfaces qui disparaissent
  à la compilation.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm test`.
- [ ] `npm run typecheck` passe (`tsc --noEmit`, `strict: true`).
- [ ] `npm run lint` passe, sans avertissement.
- [ ] `npm run test:unit` passe (12 fichiers, 56 tests).
- [ ] `npm run test:cov` respecte les seuils `85 / 80 / 85 / 85` :
      statements 97,58 %, branches 92,64 %, functions 100 %, lines 97,50 %.
- [ ] `npm run build` compile `src/` dans `dist/`.
- [ ] `npm run start` exécute la démonstration.
- [ ] Chaque notion cite un fichier réel de A01 à B12.
- [ ] Les quatre exercices ont un énoncé, un indice, un corrigé et un test.
- [ ] Chaque étape a son commit en anglais si tu rejoues le chapitre.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Aucun front-end, aucune base de données, aucun Docker.
- [ ] Les sources sont citées et libres.
- [ ] Les décisions de conception validées sont conservées sans changement.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B12 — Mise en production](../B12-mise-en-production/GUIDE.md) · **Étape suivante :** [C02 — Révision finale : le raccourcisseur d'URL](../C02-revision-raccourcisseur/GUIDE.md)
<!-- parcours-nav-footer:end -->
