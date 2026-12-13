# Guide de chapitre — le modèle à suivre

> Ce fichier est le mode d'emploi d'un chapitre. Il sert à écrire chaque
> `GUIDE.md` de chapitre avec la même qualité, le même ordre et le même niveau
> de détail. Il est volontairement concret : un débutant doit pouvoir suivre
> sans deviner.

## 1. Ce qu'un chapitre doit prouver

Un chapitre n'est pas terminé quand le code compile. Il est terminé quand une
personne qui n'a jamais vu NestJS peut :

1. comprendre **pourquoi** on fait ce chapitre ;
2. lancer le dossier seule avec `npm ci && npm run start:dev` ;
3. refaire chaque étape dans l'ordre, avec un commit par étape ;
4. expliquer chaque fichier important ;
5. reconnaître les erreurs fréquentes et les corriger ;
6. réussir l'exercice corrigé sans copier-coller ;
7. savoir où aller ensuite.

Si une de ces conditions manque, le chapitre n'est pas prêt.

## 2. Les règles d'écriture

- **Français simple.** Une idée par phrase. On définit un mot avant de l'utiliser.
- **Code commenté en français.** On commente le pourquoi, pas la syntaxe évidente.
- **Identifiants cohérents.** Les notions métier peuvent être en français
  (`emprunt`, `materiel`), les noms techniques restent ceux du framework
  (`Controller`, `Service`, `Module`). On ne mélange pas deux styles dans un
  même fichier.
- **Commits en anglais.** Format `type(scope): action`, à l'impératif :
  `feat(a1): add health controller`, `test(a1): cover the health route`.
- **1 commit = 1 étape.** Une étape doit pouvoir être annulée sans casser les
  précédentes.
- **Aucune dépendance implicite.** Un chapitre ne lit pas le code d'un autre
  chapitre. S'il a besoin d'une notion, il la rappelle.
- **Versions exactes.** Pas de `latest`, pas de `^`. On recopie les versions de
  `docs/VERSIONS.md` et on commit le `package-lock.json`.
- **Aucun secret.** Pas de mot de passe réel, pas de jeton, pas de clé. Les
  exemples utilisent `.env.example`.
- **Sources citées.** Documentation officielle et ressources libres uniquement.
  Aucun extrait d'un cours payant.

## 3. Le squelette à copier

Crée `GUIDE.md` dans le dossier du chapitre et remplis toutes les sections.
Supprime les crochets `[...]` : ils ne doivent pas rester dans un chapitre fini.

````markdown
# [A01] — [Titre court du chapitre]

> **Durée** : [2 h] · **Prérequis** : [aucun / chapitre précédent] ·
> **Livrable** : [une API qui répond sur GET /sante]

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] [expliquer ce qu'est un contrôleur NestJS] ;
- [ ] [lancer le projet et appeler une route] ;
- [ ] [lire le cycle d'une requête dans les logs] ;
- [ ] [ajouter une route et un test e2e].

**Pourquoi ce chapitre existe.** [Le problème concret que l'on résout, en deux
ou trois phrases. On ne commence pas par la syntaxe.]

**Ce que l'on ne fait pas encore.** [Les sujets volontairement laissés au
chapitre suivant, pour éviter de tout mélanger.]

## 2. Arborescence

```text
[a1-installation-premier-controleur]/
  src/
    main.ts                 [rôle du fichier]
    app.module.ts           [rôle du fichier]
    sante/
      sante.controller.ts   [rôle du fichier]
      sante.module.ts       [rôle du fichier]
  test/
    sante.e2e-spec.ts       [ce que le test prouve]
  package.json
  README.md
  GUIDE.md
```

Chaque ligne est commentée. Si un fichier n'est pas expliqué ici, il n'a rien à
faire dans le chapitre.

## 3. Les étapes — 1 commit = 1 étape

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | [Créer le projet] | `[package.json]`, `[tsconfig.json]` | `npm ci` | `chore(a1): initialize chapter project` |
| 2 | [Ajouter le contrôleur] | `[sante.controller.ts]` | `curl localhost:3000/sante` | `feat(a1): add health controller` |
| 3 | [Brancher le module] | `[app.module.ts]` | `curl` renvoie `200` | `feat(a1): register health module` |
| 4 | [Écrire le test e2e] | `[sante.e2e-spec.ts]` | `npm run test:e2e` | `test(a1): cover health route` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

Répète ce bloc pour chaque ligne du tableau.

```markdown
#### Étape [1] — [Action]

**But.** [Ce que l'on obtient à la fin de l'étape.]

**Commande.**

```bash
[commande exacte]
```

**Ce qui change.** [Fichier créé ou modifié, et pourquoi.]

**Vérification.** [La sortie attendue, un code HTTP, un test vert.]

**Commit.**

```bash
git add [fichiers]
git commit -m "[type(scope): action]"
```
```

## 4. Explication fichier par fichier

Pour chaque fichier important :

```markdown
### `[src/sante/sante.controller.ts]`

**Rôle.** [Une phrase.]

**Les lignes importantes.**

1. [Ligne ou bloc] : [ce qu'elle fait et pourquoi].
2. [Ligne ou bloc] : [ce qu'elle fait et pourquoi].

**À retenir.** [La règle générale que l'on peut réutiliser ailleurs.]

**Piège.** [Ce qui casse si on l'oublie.]
```

On n'explique pas tout le framework dans un chapitre. On explique ce qui est
utilisé, et on renvoie à la documentation officielle pour le reste.

## 5. Erreurs fréquentes

Un tableau, puis une explication pour les erreurs les plus utiles.

| Symptôme | Cause probable | Correction |
|---|---|---|
| [404 sur une route qui existe] | [module non importé] | [ajouter le module dans `imports`] |
| [Le serveur ne démarre pas] | [port déjà utilisé] | [changer `PORT` ou arrêter l'autre processus] |
| [Le test passe seul mais pas en CI] | [base ou variable absente] | [décrire la dépendance dans le workflow] |

Pour chaque erreur, on donne :

- **le message exact** (ou sa forme réelle) ;
- **la cause** ;
- **la correction** ;
- **comment vérifier** que c'est réparé.

Ne jamais écrire « ça ne marche pas » sans le message et la commande.

## 6. Exercice corrigé

```markdown
### Énoncé

[Ajouter une route GET /sante/heure qui renvoie l'heure courante en ISO 8601.]

### Contraintes

- [ ] [la route doit être testée en e2e] ;
- [ ] [aucune nouvelle dépendance] ;
- [ ] [le contrôleur reste mince].

### Indice

[Une phrase, pas la solution.]

### Correction

```ts
[code complet, commenté en français]
```

### Vérification

```bash
[commande]
```

Résultat attendu :

```json
[sortie réelle]
```

### Ce que l'exercice apprend

[La notion réutilisable, en deux phrases.]
```

La correction est complète et fonctionne. On peut la lire après avoir essayé,
pas avant.

## 7. Pour aller plus loin

```markdown
- [Titre officiel] — URL officielle — [ce que la page explique].
- [Titre officiel] — URL officielle — [pourquoi la lire après ce chapitre].
```

Trois liens maximum. Documentation officielle ou ressource libre. On précise la
date de consultation dans le chapitre ou dans `docs/VERSIONS.md` quand la version
compte.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe.
- [ ] Les tests e2e passent s'il y a des routes.
- [ ] `npm run build` passe.
- [ ] Chaque étape a son commit en anglais.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Les sources sont citées et libres.
````

## 4. Exemple rempli — extrait du chapitre A01

Cet extrait montre le niveau de détail attendu. Il est original et peut être
réutilisé comme modèle.

### Objectif

À la fin du chapitre A01, tu sais lancer une application NestJS et répondre à
`GET /sante` avec un JSON. Tu sais aussi écrire un test e2e qui prouve que la
route existe.

### Étape 2 — Ajouter le contrôleur

**But.** Créer une route `GET /sante` qui renvoie `{"statut":"ok"}`.

**Fichier.** `src/sante/sante.controller.ts`

```ts
import { Controller, Get } from '@nestjs/common';

// Un contrôleur traduit une requête HTTP en appel de code.
// Il ne contient pas de règle métier : ici, la règle est triviale.
@Controller('sante')
export class SanteController {
  // GET /sante : le chemin vient du @Controller, la méthode vient du @Get.
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }
}
```

**Vérification.** Le serveur démarre, mais la route n'est pas encore branchée.
`curl http://localhost:3000/sante` renvoie `404` : c'est normal à cette étape.

### Étape 3 — Brancher le module

**Fichier.** `src/app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { SanteModule } from './sante/sante.module.js';

// Le module racine déclare les modules que l'application utilise.
@Module({
  imports: [SanteModule],
})
export class AppModule {}
```

**Fichier.** `src/sante/sante.module.ts`

```ts
import { Module } from '@nestjs/common';
import { SanteController } from './sante.controller.js';

// Un module regroupe ce qui va ensemble : le contrôleur et, plus tard,
// les services et les dépôts du même domaine.
@Module({
  controllers: [SanteController],
})
export class SanteModule {}
```

**Vérification.**

```bash
curl -i http://localhost:3000/sante
```

```text
HTTP/1.1 200 OK
Content-Type: application/json

{"statut":"ok"}
```

### Erreur fréquente correspondante

| Symptôme | Cause probable | Correction |
|---|---|---|
| `GET /sante` renvoie `404` | `SanteModule` n'est pas dans `imports` de `AppModule` | ajouter `SanteModule` dans `imports` |

### Exercice corrigé correspondant

**Énoncé.** Ajouter `GET /sante/heure` qui renvoie `{"heure":"..."}` au format
ISO 8601, puis un test e2e.

**Correction.**

```ts
import { Controller, Get } from '@nestjs/common';

@Controller('sante')
export class SanteController {
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }

  // Une route plus précise peut cohabiter avec la route racine du contrôleur.
  // On renvoie une chaîne ISO 8601, facile à parser côté client.
  @Get('heure')
  heure(): { heure: string } {
    return { heure: new Date().toISOString() };
  }
}
```

**Test e2e.**

```ts
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('GET /sante/heure', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('renvoie une heure ISO 8601', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante/heure');

    expect(reponse.status).toBe(200);
    expect(reponse.body.heure).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });
});
```

**Vérification.**

```bash
npm run test:e2e
```

Le test doit être vert. Si `request` n'est pas reconnu, vérifie
`esModuleInterop` et la version de `supertest` dans `docs/VERSIONS.md`.

## 5. Erreurs de rédaction à éviter

- Un guide qui liste des commandes sans dire ce qu'elles produisent.
- Un fichier de code sans explication, ou avec des commentaires qui répètent la
  syntaxe (`// déclare une variable`).
- Une étape qui modifie cinq fichiers et trois concepts à la fois.
- Un exercice sans correction, ou une correction qui ne compile pas.
- Un lien vers un cours payant, un blog non daté ou un extrait copié.
- Une version `latest` dans `package.json`.
- Un test e2e absent alors que le chapitre ajoute une route.
- Une erreur fréquente inventée : on note les erreurs réellement rencontrées.

## 6. Checklist du rédacteur

Avant de publier un chapitre :

- [ ] J'ai relu le guide en tant que débutant : chaque mot est défini.
- [ ] J'ai lancé le dossier depuis un clone propre.
- [ ] J'ai rejoué les commits un par un.
- [ ] J'ai cassé le projet volontairement pour vérifier les erreurs fréquentes.
- [ ] J'ai fait l'exercice sans regarder la correction.
- [ ] J'ai vérifié chaque lien.
- [ ] J'ai comparé les versions avec `docs/VERSIONS.md`.
- [ ] J'ai vérifié qu'aucun texte ou code ne vient d'un cours payant.
- [ ] Le README du chapitre renvoie au GUIDE et au démarrage rapide.
