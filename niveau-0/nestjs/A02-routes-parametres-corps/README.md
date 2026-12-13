# Chapitre A02 — Routes, paramètres et corps de requête

Ce dossier est un projet NestJS complet et autonome. Il reprend le code final du
chapitre A01 et ajoute un CRUD de notes stockées en mémoire.

Le guide pas à pas, les explications de fichiers et l'exercice corrigé sont dans
[`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre, l'API sait :

- lister les notes avec `GET /notes` ;
- lire une note avec `GET /notes/:id` ;
- créer une note avec `POST /notes` et un corps JSON ;
- remplacer une note avec `PUT /notes/:id` ;
- supprimer une note avec `DELETE /notes/:id`.

```json
{ "id": 1, "titre": "Courses", "contenu": "Acheter du pain" }
```

Les notes sont gardées dans un tableau JavaScript. Elles disparaissent quand le
serveur redémarre : c'est volontaire, la base de données arrive plus tard.

## Prérequis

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
curl http://localhost:3000/notes
```

La réponse est un tableau vide au premier démarrage :

```json
[]
```

## Les routes

| Méthode | Route | Corps | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/notes` | — | `200` + tableau | — |
| `GET` | `/notes/:id` | — | `200` + note | `400` id invalide, `404` absente |
| `POST` | `/notes` | `{ "titre", "contenu" }` | `201` + note | — |
| `PUT` | `/notes/:id` | `{ "titre", "contenu" }` | `200` + note | `400` id invalide, `404` absente |
| `DELETE` | `/notes/:id` | — | `204` sans corps | `400` id invalide, `404` absente |

Le chapitre A03 ajoutera la validation du corps : pour l'instant, un corps
incomplet n'est pas refusé. C'est justement le problème que A03 résout.

## Exemple de session

```bash
# Créer une note
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses","contenu":"Acheter du pain"}'

# Lire la liste
curl -s http://localhost:3000/notes

# Lire une note
curl -s http://localhost:3000/notes/1

# Remplacer une note
curl -s -X PUT http://localhost:3000/notes/1 \
  -H "Content-Type: application/json" \
  -d '{"titre":"Courses du soir","contenu":"Acheter du pain et du café"}'

# Supprimer une note
curl -s -i -X DELETE http://localhost:3000/notes/1
```

## Tests et qualité

```bash
npm test        # tests unitaires puis tests e2e
npm run test:unit
npm run test:e2e
npm run lint
npm run build
npm run typecheck
```

Les tests unitaires vérifient le service sans HTTP. Les tests e2e montent la
vraie application Nest en mémoire et appellent les routes avec `supertest`.

## Structure

```text
A02-routes-parametres-corps/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : importe les modules du projet
    app.controller.ts           exemple du chapitre A01 : GET /
    app.service.ts              service utilisé par l'exemple
    sante/                      route GET /sante du chapitre A01
    notes/
      note.interface.ts         types Note et DonneesNote
      notes.module.ts           module du domaine « notes »
      notes.controller.ts       routes HTTP du CRUD
      notes.service.ts          stockage en mémoire et règles simples
      notes.service.spec.ts     tests unitaires du service
  test/
    app.e2e-spec.ts             test e2e de la route d'exemple
    sante.e2e-spec.ts           test e2e de GET /sante
    notes.e2e-spec.ts           tests e2e du CRUD des notes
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

Les versions sont les mêmes que celles du socle, vérifiées le 4 décembre 2026
avec `npm view` :

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `@nestjs/cli` | `12.0.15` |
| TypeScript | `6.0.3` |
| Vitest | `5.1.2` |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md). Le
projet fonctionne aussi avec Node 22.22.3+ et Node 24.15+.

## Sources

- NestJS — Controllers : <https://docs.nestjs.com/controllers>
- NestJS — Providers : <https://docs.nestjs.com/providers>
- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Exception filters : <https://docs.nestjs.com/exception-filters>
- NestJS — Pipes : <https://docs.nestjs.com/pipes>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- MDN — Méthodes HTTP : <https://developer.mozilla.org/fr/docs/Web/HTTP/Methods>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
