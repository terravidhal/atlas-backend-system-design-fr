# Bonus C01 — TypeScript utile pour NestJS

Ce dossier est un atelier TypeScript complet et autonome. Il part du socle et
des versions du code final de **B12**, puis isole le TypeScript qui sert
vraiment à lire et écrire les chapitres **A01 à B12** : types et interfaces,
génériques, décorateurs et métadonnées, classes et injection, unions et
narrowing, types utilitaires, mode strict, DTO et `class-validator`.

Chaque notion est montrée sur un extrait réel d'un chapitre précédent, avec le
fichier et le chapitre d'origine. Le guide pas à pas, les explications de
fichiers, les erreurs fréquentes et les exercices corrigés sont dans
[`GUIDE.md`](GUIDE.md). Le tableau des citations est dans
[`docs/00-fil-rouge.md`](docs/00-fil-rouge.md) et les énoncés dans
[`EXERCICES.md`](EXERCICES.md).

## Objectif

À la fin de ce chapitre :

- on lit une interface et on sait qu'elle disparaît à l'exécution ;
- on écrit un générique qui conserve le type des éléments ;
- on explique un décorateur, une fabrique de décorateur et une métadonnée ;
- on distingue une classe (jeton d'injection) d'une interface (jeton absent) ;
- on utilise `as const`, les unions, les prédicats de type et `never` ;
- on choisit entre `Partial`, `Pick`, `Omit`, `Readonly`, `Record`,
  `ReturnType`, `Awaited` et `Parameters` ;
- on explique ce que `strict` active et pourquoi les DTO utilisent `!` ;
- on écrit un DTO `class-validator` qui refuse une entrée invalide ;
- on lance `tsc` en mode strict et Vitest ;
- on réussit les quatre exercices sans copier-coller.

**Pourquoi ce chapitre existe.** A01 à B12 utilisent TypeScript partout, mais
chaque chapitre se concentre sur NestJS. C01 ralentit sur les types qui
reviennent sans arrêt : la forme d'une réponse, un générique de pagination, un
décorateur de rôle, un jeton d'injection, un `unknown` vérifié, un DTO validé.
Ce ne sont pas des types « théoriques » : ce sont ceux du code déjà écrit.

**Ce que l'on ne fait pas encore.** Aucun front-end, aucun serveur HTTP à
lancer, aucune base de données. On ne traite pas les types conditionnels
avancés, les mapped types, les template literal types ni TypeScript 7. On ne
change aucune décision de conception.

**Comment lire ce chapitre.** Le dossier est déjà complet et se lance seul.
Lis l'objectif et l'arborescence, puis rejoue les étapes. Les fichiers
`src/01-*` à `src/08-*` se lisent dans l'ordre. Les quatre exercices sont dans
`src/exercices/` et leurs tests passent déjà.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B12**.
- Aucune base de données, aucun Docker.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer

```bash
npm ci
```

C01 n'ajoute aucune dépendance par rapport à B12 : il réutilise NestJS 12,
TypeScript 6.0.3, `class-validator`, `class-transformer`, `reflect-metadata`,
Vitest 5.1.2 et oxlint. L'installation réelle a ajouté 83 paquets et n'a
signalé aucune vulnérabilité.

### 2. Vérifier les types et les tests

```bash
npm run typecheck
npm test
```

`npm run typecheck` lance `tsc --noEmit` avec `strict: true`. `npm test` lance
Vitest sur les exemples et les exercices.

### 3. Construire et exécuter la démonstration

```bash
npm run build
npm run start
```

La démonstration n'ouvre aucun port : elle affiche une pagination, une
enveloppe, un email normalisé, un libellé d'état, un titre HTTP, un DTO et un
compteur. Elle prouve que le code des notions est du TypeScript ordinaire,
compilé en JavaScript.

### 4. Lancer la couverture

```bash
npm run test:cov
```

Les seuils sont `85 / 80 / 85 / 85`. La mesure réelle du 7 décembre 2026 est
dans la section « Vérification ».

## Ce que C01 couvre

| Notion | Fichier C01 | Extrait réel |
|---|---|---|
| Types et interfaces | `src/01-types-interfaces/exemple.ts` | A04 `note.interface.ts`, B12 `depot-utilisateur.ts`, `depot-materiel.ts` |
| Génériques | `src/02-generiques/exemple.ts` | B12 `resultat-pagine.ts`, `enveloppe-reponse.interceptor.ts` |
| Décorateurs et métadonnées | `src/03-decorateurs/exemple.ts` | A01 `sante.controller.ts`, B12 `roles.decorator.ts`, `garde-roles.ts` |
| Classes et injection | `src/04-classes-injection/exemple.ts` | A04 `depot-notes.ts`, `notes.service.ts`, `notes.module.ts` |
| Unions et narrowing | `src/05-unions-narrowing/exemple.ts` | B12 `role.ts`, `depot-materiel.ts`, `utilisateurs.service.ts`, `session.ts` |
| Types utilitaires | `src/06-types-utilitaires/exemple.ts` | B12 `utilisateurs.controller.ts`, `utilisateur-reponse.ts`, `filtre-exceptions-http.ts` |
| Mode strict | `src/07-strict/exemple.ts` | B12 `tsconfig.json`, `utilisateurs.service.ts`, `session.ts` |
| DTO et `class-validator` | `src/08-dto-validation/exemple.ts` | B12 `creer-utilisateur.dto.ts`, `creer-materiel.dto.ts`, `pagination.dto.ts` |

## Les quatre exercices

| # | Exercice | Notion | Corrigé |
|---|---|---|---|
| 1 | Compter les matériels par état | unions, `Record`, prédicat de type | `src/exercices/01-compter-par-etat.ts` |
| 2 | Construire une page générique | génériques, `ResultatPagine<T>` | `src/exercices/02-page-generique.ts` |
| 3 | Recréer `@Roles` et lire la métadonnée | décorateurs, `Reflect` | `src/exercices/03-roles-metadonnees.ts` |
| 4 | Écrire le DTO de recherche | DTO, `class-validator` | `src/exercices/04-dto-recherche.ts` |

Les énoncés, contraintes et indices sont dans [`EXERCICES.md`](EXERCICES.md).
Les tests des quatre corrections sont exécutés par `npm test`.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run typecheck` | vérifie les types avec `tsc --noEmit` |
| `npm run lint` | analyse `src/` avec oxlint |
| `npm test` | lance les 12 fichiers de tests |
| `npm run test:unit` | alias de `npm test` |
| `npm run test:cov` | tests et couverture avec seuils |
| `npm run build` | compile `src/` dans `dist/` |
| `npm run start` | exécute la démonstration compilée |
| `npm run demo` | identique à `npm run start` |
| `npm run format` | formate `src/` avec Prettier |

## Structure

```text
C01-typescript-pour-nestjs/
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  tsconfig.json                         strict, décorateurs, NodeNext
  tsconfig.build.json                   compilation sans les specs
  vitest.config.ts                      tests et couverture
  src/
    demo.ts                             démonstration exécutable
    01-types-interfaces/
      exemple.ts                        interfaces réelles de A04 et B12
      exemple.spec.ts                   tests et vérifications de types
    02-generiques/
      exemple.ts                        ResultatPagine<T>, EnveloppeReponse<T>
      exemple.spec.ts
    03-decorateurs/
      exemple.ts                        @Roles, SetMetadata, @Controller
      exemple.spec.ts
    04-classes-injection/
      exemple.ts                        jeton Symbol, @Inject, Module
      exemple.spec.ts                   Test.createTestingModule et doublure
    05-unions-narrowing/
      exemple.ts                        as const, type predicate, never
      exemple.spec.ts
    06-types-utilitaires/
      exemple.ts                        Partial, Pick, Omit, Record, Awaited
      exemple.spec.ts
    07-strict/
      exemple.ts                        unknown, null, champ défini plus tard
      exemple.spec.ts
    08-dto-validation/
      exemple.ts                        DTO réels de B12
      exemple.spec.ts
    exercices/
      01-compter-par-etat.ts            corrigé 1
      01-compter-par-etat.spec.ts
      02-page-generique.ts              corrigé 2
      02-page-generique.spec.ts
      03-roles-metadonnees.ts           corrigé 3
      03-roles-metadonnees.spec.ts
      04-dto-recherche.ts               corrigé 4
      04-dto-recherche.spec.ts
  docs/
    00-fil-rouge.md                     notion -> fichier -> chapitre
  EXERCICES.md                          énoncés et indices
  README.md                             ce fichier
  GUIDE.md                              le cours pas à pas
  LICENSE                               licence MIT
```

## Versions

Les versions sont figées et vérifiées. C01 n'ajoute aucun paquet au socle de
B12.

| Outil ou paquet | Version |
|---|---|
| Node.js utilisé pour la vérification | `24.22.1` |
| TypeScript | `6.0.3` |
| Vitest | `5.1.2` |
| `@nestjs/common` | `12.6.3` |
| `@nestjs/core` | `12.6.3` |
| `@nestjs/testing` | `12.6.3` |
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
| `reflect-metadata` | `0.2.2` |
| `rxjs` | `7.8.2` |
| `oxlint` | `1.96.0` |
| `oxlint-tsgolint` | `7.0.2009` |
| `prettier` | `3.10.2` |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

Commandes rejouées dans ce dossier le **7 décembre 2026**, avec Node
**24.22.1** :

```text
npm ci               : 83 paquets ajoutés, 0 vulnérabilité
npm run lint         : OK, aucun avertissement
npm run typecheck    : OK
npm test             : 12 fichiers, 56 tests passés
npm run test:cov     : 97,58 % statements (121/124), 92,64 % branches (63/68),
                       100 % functions (54/54), 97,50 % lines (117/120)
npm run build        : OK
npm run start        : démonstration exécutée, sortie réelle ci-dessous
```

Seuils de `vitest.config.ts` : `85 / 80 / 85 / 85`. Ils sont respectés.

Sortie réelle de `npm run start` :

```text
Page : {"page":1,"taille":2,"total":3,"nombre_pages":2}
Enveloppe : {"donnees":{"statut":"ok"},"meta":{"chemin":"/sante","methode":"GET","horodatage":"2026-12-07T08:47:59.673Z"}}
Email normalisé : camille@exemple.test
État : Bon état
Titre HTTP 503 : Service indisponible
DTO : 3 champ(s) initialisé(s)
Compteur : {"neuf":0,"bon":1,"use":0}
```

Les tests couvrent :

- la lecture d'interfaces et l'absence de hash dans la vue publique ;
- la pagination et l'enveloppe génériques ;
- les métadonnées de `@Roles`, avec priorité de la méthode sur la classe ;
- l'injection d'un dépôt par jeton `Symbol` et son remplacement dans un test ;
- les unions, le `switch` exhaustif et le narrowing de `unknown` ;
- `Partial`, `Pick`, `Omit`, `Readonly`, `Record`, `ReturnType`, `Awaited` et
  `Parameters` ;
- le mode strict, y compris deux erreurs de compilation volontairement
  attendues par `@ts-expect-error` ;
- les DTO `class-validator` réels de B12 et leurs erreurs en français ;
- les quatre exercices.

## Sources

Consultées le 7 décembre 2026.

- TypeScript — Everyday Types :
  <https://www.typescriptlang.org/docs/handbook/2/everyday-types.html>
- TypeScript — Generics :
  <https://www.typescriptlang.org/docs/handbook/2/generics.html>
- TypeScript — Decorators :
  <https://www.typescriptlang.org/docs/handbook/decorators.html>
- TypeScript — Narrowing :
  <https://www.typescriptlang.org/docs/handbook/2/narrowing.html>
- TypeScript — Utility Types :
  <https://www.typescriptlang.org/docs/handbook/utility-types.html>
- TypeScript — Classes :
  <https://www.typescriptlang.org/docs/handbook/2/classes.html>
- TypeScript — TSConfig `strict` :
  <https://www.typescriptlang.org/tsconfig/strict.html>
- NestJS — Providers : <https://docs.nestjs.com/providers>
- NestJS — Custom decorators :
  <https://docs.nestjs.com/custom-decorators>
- class-validator — README :
  <https://github.com/typestack/class-validator>
- Vitest — `expectTypeOf` : <https://vitest.dev/api/expect-typeof>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Décisions

- C01 part du code final de B12 et réutilise ses versions exactes.
- C01 ne dépend ni de PostgreSQL, ni de Docker, ni d'un serveur HTTP.
- Les extraits de A01 à B12 sont recopiés dans `src/`, avec leur origine en
  commentaire : le dossier reste autonome.
- `strict: true` est conservé ; `strictPropertyInitialization` reste à `false`
  comme en B12, parce que les DTO sont remplis à l'exécution.
- Les tests de types utilisent `expectTypeOf` et sont aussi vérifiés par
  `tsc --noEmit`.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM `1.1.4`, TypeScript `6.0.3` et `synchronize: false`.

## Ce que C01 ne fait pas

- Aucun front-end.
- Aucune route HTTP à lancer.
- Aucune base de données.
- Aucun type conditionnel avancé, mapped type ou template literal type.
- Aucun passage à TypeScript 7.
- Aucune modification des chapitres A01 à B12.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
