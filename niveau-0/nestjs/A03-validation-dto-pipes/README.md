# Chapitre A03 — Validation avec DTO et pipes

Ce dossier est un projet NestJS complet et autonome. Il reprend le code final du
chapitre A02 et ajoute une validation réelle du corps des requêtes.

Le guide pas à pas, les explications de fichiers et l'exercice corrigé sont dans
[`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre, l'API refuse les notes invalides avec un `400` lisible :

- le corps doit contenir `titre` et `contenu` ;
- les deux champs doivent être des chaînes non vides ;
- `titre` est limité à 120 caractères et `contenu` à 5 000 caractères ;
- un champ inconnu est refusé ;
- chaque erreur indique le champ fautif et un message en français.

Exemple simplifié de réponse pour un corps invalide (pour un champ absent,
`class-validator` peut renvoyer plusieurs messages ; le guide l'explique) :

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "La requête contient des données invalides.",
  "details": [
    {
      "champ": "titre",
      "messages": ["Le titre est obligatoire."]
    }
  ]
}
```

## Prérequis

- Avoir terminé le chapitre A02 (ou lire son code).
- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Aucune base de données, aucun Docker, aucun compte externe.

## Démarrage rapide

Depuis ce dossier :

```bash
npm ci
npm run start:dev
```

Dans un second terminal, un corps valide :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'
```

Un corps invalide :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"contenu":"Acheter du pain"}'
```

## Les routes

Les routes sont celles du chapitre A02. Seule la validation du corps change.

| Méthode | Route | Corps | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/notes` | — | `200` + tableau | — |
| `GET` | `/notes/:id` | — | `200` + note | `400` id invalide, `404` absente |
| `POST` | `/notes` | `{ "titre", "contenu" }` | `201` + note | `400` corps invalide |
| `PUT` | `/notes/:id` | `{ "titre", "contenu" }` | `200` + note | `400` corps ou id invalide, `404` absente |
| `DELETE` | `/notes/:id` | — | `204` sans corps | `400` id invalide, `404` absente |

## Tests et qualité

```bash
npm test        # tests unitaires puis tests e2e
npm run test:unit
npm run test:e2e
npm run lint
npm run build
npm run typecheck
```

Les tests e2e de validation vérifient le code `400`, le champ fautif et le
message français. Un corps valide continue de renvoyer `201`.

## Structure

```text
A03-validation-dto-pipes/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : branche le ValidationPipe global
    app.controller.ts           exemple du chapitre A01 : GET /
    app.service.ts              service utilisé par l'exemple
    sante/                      route GET /sante du chapitre A01
    common/
      validation.pipe.ts        fabrique du ValidationPipe et format d'erreur
    notes/
      note.interface.ts         types Note et DonneesNote
      notes.module.ts           module du domaine « notes »
      notes.controller.ts       routes HTTP du CRUD
      notes.service.ts          stockage en mémoire et règles simples
      notes.service.spec.ts     tests unitaires du service
      dto/
        create-note.dto.ts      règles de validation d'une création
        update-note.dto.ts      règles de validation d'un remplacement
  test/
    app.e2e-spec.ts             test e2e de la route d'exemple
    sante.e2e-spec.ts           test e2e de GET /sante
    notes.e2e-spec.ts           tests e2e du CRUD des notes
    notes-validation.e2e-spec.ts tests e2e des erreurs 400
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
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
| TypeScript | `6.0.3` |
| Vitest | `5.1.2` |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md). Le
projet fonctionne aussi avec Node 22.22.3+ et Node 24.15+.

## Sources

- NestJS — Validation : <https://docs.nestjs.com/techniques/validation>
- NestJS — Pipes : <https://docs.nestjs.com/pipes>
- NestJS — Providers (`APP_PIPE`) : <https://docs.nestjs.com/fundamentals/custom-providers>
- class-validator : <https://github.com/typestack/class-validator>
- class-transformer : <https://github.com/typestack/class-transformer>
- MDN — Introduire JavaScript : <https://developer.mozilla.org/fr/docs/Learn/JavaScript>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
