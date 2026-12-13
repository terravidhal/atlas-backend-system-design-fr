# Chapitre B01 — Concevoir le projet « Prêt de matériel entre voisins »

Ce dossier est un projet NestJS complet et autonome. Il montre comment partir
d'une méthode de conception (les modules 01 à 10) pour produire un dossier de
conception appliqué, puis générer un squelette NestJS vide qui démarre et répond
sur `GET /sante`.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md).

## Le même projet, deux rôles

« Prêt de matériel entre voisins » apparaît deux fois, et ce n'est pas un
doublon :

- [`niveau-0/conception/10`](../../conception/10-dossier-de-conception-complet.md)
  montre le **dossier de conception complet et rempli**, comme modèle de
  méthode, avant le projet B ;
- **B01** applique ce dossier : il reprend les besoins, les règles de gestion,
  le modèle de données et les routes, puis produit un squelette NestJS.

C'est le même cas vu d'abord comme **modèle**, ensuite comme **implémentation**.
Les chapitres B02 à B12 construisent ensuite l'API réelle, brique par brique.

## Objectif

À la fin de ce chapitre :

- le dossier de conception du projet B est écrit et cohérent ;
- les besoins, les règles de gestion et les cas d'erreur sont identifiés ;
- le modèle de données couvre les utilisateurs, le matériel et les emprunts ;
- les routes sont décrites dans un tableau et dans un contrat OpenAPI minimal ;
- les choix techniques sont justifiés, avec leur statut « proposé, à valider par
  toi » ;
- le squelette NestJS démarre et répond `{"statut":"ok"}` sur `GET /sante` ;
- les tests unitaires et e2e de la santé passent.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi les chapitres **A01 à A05** et la phase **01 à 10**.
- Aucune base de données n'est nécessaire pour lancer B01.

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

Seule la route de santé est implémentée dans le squelette :

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | `{"statut":"ok"}` | vérifier que l'API répond |

Les autres routes sont **conçues** dans le dossier de conception et dans
[`openapi.yaml`](openapi.yaml). Elles seront implémentées au fil des chapitres
B03 à B10.

## Dossier de conception

| Fichier | Contenu |
|---|---|
| [`docs/00-projet.md`](docs/00-projet.md) | fiche projet, périmètre, risques |
| [`docs/01-exigences.md`](docs/01-exigences.md) | acteurs, besoins, règles de gestion, cas d'erreur |
| [`docs/02-modele-donnees.md`](docs/02-modele-donnees.md) | entités, diagramme ER, contraintes, index, migrations |
| [`docs/03-routes-api.md`](docs/03-routes-api.md) | tableau des routes et cas importants |
| [`docs/04-choix-techniques.md`](docs/04-choix-techniques.md) | architecture, base, ORM, sécurité, refus |
| [`docs/05-postgresql-local.md`](docs/05-postgresql-local.md) | Docker Compose ou `embedded-postgres` |
| [`docs/adr/`](docs/adr/) | décisions d'architecture proposées |
| [`openapi.yaml`](openapi.yaml) | contrat d'API minimal (OpenAPI 3.1) |

Toutes les décisions sont **proposées, à valider par le décideur**. Les cibles de
charge qui ne sont pas encore mesurées sont marquées « à définir après
baseline ».

## PostgreSQL en local (à partir de B02)

B01 n'ouvre aucune connexion à une base. Le dossier prépare les deux options pour
le chapitre B02 :

- **Docker Compose** si Docker est accessible :
  `docker compose up -d` ;
- **`embedded-postgres`** si Docker ne l'est pas : voir
  [`docs/05-postgresql-local.md`](docs/05-postgresql-local.md).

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
vraie application Nest en mémoire et appellent `GET /sante` avec `supertest`.

## Structure

```text
B01-conception/
  src/
    main.ts                     point d'entrée : crée l'application et écoute
    app.module.ts               module racine : importe le module de santé
    sante/
      sante.module.ts           module de la route de santé
      sante.controller.ts       contrôleur : GET /sante
      sante.controller.spec.ts  test unitaire du contrôleur
  test/
    sante.e2e-spec.ts           test e2e de GET /sante
  docs/
    00-projet.md                fiche projet
    01-exigences.md             besoins, règles et cas d'erreur
    02-modele-donnees.md        modèle de données et contraintes
    03-routes-api.md            tableau des routes
    04-choix-techniques.md      décisions techniques proposées
    05-postgresql-local.md      Docker Compose ou embedded-postgres
    adr/                        décisions d'architecture
  openapi.yaml                  contrat d'API minimal
  docker-compose.yml            PostgreSQL local pour B02
  .env.example                  noms des variables, sans secret réel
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

Les versions sont figées et vérifiées le 4 décembre 2026 auprès du registre npm
(les mêmes données que `npm view`) :

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `@nestjs/cli` | `12.0.15` |
| TypeScript | `6.0.3` |
| Vitest | `5.1.2` |
| PostgreSQL (B02) | `18.7` |
| `embedded-postgres` (option locale) | `18.7.0-beta.19` |

La liste complète et les commandes de vérification sont dans
[`../docs/VERSIONS.md`](../docs/VERSIONS.md). Le projet fonctionne aussi avec
Node 22.22.3+ et Node 24.15+.

## Sources

- NestJS — First steps : <https://docs.nestjs.com/first-steps>
- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- OpenAPI Specification 3.1.0 :
  <https://spec.openapis.org/oas/v3.1.0.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- PostgreSQL — Constraints :
  <https://www.postgresql.org/docs/current/ddl-constraints.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- ISO/IEC/IEEE 29148:2018 :
  <https://www.iso.org/standard/72089.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
