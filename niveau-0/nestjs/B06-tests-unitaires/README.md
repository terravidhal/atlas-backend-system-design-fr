# Chapitre B06 — Tests unitaires approfondis

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B05 : authentification, session serveur, garde, déconnexion et
limitation des essais. B06 ne change pas le comportement de l'API. Il ajoute des
tests unitaires approfondis, des doublures de test, des cas limites et une
couverture mesurée avec un seuil.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de doublures,
de rythme Arrange/Act/Assert et de couverture sont détaillées dans
[`docs/07-tests-unitaires.md`](docs/07-tests-unitaires.md).

## Objectif

À la fin de ce chapitre :

- on distingue un test unitaire d'un test d'intégration et d'un test e2e ;
- on choisit une doublure adaptée : dummy, stub, spy, mock ou fake ;
- on écrit des tests lisibles en trois temps Arrange / Act / Assert ;
- on couvre les services, les gardes, les pipes, les intercepteurs et le
  filtre d'erreurs ;
- on teste les cas limites et les erreurs, pas seulement le chemin heureux ;
- on mesure la couverture avec `npm run test:cov` et un seuil qui échoue si la
  couverture baisse ;
- on sait ce qu'un test unitaire ne doit **pas** tester ;
- les tests unitaires et e2e de B05 restent verts.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B05**.
- Aucune base n'est nécessaire pour `npm run test:unit`. `npm test` lance aussi
  les tests e2e, qui démarrent un PostgreSQL jetable avec `embedded-postgres`.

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

B06 n'ajoute aucune dépendance : `@vitest/coverage-v8` est déjà présent depuis le
socle, et les tests utilisent `vitest` et `@nestjs/testing`.

### 2. Lancer les tests unitaires

```bash
npm run test:unit
```

Ils ne touchent ni à PostgreSQL ni au réseau. C'est la boucle rapide pendant
l'écriture d'un test.

### 3. Mesurer la couverture

```bash
npm run test:cov
```

Le rapport texte s'affiche dans le terminal et un rapport HTML est écrit dans
`coverage/`. Ouvre `coverage/index.html` dans un navigateur pour voir les lignes
non couvertes.

### 4. Lancer la suite complète

```bash
npm test
```

`npm test` exécute d'abord les tests unitaires, puis les tests e2e. Les tests
e2e démarrent un vrai PostgreSQL sur le port `55432`, appliquent les migrations,
puis appellent les routes HTTP.

### 5. Lancer l'API, comme en B05

```bash
cp .env.example .env
```

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

Puis, dans un second terminal :

```bash
npm run migration:run
npm run seed
npm run start:dev
```

Les routes et les exemples `curl` sont ceux de B05. B06 n'en ajoute aucune : il
prouve le code existant par des tests.

## Couverture mesurée

Configuration : fournisseur `v8`, seuil global dans
[`vitest.config.ts`](vitest.config.ts).

| Mesure | Seuil | Résultat réel |
|---|---|---|
| Statements | 95 % | **100 %** (223 / 223) |
| Branches | 90 % | **93,8 %** (106 / 113) |
| Functions | 95 % | **100 %** (64 / 64) |
| Lines | 95 % | **100 %** (223 / 223) |

Le périmètre exclut volontairement le démarrage (`main.ts`), le câblage des
modules, les entités TypeORM, les adaptateurs SQL, le seed et les fichiers de
types. Ces fichiers se vérifient par les tests e2e de B05 et par les tests
d'intégration de B07. L'exclusion est expliquée dans le guide ; elle ne sert pas
à masquer du code non testé.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run test:unit` | tests unitaires seulement, sans base |
| `npm run test:cov` | tests unitaires avec couverture et seuil |
| `npm run test:watch` | relance les tests unitaires à chaque modification |
| `npm test` | tests unitaires puis e2e |
| `npm run test:e2e` | tests e2e avec un PostgreSQL jetable |
| `npm run lint` | analyse le code et les tests |
| `npm run build` | compile dans `dist/` |
| `npm run typecheck` | vérifie les types |
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run seed` | insère les données de démonstration |

## Structure

```text
B06-tests-unitaires/
  src/
    auth/
      auth.controller.spec.ts          nouveau : cookie, corps, session courante
      auth.service.spec.ts             enrichi : seuil, email normalisé, compte absent
      garde-session.spec.ts            enrichi : cookie vide, nom proche, panne
      dto/connexion.dto.spec.ts        enrichi : types, bornes, mot de passe absent
      infrastructure/
        cookies.spec.ts                enrichi : parties mal formées, effacement
        generateur-jeton.spec.ts       jetons et empreintes SHA-256
    utilisateurs/
      utilisateurs.controller.spec.ts  nouveau : forme publique, hash retiré
      utilisateurs.service.spec.ts     enrichi : erreurs non SQL, profil absent
      dto/creer-utilisateur.dto.spec.ts enrichi : bornes et types
      infrastructure/hacheur-argon2.spec.ts  vérification, hash factice
    catalogue/
      catalogue.controller.spec.ts     nouveau : mapping public et pagination
      catalogue.service.spec.ts        pagination et 404
      dto/pagination.dto.spec.ts       défauts, conversion, bornes
    common/
      filtres/filtre-exceptions-http.spec.ts  enrichi : 429, 418, erreurs non Error
      interception/enveloppe-reponse.interceptor.spec.ts  enrichi : URL d'origine
      interception/temps-reponse.interceptor.spec.ts      enrichi : erreur
      serialisation/utilisateur-reponse.spec.ts           hash jamais sérialisé
    config/
      validation.spec.ts               nouveau : le vrai ValidationPipe
      database.config.spec.ts          lecture de DATABASE_URL
    sante/sante.controller.spec.ts     nouveau : route de santé
    ...                                code de B05 inchangé
  test/                                tests e2e de B05, inchangés
  docs/
    06-authentification.md             notes de B05
    07-tests-unitaires.md              notions de B06
    adr/0002-sessions-serveur.md       décision de B05
  migrations/                          migrations de B02 à B05
  openapi.yaml                         contrat d'API du projet B
  vitest.config.ts                     tests unitaires et couverture
  vitest.config.e2e.ts                 tests e2e, exécutés un par un
  package.json                         versions exactes et scripts
  package-lock.json                    verrou des dépendances
  README.md                            ce fichier
  GUIDE.md                             le cours complet
```

## Vérification

Depuis un dossier propre, avec Node **24.22.1** sur la machine de rédaction :

```text
Tests unitaires : 20 fichiers, 126 tests passés
Tests e2e       : 3 fichiers, 28 tests passés (PostgreSQL réel)
Couverture      : 100 % statements, 93,8 % branches,
                  100 % functions, 100 % lines
Lint            : OK
Build           : OK
Typecheck       : OK
```

Commandes rejouées :

```bash
npm ci
npm run lint
npm run test:unit
npm run test:cov
npm test
npm run build
npm run typecheck
```

## Décisions

- Les tests unitaires n'utilisent pas la base : doublures en mémoire pour les
  dépôts et hacheur factice pour Argon2id.
- Le faux hacheur reste un **fake** avec un contrat réel, pas une suite de
  `vi.fn()` sans logique.
- Les contrôleurs reçoivent un mock de service et une fausse réponse Express :
  on vérifie le cookie, le corps et les appels, pas le framework.
- Le `ValidationPipe` est testé directement, avec le même `creerPipeValidation`
  que l'application.
- La couverture exclut explicitement le démarrage, le câblage, les entités, les
  adaptateurs SQL, le seed et les types. Le périmètre est documenté.
- Aucune nouvelle dépendance.

## Ce qu'un test unitaire ne teste pas ici

- les migrations et les contraintes PostgreSQL (B07) ;
- le parcours HTTP complet et le cookie réel (e2e B05) ;
- l'injection de dépendances Nest et le démarrage (`main.ts`) ;
- Argon2id et SHA-256 eux-mêmes (bibliothèques tierces) ;
- les détails privés qui peuvent changer sans modifier le comportement public ;
- la couverture comme objectif en soi.

## Limites connues

- les tests e2e utilisent `embedded-postgres`, pas Docker ; c'est l'option déjà
  retenue depuis B02 ;
- la couverture est globale, pas fichier par fichier ; un fichier très couvert
  peut compenser un autre moins couvert, le seuil de branches limite ce risque ;
- les adaptateurs TypeORM ne sont pas testés en unitaire : ils le seront en
  intégration en B07 ;
- les rôles et les droits arrivent en B10.

## Sources

- Vitest — Coverage : <https://vitest.dev/guide/coverage>
- Vitest — Mocking : <https://vitest.dev/guide/mocking>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- Martin Fowler — Test Double (17 janvier 2006) :
  <https://martinfowler.com/bliki/TestDouble.html>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
