# Chapitre A01 — Premier contrôleur NestJS

Ce dossier est un projet NestJS complet et autonome. Il montre comment installer
les outils, créer un projet, comprendre la structure générée et exposer une
première route HTTP.

Le guide pas à pas, les explications de fichiers et l'exercice corrigé sont dans
[`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre, l'API répond sur `GET /sante` :

```json
{ "statut": "ok" }
```

Le projet contient aussi les deux routes d'exemple créées par la CLI NestJS
(`GET /`) et des tests unitaires et e2e.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Aucune base de données, aucun Docker, aucun compte externe.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

Depuis ce dossier :

```bash
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl http://localhost:3000/sante
```

Résultat attendu :

```json
{ "statut": "ok" }
```

Pour changer le port :

```bash
PORT=3001 npm run start:dev
```

## Routes

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/` | `Hello World!` | Exemple fourni par `nest new` |
| `GET` | `/sante` | `{"statut":"ok"}` | Route ajoutée dans ce chapitre |

## Tests et qualité

```bash
npm test        # tests unitaires puis tests e2e
npm run test:unit
npm run test:e2e
npm run lint
npm run build
npm run typecheck
```

Les tests unitaires vérifient le contrôleur sans HTTP. Les tests e2e montent la
vraie application Nest en mémoire et appellent les routes avec `supertest`.

## Structure

```text
A01-premier-controleur/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : déclare les modules utilisés
    app.controller.ts           exemple de la CLI : GET /
    app.service.ts              service utilisé par l'exemple
    app.controller.spec.ts      test unitaire de l'exemple
    sante/
      sante.module.ts           module de la route de santé
      sante.controller.ts       contrôleur : GET /sante
      sante.controller.spec.ts  test unitaire du contrôleur
  test/
    app.e2e-spec.ts             test e2e de la route d'exemple
    sante.e2e-spec.ts           test e2e de GET /sante
  package.json                  versions exactes et scripts
  package-lock.json             verrou des dépendances
  vitest.config.ts              configuration des tests unitaires
  vitest.config.e2e.ts          configuration des tests e2e
  tsconfig.json                 configuration TypeScript
  tsconfig.build.json           configuration du build
  nest-cli.json                 configuration de la CLI Nest
  .oxlintrc.json                règles de lint
  GUIDE.md                      le cours complet du chapitre
```

## Versions

Les versions sont figées et vérifiées le 4 décembre 2026 avec `npm view` :

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `@nestjs/cli` | `12.0.15` |
| TypeScript | `6.0.3` |
| Vitest | `5.1.2` |

La liste complète et les commandes de vérification sont dans
[`../docs/VERSIONS.md`](../docs/VERSIONS.md). Le projet fonctionne aussi avec
Node 22.22.3+ et Node 24.15+.

## Sources

- NestJS — First steps : <https://docs.nestjs.com/first-steps>
- NestJS — Controllers : <https://docs.nestjs.com/controllers>
- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- NestJS — Request lifecycle : <https://docs.nestjs.com/faq/request-lifecycle>
- Node.js — Releases : <https://nodejs.org/en/about/previous-releases>
- Vitest — Guide : <https://vitest.dev/guide/>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
