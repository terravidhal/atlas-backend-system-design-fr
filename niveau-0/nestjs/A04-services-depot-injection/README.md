# Chapitre A04 — Services, dépôt et injection de dépendances

Ce dossier est un projet NestJS complet et autonome. Il reprend le CRUD de notes
du chapitre A03, puis sépare clairement trois responsabilités :

- le **contrôleur** traduit HTTP en appels de service ;
- le **service** porte les règles du cas d'usage ;
- le **dépôt** stocke et retrouve les notes.

Le guide pas à pas, les explications de fichiers, les tests avec un faux dépôt et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre, tu sais :

- expliquer ce qu'est une dépendance et comment Nest l'injecte ;
- créer une interface de dépôt et une implémentation en mémoire ;
- utiliser un jeton `Symbol` pour injecter une interface ;
- remplacer le dépôt par un faux dans un test unitaire ;
- remplacer un provider dans un test e2e avec `overrideProvider`.

Les routes et la validation sont celles du chapitre A03 : ce chapitre ne change
pas le contrat HTTP, il change l'organisation interne du code.

## Prérequis

- Avoir terminé le chapitre A03 (ou lire son code).
- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Aucune base de données, aucun Docker, aucun compte externe.

## Démarrage rapide

Depuis ce dossier :

```bash
npm ci
npm run start:dev
```

Dans un second terminal :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'
```

```json
{"id":1,"titre":"Courses","contenu":"Acheter du pain","creeLe":"...","modifieLe":"..."}
```

## Les routes

| Méthode | Route | Corps | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/notes` | — | `200` + tableau | — |
| `GET` | `/notes/:id` | — | `200` + note | `400` id invalide, `404` absente |
| `POST` | `/notes` | `{ "titre", "contenu" }` | `201` + note | `400` corps invalide |
| `PUT` | `/notes/:id` | `{ "titre", "contenu" }` | `200` + note | `400`, `404` |
| `DELETE` | `/notes/:id` | — | `204` sans corps | `400`, `404` |

## Tests et qualité

```bash
npm test        # tests unitaires puis tests e2e
npm run test:unit
npm run test:e2e
npm run lint
npm run build
npm run typecheck
```

Résultat attendu sur ce chapitre :

```text
Test Files  3 passed (3)
     Tests  8 passed (8)      (tests unitaires)

Test Files  5 passed (5)
     Tests  20 passed (20)    (tests e2e)
```

## Structure

```text
A04-services-depot-injection/
  src/
    main.ts                       point d'entrée : crée l'application et écoute
    app.module.ts                 module racine et ValidationPipe global
    sante/                        route GET /sante du chapitre A01
    common/
      validation.pipe.ts          validation globale héritée du chapitre A03
    notes/
      note.interface.ts           types Note et DonneesNote
      depot-notes.ts              interface DepotNotes et jeton DEPOT_NOTES
      depot-notes.memoire.ts      implémentation du dépôt en mémoire
      notes.service.ts            règles du cas d'usage
      notes.service.spec.ts       tests unitaires avec un faux dépôt
      notes.controller.ts         routes HTTP du CRUD
      notes.module.ts             assemblage contrôleur/service/dépôt
      dto/
        create-note.dto.ts        validation d'une création
        update-note.dto.ts        validation d'un remplacement
  test/
    notes.e2e-spec.ts             tests e2e du CRUD
    notes-validation.e2e-spec.ts  tests e2e des erreurs 400
    notes-injection.e2e-spec.ts   test e2e qui remplace le dépôt
    support/
      faux-depot-notes.ts         faux dépôt partagé par les tests e2e
  package.json                    versions exactes et scripts
  package-lock.json               verrou des dépendances
  GUIDE.md                        le cours complet du chapitre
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

Aucune dépendance nouvelle n'est ajoutée dans ce chapitre. La liste complète est
dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md). Le projet fonctionne aussi
avec Node 22.22.3+ et Node 24.15+.

## Sources

- NestJS — Providers : <https://docs.nestjs.com/providers>
- NestJS — Custom providers : <https://docs.nestjs.com/fundamentals/custom-providers>
- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- Martin Fowler — Repository : <https://martinfowler.com/eaaCatalog/repository.html>
- TypeScript — Object types : <https://www.typescriptlang.org/docs/handbook/2/objects.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
