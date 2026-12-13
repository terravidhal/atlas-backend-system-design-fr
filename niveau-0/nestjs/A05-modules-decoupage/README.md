# Chapitre A05 — Modules : découper notes et étiquettes

Ce dossier est un projet NestJS complet et autonome. Il reprend l'architecture
du chapitre A04 et la découpe en modules :

- `NotesModule` : le CRUD des notes ;
- `EtiquettesModule` : le CRUD des étiquettes ;
- `PartageModule` : un provider commun, `HorlogeService`, exporté vers les deux
  modules métier.

Le module des notes importe le module des étiquettes pour vérifier qu'une
étiquette référencée existe vraiment. C'est un exemple concret de frontière
entre modules.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Objectif

À la fin de ce chapitre, tu sais :

- expliquer à quoi sert un module NestJS ;
- découper une application en modules métier ;
- utiliser `imports` pour consommer un provider exporté ;
- utiliser `exports` pour rendre un provider visible aux autres modules ;
- créer un module partagé et éviter de dupliquer un service ;
- tester les frontières entre modules en e2e.

## Prérequis

- Avoir terminé le chapitre A04 (ou lire son code).
- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Aucune base de données, aucun Docker, aucun compte externe.

## Démarrage rapide

Depuis ce dossier :

```bash
npm ci
npm run start:dev
```

Créer une étiquette :

```bash
curl -s -X POST http://localhost:3000/etiquettes \
  -H "Content-Type: application/json" \
  -d '{"nom":"Travail","couleur":"#2563eb"}'
```

```json
{"id":1,"nom":"Travail","couleur":"#2563eb","creeLe":"...","modifieLe":"..."}
```

Créer une note qui référence l'étiquette `1` :

```bash
curl -s -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"titre":"Réunion","contenu":"Préparer les slides","etiquetteIds":[1]}'
```

```json
{"id":1,"titre":"Réunion","contenu":"Préparer les slides","etiquetteIds":[1],"creeLe":"...","modifieLe":"..."}
```

## Les routes

### Notes

| Méthode | Route | Corps | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/notes` | — | `200` + tableau | — |
| `GET` | `/notes/:id` | — | `200` + note | `400`, `404` |
| `POST` | `/notes` | `{ "titre", "contenu", "etiquetteIds?" }` | `201` | `400`, `404` si étiquette inconnue |
| `PUT` | `/notes/:id` | `{ "titre", "contenu", "etiquetteIds?" }` | `200` | `400`, `404` |
| `DELETE` | `/notes/:id` | — | `204` | `400`, `404` |

### Étiquettes

| Méthode | Route | Corps | Succès | Erreurs |
|---|---|---|---|---|
| `GET` | `/etiquettes` | — | `200` + tableau | — |
| `GET` | `/etiquettes/:id` | — | `200` + étiquette | `400`, `404` |
| `POST` | `/etiquettes` | `{ "nom", "couleur?" }` | `201` | `400` |
| `PUT` | `/etiquettes/:id` | `{ "nom", "couleur?" }` | `200` | `400`, `404` |
| `DELETE` | `/etiquettes/:id` | — | `204` | `400`, `404` |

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
Test Files  5 passed (5)
     Tests  15 passed (15)    (tests unitaires)

Test Files  8 passed (8)
     Tests  37 passed (37)    (tests e2e)
```

## Structure

```text
A05-modules-decoupage/
  src/
    main.ts                         point d'entrée : crée l'application
    app.module.ts                   module racine : branche les modules métier
    sante/                          route GET /sante
    common/
      validation.pipe.ts            validation globale héritée d'A03
    partage/
      horloge.service.ts            provider commun aux deux domaines
      partage.module.ts             module partagé qui exporte l'horloge
    notes/
      note.interface.ts             types Note et DonneesNote
      depot-notes.ts                contrat du dépôt et jeton DEPOT_NOTES
      depot-notes.memoire.ts        implémentation en mémoire
      notes.service.ts              règles des notes et vérification des étiquettes
      notes.service.spec.ts         tests unitaires avec doublures
      notes.controller.ts           routes HTTP des notes
      notes.module.ts               imports et providers du domaine notes
      dto/
        create-note.dto.ts          validation d'une note
        update-note.dto.ts          validation d'un remplacement
    etiquettes/
      etiquette.interface.ts        types Etiquette et DonneesEtiquette
      depot-etiquettes.ts           contrat du dépôt et jeton
      depot-etiquettes.memoire.ts   implémentation en mémoire
      etiquettes.service.ts         règles des étiquettes
      etiquettes.service.spec.ts    tests unitaires
      etiquettes.controller.ts      routes HTTP des étiquettes
      etiquettes.module.ts          module autonome qui exporte son service
      dto/
        create-etiquette.dto.ts     validation d'une étiquette
        update-etiquette.dto.ts     validation d'un remplacement
  test/
    etiquettes.e2e-spec.ts          CRUD des étiquettes
    etiquettes-validation.e2e-spec.ts erreurs 400 des étiquettes
    modules.e2e-spec.ts             frontière notes ↔ étiquettes
    notes.e2e-spec.ts               CRUD des notes
    notes-validation.e2e-spec.ts    erreurs 400 des notes
    notes-injection.e2e-spec.ts     remplacement du dépôt des notes
    support/
      faux-depot-notes.ts           doublure utilisée par les tests e2e
  package.json
  package-lock.json
  GUIDE.md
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

- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Providers : <https://docs.nestjs.com/providers>
- NestJS — Custom providers : <https://docs.nestjs.com/fundamentals/custom-providers>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- Martin Fowler — Bounded Context : <https://martinfowler.com/bliki/BoundedContext.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
