# Guide du projet 01

<!-- parcours-nav:start -->
> **Tu es ici : étape 40 sur 47 du parcours.** Bloc : Projet 01, guide d'entrée.
> **Difficulté : moyenne — PostgreSQL pour lancer l'API.**
<!-- parcours-nav:end -->

Ce bloc est l'**étape 6** du parcours : le premier projet complet. C'est un
raccourcisseur d'URL. Tu conçois d'abord, puis tu codes l'API.

## Avant de commencer

> **Attention — partie moyenne.** Les tests se lancent sans Docker et sans
> PostgreSQL : ils utilisent PGlite. Pour lancer l'API en conditions réelles, il
> faut PostgreSQL 18. Node 24.22.1 est la version du projet. Si ta machine est
> faible, utilise GitHub Codespaces. Détails :
> [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).

## Ce que tu lis, dans cet ordre

1. [README.md](README.md) — le cadre du projet, les routes et les chiffres clés.
2. [docs/00-projet.md](docs/00-projet.md) — le but et le périmètre.
3. [docs/01-exigences.md](docs/01-exigences.md) — les exigences.
4. [docs/02-estimations.md](docs/02-estimations.md) — les estimations.
5. [openapi.yaml](openapi.yaml) — le contrat d'API.
6. [docs/04-modele-donnees.md](docs/04-modele-donnees.md) — le modèle de données.
7. [docs/05-architecture.md](docs/05-architecture.md) — l'architecture et les flux.
8. [docs/adr/README.md](docs/adr/README.md) — les décisions structurantes.
9. [docs/07-realisation.md](docs/07-realisation.md) — la réalisation.
10. [docs/08-tests.md](docs/08-tests.md) — les tests.
11. [api/README.md](api/README.md) — comment lancer l'API.

Les étapes 9 et 10 du projet (observabilité, montée en charge) restent à faire.
Le README du projet le dit.

## Démarrage rapide

```bash
cd api
npm ci
npm run build
npm test
```

Les tests ne demandent ni Docker ni PostgreSQL. Pour lancer l'API avec une vraie
base, lis [api/README.md](api/README.md).

## Après ce bloc

Tu passes à l'étape 7, le bloc [Fil rouge](../fil-rouge/GUIDE.md).

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [C02 — Révision finale : le raccourcisseur d'URL](../nestjs/C02-revision-raccourcisseur/GUIDE.md) · **Étape suivante :** [01 — Fondations : le squelette d'`atlas-core`](../fil-rouge/01-fondations-nestjs.md)
<!-- parcours-nav-footer:end -->
