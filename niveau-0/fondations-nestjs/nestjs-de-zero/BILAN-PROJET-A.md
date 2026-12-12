# Bilan du projet A — Carnet

> **Date** : 4 décembre 2026 · **Dépôt** : `nestjs-de-zero` · **Branche** : `main`
> **Périmètre** : phase 0 (socle) et projet A (chapitres A1 à A5).
> **Aucun envoi sur GitHub** n'a été effectué : tout reste local.

---

## 1. Résumé

Le projet A « Carnet » est terminé. C'est une petite API de notes qui sert de
premier parcours NestJS. Cinq chapitres autonomes ont été écrits, testés et
vérifiés depuis un dossier propre :

| Chapitre | Dossier | Notion | Ce que l'API sait faire |
|---|---|---|---|
| A1 | `A1-premier-controleur` | Premier contrôleur, cycle d'une requête | `GET /sante` renvoie `{"statut":"ok"}` |
| A2 | `A2-routes-parametres-corps` | Routes, paramètres, corps de requête | CRUD de notes en mémoire |
| A3 | `A3-validation-dto-pipes` | DTO et pipes de validation | refus des corps invalides en `400` |
| A4 | `A4-services-depot-injection` | Services, dépôt, injection de dépendances | dépôt remplaçable, testé avec une doublure |
| A5 | `A5-modules-decoupage` | Modules, `imports`/`exports`, module partagé | notes + étiquettes, frontière entre modules |

Chaque dossier se lance seul avec `npm ci && npm run start:dev`. Il contient son
`README.md` (démarrage rapide), son `GUIDE.md` (cours pas à pas), ses tests
unitaires et ses tests e2e, ainsi que sa configuration de lint et de build.

---

## 2. Ce qui est fait

### Phase 0 — le socle

- `README.md` : index de la formation et parcours complet (A1 → A5, C-1 → C-10,
  B1 → B12, bonus).
- `GUIDE-CHAPITRE.md` : modèle d'écriture d'un chapitre (objectif, arborescence,
  1 commit = 1 étape, explication fichier par fichier, erreurs fréquentes,
  exercice corrigé, checklist de sortie).
- `modele-depot/` : fichiers à copier pour créer un nouveau chapitre.
- `docs/VERSIONS.md` : versions figées, vérifiées avec `npm view`, avec la
  fenêtre de compatibilité Node.
- `docs/adr/0001-orm.md` : décision TypeORM pour le projet B, avec les
  alternatives et leurs raisons.
- `scripts/lister-chapitres.mjs` et `.github/workflows/chapitres.yml` : la CI
  découvre chaque dossier de chapitre et lance ses propres commandes.

### Projet A — les cinq chapitres

- **A1** : installation, structure d'un projet Nest, `main.ts`, `AppModule`,
  premier contrôleur `SanteController`, test unitaire et test e2e. Le guide
  raconte le cycle complet d'une requête et se termine par un exercice
  `GET /sante/heure`.
- **A2** : `@Get`, `@Post`, `@Put`, `@Delete`, `@Param`, `@Body`, service en
  mémoire. Le guide explique pourquoi il faut valider les entrées, ce que fait
  A3.
- **A3** : DTO avec `class-validator`, `ValidationPipe` global, format d'erreur
  stable en `400`, tests unitaires et e2e des cas d'erreur.
- **A4** : service applicatif, contrat de dépôt (`DepotNotes`), implémentation
  en mémoire, injection par jeton (`DEPOT_NOTES`), remplacement du dépôt dans
  les tests e2e.
- **A5** : découpage en `NotesModule`, `EtiquettesModule` et `PartageModule`,
  `imports`/`exports`, vérification qu'une étiquette référencée existe, tests
  des frontières entre modules.

Le code est commenté en français. Les identifiants techniques restent ceux du
framework (`Controller`, `Service`, `Module`, `Dto`). Les messages de commit sont
en anglais, au format `type(scope): action`.

---

## 3. Comment j'ai vérifié (recette reproductible)

Pour éviter tout faux positif dû à un `node_modules` déjà présent, chaque
chapitre a été copié dans un dossier neuf **sans** `node_modules`, `dist`,
`coverage` ni `*.tsbuildinfo`. Puis, dans ce dossier :

```bash
npm ci
npm run lint
npm test          # tests unitaires puis tests e2e
npm run build
npm run typecheck
```

Enfin, un test de démarrage réel a été fait : lancement du serveur compilé avec
`PORT=31xx npm run start:prod`, puis appel HTTP sur `GET /sante`. Les cinq
chapitres ont répondu `200`.

**Environnement de vérification** : Node.js `v24.22.1`, npm fourni avec Node,
Linux. Ce runtime respecte la fenêtre déclarée dans chaque `package.json` :
`^22.22.3 || ^24.15.0 || >=26.0.0`. La version recommandée reste Node 26 LTS
(`docs/VERSIONS.md`).

### Résultats exacts

| Chapitre | `npm ci` | Lint | Tests unitaires | Tests e2e | Build | Typecheck | Démarrage |
|---|---|---|---|---|---|---|---|
| A1 | 270 paquets | OK | 2 fichiers / 2 tests | 2 fichiers / 3 tests | OK | OK | `200` sur `/sante` |
| A2 | 270 paquets | OK | 3 fichiers / 9 tests | 3 fichiers / 10 tests | OK | OK | `200` sur `/sante` |
| A3 | 275 paquets | OK | 3 fichiers / 9 tests | 4 fichiers / 18 tests | OK | OK | `200` sur `/sante` |
| A4 | 275 paquets | OK | 3 fichiers / 8 tests | 5 fichiers / 20 tests | OK | OK | `200` sur `/sante` |
| A5 | 275 paquets | OK | 5 fichiers / 15 tests | 8 fichiers / 37 tests | OK | OK | `200` sur `/sante` |

**Total** : 43 tests unitaires et 88 tests e2e, soit 131 tests verts.

Aucune vulnérabilité signalée par `npm ci` (`found 0 vulnerabilities`) sur les
cinq installations.

### Corrections apportées pendant le contrôle

- Le `README.md` racine renvoyait à un dossier `a1-installation-premier-controleur`
  qui n'existe pas ; il pointe maintenant vers `A1-premier-controleur`.
- `docs/VERSIONS.md` mentionnait seulement la vérification de A4 et A5 ; la note
  couvre désormais A1 à A5, avec la recette exacte.

Aucun test, aucun lint et aucun build n'a échoué : le code livré était déjà vert,
le contrôle a surtout servi à le prouver depuis des dossiers propres.

---

## 4. Lire A1 en 20 minutes pour valider le format

Objectif de cette lecture : vérifier que le format d'un chapitre convient à
Toi qui ne comprends pas encore tout sur NestJS. Le minuteur indique le temps
cible de chaque étape.

| Temps | Où regarder | Question à se poser |
|---|---|---|
| 0 → 2 min | `A1-premier-controleur/README.md` | Est-ce que je comprends quoi faire et comment lancer, sans aide ? |
| 2 → 5 min | Terminal : `cd A1-premier-controleur && npm ci && npm run start:dev` | Le dossier se lance-t-il seul ? |
| 5 → 6 min | Autre terminal : `curl http://localhost:3000/sante` | Est-ce que j'obtiens `{"statut":"ok"}` ? |
| 6 → 9 min | `A1-premier-controleur/GUIDE.md`, section 1 (Objectif) | Les objectifs sont-ils clairs et mesurables ? |
| 9 → 12 min | `GUIDE.md`, section 3 (Étapes et commits) | Puis-je refaire les étapes une par une ? |
| 12 → 15 min | `GUIDE.md`, section 4 (Fichier par fichier) | Chaque fichier important est-il expliqué avec son rôle et son piège ? |
| 15 → 17 min | `GUIDE.md`, section 5 (Erreurs fréquentes) | Les erreurs sont-elles réalistes, avec cause et correction ? |
| 17 → 19 min | `GUIDE.md`, section 6 (Exercice corrigé) | L'exercice est-il faisable en autonomie ? |
| 19 → 20 min | `GUIDE.md`, section 8 (Checklist) | La checklist de sortie est-elle complète ? |

### Commandes prêtes à copier

```bash
cd A1-premier-controleur
npm ci
npm run start:dev
# dans un second terminal
curl -s http://localhost:3000/sante
# puis, sans arrêter le serveur, vérifier les tests dans un troisième terminal
npm test
```

### Ce que tu dois valider (format)

- [ ] Le ton et le niveau sont adaptés à un débutant.
- [ ] Le déroulé « objectif → arborescence → étapes → fichiers → erreurs →
      exercice → sources » est le bon pour tous les chapitres.
- [ ] La règle « 1 commit = 1 étape » est lisible et utile.
- [ ] Le niveau de commentaire du code convient (ni trop, ni trop peu).
- [ ] Les chapitres peuvent rester des dossiers autonomes plutôt qu'un seul
      dépôt unique.
- [ ] Les sources citées et le style conviennent pour une publication MIT.

Si un point ne convient pas, il vaut mieux le corriger maintenant : les
chapitres suivants réutilisent le même modèle.

---

## 5. Points d'attention

- **Pas de base de données dans le projet A.** C'est volontaire : le projet A
  reste concentré sur le cycle HTTP, les DTO, les services, les dépôts et les
  modules. La base, les migrations et l'authentification arrivent avec le
  projet B.
- **Les dépôts sont en mémoire.** Ils disparaissent au redémarrage. Le contrat
  `DepotNotes` est déjà en place pour que le remplacement par une vraie base
  soit une décision d'infrastructure, pas une réécriture du service.
- **La CI utilise Node `.node-version` (26.14.0).** La vérification locale a été
  faite sur Node 24.22.1 pour prouver que la fenêtre de compatibilité tient. Le
  premier passage GitHub Actions confirmera les trois lignes 22, 24 et 26.
- **Aucun texte ni code d'un cours payant.** Les explications s'appuient sur la
  documentation officielle NestJS et sur les ressources libres listées plus bas.

---

## 6. Suite prévue

1. **Validation du format par toi** sur A1, puis sur le projet A complet
   (portes 1 et 2 du `PLAN-GLOBAL.md`).
2. **Phase 1 bis — Concevoir avant de coder** : produire le dossier
   `conception/` (C-1 à C-10 : étude préalable, cahier des charges, Merise,
   UML/C4, DDD, choix de base, sécurité, architecture, organisation, dossier
   complet). Le chapitre B1 appliquera immédiatement cette méthode au projet B.
3. **Projet B — Prêt de matériel entre voisins** : B1 à B12, en commençant par
   B1 (conception) puis B2 (base de données, ORM, migrations).
4. **Bonus** : C1 (TypeScript utile pour NestJS) et C2 (révision avec le
   raccourcisseur d'URL de `projet-01`).

Ordre recommandé : ne pas ouvrir le projet B avant que la phase 1 bis soit
écrite, sinon B1 n'aurait pas de méthode à appliquer.

---

## 7. Sources

Documentation officielle et ressources libres utilisées pour ce projet :

- NestJS — First steps : <https://docs.nestjs.com/first-steps>
- NestJS — Controllers : <https://docs.nestjs.com/controllers>
- NestJS — Providers : <https://docs.nestjs.com/providers>
- NestJS — Modules : <https://docs.nestjs.com/modules>
- NestJS — Pipes / Validation : <https://docs.nestjs.com/pipes>
- NestJS — Custom providers : <https://docs.nestjs.com/fundamentals/custom-providers>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- NestJS — Request lifecycle : <https://docs.nestjs.com/faq/request-lifecycle>
- class-validator : <https://github.com/typestack/class-validator>
- Vitest : <https://vitest.dev/>
- oxlint : <https://oxc.rs/docs/guide/usage/linter.html>
- MDN — HTTP : <https://developer.mozilla.org/fr/docs/Web/HTTP>

Toutes les explications et tout le code de ce dépôt sont originaux.
