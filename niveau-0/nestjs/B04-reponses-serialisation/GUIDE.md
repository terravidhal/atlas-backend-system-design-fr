# B04 — Réponses, sérialisation et erreurs

<!-- parcours-nav:start -->
> **Tu es ici : étape 29 sur 47 du parcours.** Bloc : Projet B « Prêt de matériel », chapitre B04.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

> **Durée** : 4 à 6 h · **Prérequis** : B03 terminé ·
> **Livrable** : une API dont toutes les réponses ont la même forme, dont le
> hash du mot de passe ne sort jamais, et dont les listes sont paginées.

## 1. Objectif

À la fin de ce chapitre, tu sais :

- [ ] expliquer pourquoi une API doit garder la même forme de réponse partout ;
- [ ] mettre une réponse dans une enveloppe `{ donnees, meta }` ;
- [ ] cacher un champ avec `@Exclude` et `@Expose`, puis le prouver par un test ;
- [ ] renvoyer toutes les erreurs au format RFC 9457 ;
- [ ] paginer une liste avec `page` et `taille` ;
- [ ] mesurer le temps d'une réponse dans un en-tête ;
- [ ] écrire des tests unitaires et e2e contre un vrai PostgreSQL.

**Pourquoi ce chapitre existe.** B03 sait créer un compte, mais la réponse est
fabriquée à la main dans le contrôleur. Si quelqu'un renvoie un jour l'entité
complète, le hash du mot de passe peut partir dans le JSON. Les erreurs sont
aussi de formes différentes selon leur origine. B04 installe des règles
communes : une enveloppe, une sérialisation qui retire les champs sensibles, un
format d'erreur unique et une pagination.

```mermaid
flowchart LR
    B03["B03<br/>comptes utilisateurs<br/>validation, Argon2id"] --> B04["B04<br/>réponses, sérialisation<br/>erreurs, pagination"]
    B04 --> B05["B05<br/>authentification<br/>session et garde"]
```

**Ce que l'on ne fait pas encore.** On ne connecte personne : pas de session,
pas de cookie, pas de garde. La fiche `GET /utilisateurs/{id}` est donc publique
pour l'instant ; les droits arrivent en B05 et B10. On n'ajoute ni recherche ni
filtre avancé (B11), et aucune migration : le schéma ne change pas.

**Comment lire ce chapitre.** Le dossier est déjà complet et se lance seul.
Lis d'abord l'objectif et l'arborescence, puis rejoue les étapes. Les fichiers
`utilisateur-reponse.ts`, `filtre-exceptions-http.ts` et les deux intercepteurs
méritent une lecture ligne par ligne.

## 2. Arborescence

```text
B04-reponses-serialisation/
  src/
    main.ts                             démarre Nest, branche la configuration
    app.module.ts                       module racine
    config/
      application.ts                    pipes, intercepteurs et filtre communs
      database.config.ts                lit et valide DATABASE_URL
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    common/
      serialisation/
        utilisateur-reponse.ts          @Exclude / @Expose, jamais de hash
        utilisateur-reponse.spec.ts     prouve que le hash ne sort pas
      interception/
        enveloppe-reponse.interceptor.ts enveloppe { donnees, meta }
        enveloppe-reponse.interceptor.spec.ts
        temps-reponse.interceptor.ts     en-tête X-Reponse-Temps
        temps-reponse.interceptor.spec.ts
      filtres/
        filtre-exceptions-http.ts        format RFC 9457 unique
        filtre-exceptions-http.spec.ts
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts              table materiel
        emprunt.entity.ts               table emprunt
    utilisateurs/
      utilisateurs.controller.ts        POST et GET /utilisateurs/:id
      utilisateurs.service.ts           création, unicité, lecture interne
      utilisateurs.service.spec.ts
      dto/creer-utilisateur.dto.ts      corps attendu et validation
      domain/
        depot-utilisateur.ts            contrat du dépôt
        hacheur-mot-de-passe.ts         contrat du hachage
      infrastructure/
        depot-utilisateur.typeorm.ts    adaptateur TypeORM
        hacheur-argon2.ts               implémentation Argon2id
    catalogue/
      catalogue.controller.ts           GET /materiels et /materiels/:id
      catalogue.service.ts              pagination et 404
      catalogue.service.spec.ts
      dto/
        pagination.dto.ts               page et taille validées
        pagination.dto.spec.ts
      domain/
        depot-materiel.ts               contrat du dépôt
        resultat-pagine.ts              forme commune d'une page
      infrastructure/
        depot-materiel.typeorm.ts       adaptateur TypeORM paginé
    sante/                              GET /sante
    seed/
      donnees-demonstration.ts          seed idempotent avec vrai hash
      seed.ts                           commande npm run seed
  migrations/                           les trois migrations de B02 et B03
  test/
    base-de-donnees.e2e-spec.ts         e2e B02 et pagination B04
    utilisateurs.e2e-spec.ts            e2e B03 et sérialisation B04
    support/base-de-test.ts             démarre la base jetable
  docs/
    05-reponses-et-erreurs.md           explications détaillées
    adr/0001-orm.md                     décision TypeORM acceptée
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
  package.json                          versions exactes et scripts
  package-lock.json                     verrou des dépendances
  vitest.config.ts                      tests unitaires
  vitest.config.e2e.ts                  tests e2e, exécutés un par un
  tsconfig.json                         configuration TypeScript
  README.md                             démarrage rapide
  GUIDE.md                              ce cours
  LICENSE                               licence MIT
```

Chaque fichier important est expliqué dans la section 4.

## 3. Les étapes — 1 commit = 1 étape

### Préparation

Le socle accepte Node `^22.22.3`, `^24.15.0` ou `>=26.0.0`. Node **26.14.0** est
recommandé.

```bash
node --version
npm --version
```

On part du **code final de B03**. Si tu ne l'as pas, copie le dossier
`B03-utilisateurs` sous le nom `B04-reponses-serialisation`, sans `node_modules`,
`dist`, `coverage`, `.pgdata` ni `.env`.

### Tableau des étapes

| # | Étape | Fichiers | Commande de vérification | Commit (anglais) |
|---|---|---|---|---|
| 1 | Repartir de B03 | tout le dossier | `npm ci` | `chore(b4): initialize chapter from b3` |
| 2 | Mettre un utilisateur en forme sans hash | `src/common/serialisation/utilisateur-reponse.ts`, son test | `npm run test:unit` | `feat(b4): shape user responses without password hash` |
| 3 | Envelopper les réponses | `src/common/interception/enveloppe-reponse.interceptor.ts`, son test | `npm run test:unit` | `feat(b4): wrap successful responses` |
| 4 | Mesurer le temps de réponse | `src/common/interception/temps-reponse.interceptor.ts`, son test | `npm run test:unit` | `feat(b4): measure response time` |
| 5 | Unifier les erreurs | `src/common/filtres/filtre-exceptions-http.ts`, son test | `npm run test:unit` | `feat(b4): unify error responses` |
| 6 | Paginer le catalogue | `src/catalogue/**`, tests | `npm run test:unit` | `feat(b4): paginate equipment list` |
| 7 | Lire un compte sans hash | `src/utilisateurs/**`, tests | `npm run test:unit` | `feat(b4): expose user detail without hash` |
| 8 | Brancher la configuration | `src/config/application.ts`, `src/main.ts` | `npm run test:e2e` | `feat(b4): register global response configuration` |
| 9 | Mettre les tests e2e à jour | `test/**` | `npm test` | `test(b4): cover serialization, errors and pagination` |
| 10 | Écrire la documentation | `docs/`, `README.md`, `GUIDE.md`, `openapi.yaml` | `npm run lint && npm test && npm run build` | `docs(b4): add response chapter guide` |
| 11 | Relier le chapitre au parcours | `../README.md`, `../docs/VERSIONS.md` | relecture | `docs: list b4 chapter and versions` |

Règles pour le tableau :

- une étape = un changement compréhensible ;
- une commande de vérification = un résultat observable ;
- un commit = une étape, avec un message en anglais ;
- si une étape casse le projet, elle est découpée en deux.

### Détail de chaque étape

#### Étape 1 — Repartir de B03

**But.** Obtenir un projet identique à la fin de B03, qui s'installe seul.

**Commande.**

```bash
npm ci
```

**Ce qui change.** Aucune dépendance nouvelle. B04 réutilise
`class-transformer@0.5.1` et `class-validator@0.15.1`, déjà présents en B03.

**Vérification.**

```bash
npm test
```

Les tests de B03 passent encore. C'est le point de départ.

**Commit.**

```bash
git add B04-reponses-serialisation
git commit -m "chore(b4): initialize chapter from b3"
```

#### Étape 2 — Mettre un utilisateur en forme sans hash

**But.** Définir une classe de réponse qui n'expose que les champs publics.

**Ce qui change.** Création de `src/common/serialisation/utilisateur-reponse.ts`
et de son test unitaire.

**Vérification.**

```bash
npm run test:unit
```

Le test construit un objet qui contient un hash et vérifie que le JSON obtenu
n'en contient pas.

**Commit.**

```bash
git add B04-reponses-serialisation/src/common/serialisation
git commit -m "feat(b4): shape user responses without password hash"
```

#### Étape 3 — Envelopper les réponses

**But.** Placer toute réponse réussie dans `{ donnees, meta }`.

**Ce qui change.** Création de `EnveloppeReponseInterceptor` et de son test.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/common/interception/enveloppe-reponse.interceptor.ts B04-reponses-serialisation/src/common/interception/enveloppe-reponse.interceptor.spec.ts
git commit -m "feat(b4): wrap successful responses"
```

#### Étape 4 — Mesurer le temps de réponse

**But.** Ajouter l'en-tête `X-Reponse-Temps` à chaque réponse réussie.

**Ce qui change.** Création de `TempsReponseInterceptor` et de son test.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/common/interception/temps-reponse.interceptor.ts B04-reponses-serialisation/src/common/interception/temps-reponse.interceptor.spec.ts
git commit -m "feat(b4): measure response time"
```

#### Étape 5 — Unifier les erreurs

**But.** Renvoyer toute erreur au format RFC 9457, y compris les erreurs de
validation et les erreurs inconnues.

**Ce qui change.** Création de `FiltreExceptionsHttp`, de la fonction
`construireProbleme` et de leurs tests.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/common/filtres
git commit -m "feat(b4): unify error responses"
```

#### Étape 6 — Paginer le catalogue

**But.** Remplacer la liste complète par une page, avec un total.

**Ce qui change.** Ajout de `PaginationDto`, de `ResultatPagine`, du contrat
paginé du dépôt, de l'adaptateur TypeORM, du service et du contrôleur.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/catalogue
git commit -m "feat(b4): paginate equipment list"
```

#### Étape 7 — Lire un compte sans hash

**But.** Ajouter `GET /utilisateurs/{id}` et prouver que le hash chargé pour la
lecture interne ne sort pas.

**Ce qui change.** Le contrat `DepotUtilisateur` reçoit `trouverParId`, le dépôt
TypeORM renvoie un `UtilisateurDetail`, le service reçoit `trouverProfil`, le
contrôleur mappe vers `UtilisateurReponse`.

**Vérification.**

```bash
npm run test:unit
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/utilisateurs
git commit -m "feat(b4): expose user detail without hash"
```

#### Étape 8 — Brancher la configuration

**But.** Utiliser la même configuration dans l'application et dans les tests.

**Ce qui change.** Création de `configurerApplication`, appelée par `main.ts`.
Elle branche le pipe, les trois intercepteurs dans le bon ordre et le filtre.

**Vérification.**

```bash
npm run test:e2e
```

**Commit.**

```bash
git add B04-reponses-serialisation/src/config/application.ts B04-reponses-serialisation/src/main.ts
git commit -m "feat(b4): register global response configuration"
```

#### Étape 9 — Mettre les tests e2e à jour

**But.** Adapter les tests de B02 et B03 à l'enveloppe, puis couvrir la pagination
et les erreurs.

**Ce qui change.** `test/base-de-donnees.e2e-spec.ts` et
`test/utilisateurs.e2e-spec.ts` appellent `configurerApplication` et lisent
`reponse.body.donnees`.

**Vérification.**

```bash
npm test
```

**Commit.**

```bash
git add B04-reponses-serialisation/test
git commit -m "test(b4): cover serialization, errors and pagination"
```

#### Étape 10 — Écrire la documentation

**But.** Rendre le chapitre utilisable par une personne qui n'a jamais vu le
projet.

**Ce qui change.** Création de `docs/05-reponses-et-erreurs.md`, mise à jour de
`README.md`, `GUIDE.md` et `openapi.yaml`.

**Vérification.**

```bash
npm run lint
npm test
npm run build
npm run typecheck
```

**Commit.**

```bash
git add B04-reponses-serialisation/docs B04-reponses-serialisation/README.md B04-reponses-serialisation/GUIDE.md B04-reponses-serialisation/openapi.yaml
git commit -m "docs(b4): add response chapter guide"
```

#### Étape 11 — Relier le chapitre au parcours

**But.** Mettre à jour l'index de la formation et le tableau des versions.

**Ce qui change.** `README.md` racine marque B04 comme disponible ;
`docs/VERSIONS.md` note la vérification de B04.

**Commit.**

```bash
git add README.md docs/VERSIONS.md
git commit -m "docs: list b4 chapter and versions"
```

## 4. Explication fichier par fichier

### 4.1 Le chemin d'une réponse

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant F as FiltreExceptionsHttp
    participant CI as ClassSerializerInterceptor
    participant EI as EnveloppeReponseInterceptor
    participant TI as TempsReponseInterceptor
    participant CT as Contrôleur

    C->>CT: GET /utilisateurs/4
    CT->>CI: UtilisateurReponse (avec le hash)
    CI->>CI: @Exclude retire le hash
    CI->>EI: objet public
    EI->>EI: ajoute donnees et meta
    EI->>TI: enveloppe
    TI->>TI: ajoute X-Reponse-Temps
    TI-->>C: JSON final
    Note over F: En cas d'erreur, le filtre prend le relais<br/>et produit application/problem+json
```

### `src/common/serialisation/utilisateur-reponse.ts`

**Rôle.** Décrire ce qui a le droit de sortir dans une réponse utilisateur.

**Les lignes importantes.**

1. `@Exclude()` sur la classe : tout est exclu par défaut.
2. `@Expose()` sur chaque champ public : seuls ces champs sont écrits.
3. `@Expose({ name: 'cree_le' })` : le JSON garde le nom du contrat OpenAPI.
4. `motDePasseHash` n'a pas de `@Expose` : même présent, il ne sort pas.
5. Le constructeur accepte un objet partiel pour construire la réponse.

**À retenir.** Une liste d'exclusions devient fausse dès qu'on ajoute un champ.
Une liste d'inclusions reste juste : un nouveau champ est exclu par défaut.

**Piège.** Si le contrôleur renvoie directement l'entité TypeORM, la classe de
réponse n'est pas utilisée et le hash peut sortir. La sérialisation protège les
objets qu'on lui donne, pas ceux qu'on oublie de lui donner.

### `src/common/interception/enveloppe-reponse.interceptor.ts`

**Rôle.** Envelopper toute réponse réussie dans `{ donnees, meta }`.

**Les lignes importantes.**

1. `switchToHttp().getRequest()` récupère le chemin et la méthode.
2. `suite.handle()` laisse le contrôleur produire la donnée.
3. `map` construit l'enveloppe sans modifier la donnée.
4. `originalUrl ?? url` garde les paramètres de requête dans `meta.chemin`.

**À retenir.** Un intercepteur transforme la sortie sans que le contrôleur
connaisse l'enveloppe.

**Piège.** Si une route utilise `@Res()` et écrit elle-même la réponse, Nest
n'applique pas la transformation : l'enveloppe n'apparaît pas.

### `src/common/interception/temps-reponse.interceptor.ts`

**Rôle.** Mesurer la durée et l'écrire dans l'en-tête `X-Reponse-Temps`.

**Les lignes importantes.**

1. `process.hrtime.bigint()` lit une horloge monotone.
2. La mesure s'arrête dans `map`, avant l'envoi.
3. `setHeader` ajoute l'en-tête sans toucher au corps.

**À retenir.** Un en-tête convient aux informations de transport ; le corps
reste réservé aux données.

**Piège.** Sur une erreur, ce `map` n'est pas exécuté : le filtre produit la
réponse. C'est voulu, et c'est pourquoi on ne promet pas l'en-tête sur les
erreurs.

### `src/common/filtres/filtre-exceptions-http.ts`

**Rôle.** Produire une seule forme d'erreur, celle de la RFC 9457.

**Les lignes importantes.**

1. `@Catch()` sans argument attrape toutes les exceptions.
2. Une `HttpException` garde son statut et son message.
3. Un tableau `message` vient du `ValidationPipe` : il devient `erreurs`.
4. Une erreur inconnue devient un `500` neutre.
5. Le détail technique part dans les logs, jamais dans la réponse.
6. `.type('application/problem+json')` annonce le format au client.

**À retenir.** Un client doit pouvoir traiter toutes les erreurs avec le même
code, sans regarder le texte.

**Piège.** Renvoyer `exception.message` pour une erreur inconnue peut révéler
une requête SQL, un chemin de fichier ou un secret.

### `src/config/application.ts`

**Rôle.** Brancher la même configuration partout.

**Les lignes importantes.**

1. `creerPipeValidation()` valide les entrées.
2. L'ordre des intercepteurs est expliqué en commentaire.
3. `new ClassSerializerInterceptor(reflector)` lit les métadonnées
   `@Exclude`/`@Expose`.
4. `new FiltreExceptionsHttp()` s'applique à toutes les routes.

**À retenir.** Une configuration partagée entre `main.ts` et les tests évite
qu'un test accepte ce que l'application refuse.

**Piège.** `Reflector` vient de `@nestjs/core`, pas de `@nestjs/common`.

### `src/catalogue/dto/pagination.dto.ts`

**Rôle.** Valider `page` et `taille`.

**Les lignes importantes.**

1. `@Type(() => Number)` convertit le texte de l'URL en nombre.
2. `@IsInt` refuse une valeur non entière.
3. `@Min(1)` et `@Max(50)` bornent la demande.
4. Les valeurs par défaut sont `page = 1` et `taille = 10`.

**À retenir.** Une URL est toujours du texte : on convertit avant de valider.

**Piège.** Sans `@Type`, la chaîne `"2"` n'est pas un entier et la requête est
refusée à tort.

### `src/catalogue/domain/depot-materiel.ts`

**Rôle.** Décrire ce que le service attend du dépôt, sans TypeORM.

**Les lignes importantes.**

1. `listerVisibles(page, taille)` renvoie une `PageMateriels`.
2. `total` compte toutes les lignes visibles, pas seulement la page.
3. `trouverVisibleParId` reste inchangé.

**À retenir.** Le service ne connaît ni `LIMIT` ni `OFFSET` : il demande une
page, l'adaptateur décide comment la lire.

**Piège.** Utiliser `elements.length` comme total donne un nombre de pages faux
dès la deuxième page.

### `src/catalogue/infrastructure/depot-materiel.typeorm.ts`

**Rôle.** Traduire la demande de page en requête SQL.

**Les lignes importantes.**

1. `findAndCount` renvoie les lignes et le total.
2. `skip: (page - 1) * taille` saute les pages précédentes.
3. `take: taille` limite la page courante.
4. L'ordre `creeLe DESC, id DESC` rend la pagination stable.

**À retenir.** Un ordre total (avec `id`) évite qu'une ligne change de page
entre deux requêtes.

**Piège.** Un `ORDER BY` non déterministe peut afficher deux fois la même ligne
ou en oublier une.

### `src/catalogue/catalogue.service.ts`

**Rôle.** Calculer la pagination et lever `404`.

**Les lignes importantes.**

1. Le service transmet `page` et `taille` au dépôt.
2. `nombre_pages = Math.ceil(total / taille)` arrondit au-dessus.
3. `trouverMateriel` lève `NotFoundException` si la fiche est absente.

**À retenir.** La règle « 5 éléments par page de 2 font 3 pages » appartient au
service, pas au contrôleur.

**Piège.** Une division entière tronquerait le nombre de pages.

### `test/utilisateurs.e2e-spec.ts`

**Rôle.** Prouver le comportement contre un vrai PostgreSQL.

**Les lignes importantes.**

1. `configurerApplication(app)` branche exactement la même configuration que
   l'application.
2. `contientCle` parcourt tout le JSON, y compris les objets imbriqués.
3. Le test cherche `motDePasseHash`, `mot_de_passe_hash`, `$argon2id$` et la
   valeur exacte du hash stocké.
4. Les erreurs sont lues dans `reponse.body` au format RFC 9457.

**À retenir.** Un test de fuite regarde la réponse entière, pas seulement le
premier niveau.

**Piège.** Chercher uniquement `body.mot_de_passe_hash` laisse passer un hash
caché dans un sous-objet.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Reflect.getMetadata is not a function` dans un test unitaire | `reflect-metadata` n'est pas importé | ajouter `import 'reflect-metadata';` en haut du test |
| `Module "@nestjs/common" has no exported member 'Reflector'` | mauvais paquet | importer `Reflector` depuis `@nestjs/core` |
| Le hash apparaît encore | le contrôleur renvoie l'entité brute | renvoyer `UtilisateurReponse`, pas l'entité |
| La réponse est enveloppée deux fois | deux intercepteurs d'enveloppe sont branchés | n'en brancher qu'un |
| La réponse n'est pas enveloppée | `configurerApplication` n'est pas appelé | l'appeler dans `main.ts` et dans les tests |
| Le corps est un objet vide | `excludeExtraneousValues` est activé sans `@Expose` | garder `@Exclude` sur la classe et `@Expose` sur les champs |
| `Cannot find module ... argon2.node` | binaire natif non installé | `npm rebuild argon2` |
| `GET /materiels?limit=5` renvoie `400` | le DTO utilise `taille`, pas `limit` | envoyer `?taille=5` |
| `page=abc` renvoie `400` | `@IsInt` refuse la conversion | envoyer un entier |
| `GET /materiels` renvoie un tableau nu | l'ancien contrôleur est encore branché | vérifier `CatalogueController` |
| L'en-tête `X-Reponse-Temps` manque sur une erreur | l'intercepteur ne s'applique qu'aux succès | c'est voulu ; ne pas le promettre sur les erreurs |
| `Cannot set headers after they are sent` | un en-tête est posé après l'envoi | poser l'en-tête dans `map`, pas après `finalize` |
| Le test e2e reste bloqué | port `55432` déjà utilisé | arrêter l'autre exécution |
| `relation "utilisateur" does not exist` | migrations non lancées | `npm run migration:run` |

### Voir la vraie forme d'une erreur de validation

Envoie un corps invalide :

```bash
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{"email":"pas-un-email","nom":"Camille","mot_de_passe":"un-mot-de-passe-de-12-caracteres"}'
```

Tu obtiens :

```json
{
  "type": "about:blank",
  "title": "Requête invalide",
  "status": 400,
  "detail": "Le corps de la requête est invalide.",
  "instance": "/utilisateurs",
  "erreurs": ["L'email n'est pas valide."]
}
```

Les messages viennent de `class-validator`. Le filtre ne les réécrit pas : il
les range dans `erreurs`.

### Un `@Type` qui échoue avant les tests

`@Type(() => Number)` appelle `Reflect.getMetadata` au moment où la classe est
chargée. Sans `reflect-metadata`, le fichier de test échoue avant même de lancer
le premier test. L'application, elle, importe `reflect-metadata` dans
`main.ts`. C'est une différence entre un test unitaire isolé et une application
Nest complète.

## 6. Exercice corrigé

### Énoncé

Ajoute un filtre facultatif `etat` à la liste des matériels :

```text
GET /materiels?page=1&taille=10&etat=bon
```

- `etat` accepte seulement `neuf`, `bon` ou `use` ;
- absent, il ne filtre rien ;
- une valeur inconnue renvoie `400` au format RFC 9457 ;
- la pagination et l'enveloppe restent identiques ;
- un test unitaire et un test e2e couvrent le filtre.

### Contraintes

- [ ] `PaginationDto` valide `etat` avec `@IsIn` ;
- [ ] `DepotMateriel.listerVisibles` reçoit l'état facultatif ;
- [ ] l'adaptateur TypeORM ajoute la condition seulement si `etat` est fourni ;
- [ ] le service transmet l'état tel quel ;
- [ ] aucune nouvelle dépendance ;
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

### Indice

Construis l'objet `where` avec un spread conditionnel :

```ts
where: {
  masqueLe: IsNull(),
  ...(etat ? { etat } : {}),
}
```

### Correction

**1. Le DTO.**

```ts
// src/catalogue/dto/pagination.dto.ts
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le numéro de page doit être un entier.' })
  @Min(1, { message: 'Le numéro de page doit être au moins 1.' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La taille de page doit être un entier.' })
  @Min(1, { message: 'La taille de page doit être au moins 1.' })
  @Max(50, { message: 'La taille de page ne doit pas dépasser 50.' })
  taille: number = 10;

  @IsOptional()
  @IsIn(['neuf', 'bon', 'use'], {
    message: 'L’état doit être neuf, bon ou use.',
  })
  etat?: 'neuf' | 'bon' | 'use';
}
```

**2. Le contrat du dépôt.**

```ts
// src/catalogue/domain/depot-materiel.ts
export interface DepotMateriel {
  listerVisibles(
    page: number,
    taille: number,
    etat?: string,
  ): Promise<PageMateriels>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
}
```

**3. L'adaptateur TypeORM.**

```ts
// src/catalogue/infrastructure/depot-materiel.typeorm.ts
async listerVisibles(
  page: number,
  taille: number,
  etat?: string,
): Promise<PageMateriels> {
  const [lignes, total] = await this.depot.findAndCount({
    where: {
      masqueLe: IsNull(),
      ...(etat ? { etat } : {}),
    },
    order: { creeLe: 'DESC', id: 'DESC' },
    skip: (page - 1) * taille,
    take: taille,
  });

  return { elements: lignes.map(versVue), total };
}
```

**4. Le service.**

```ts
// src/catalogue/catalogue.service.ts
const { elements, total } = await this.depot.listerVisibles(
  pagination.page,
  pagination.taille,
  pagination.etat,
);
```

**5. Le test unitaire.**

```ts
// src/catalogue/catalogue.service.spec.ts
it('transmet l’état au dépôt', async () => {
  const depot = new DepotMaterielFake([perceuse]);
  const espion = vi.spyOn(depot, 'listerVisibles');
  const service = new CatalogueService(depot);

  await service.listerMateriels({
    page: 1,
    taille: 10,
    etat: 'bon',
  } as PaginationDto);

  expect(espion).toHaveBeenCalledWith(1, 10, 'bon');
});
```

**6. Le test e2e.**

```ts
// test/base-de-donnees.e2e-spec.ts
it('GET /materiels filtre par état', async () => {
  const reponse = await request(app.getHttpServer()).get(
    '/materiels?etat=neuf',
  );

  expect(reponse.status).toBe(200);
  expect(reponse.body.donnees.elements).toHaveLength(1);
  expect(reponse.body.donnees.elements[0].nom).toBe('Machine à raclette');
});

it('GET /materiels refuse un état inconnu', async () => {
  const reponse = await request(app.getHttpServer()).get(
    '/materiels?etat=cassé',
  );

  expect(reponse.status).toBe(400);
  expect(reponse.body.erreurs).toContain(
    'L’état doit être neuf, bon ou use.',
  );
});
```

### Vérification

```bash
npm run lint
npm test
npm run build
```

Résultat attendu : tout passe, et la réponse garde l'enveloppe et la
pagination.

### Ce que l'exercice apprend

Un filtre se valide au même endroit que la pagination, puis se transmet au
dépôt. L'adaptateur ajoute la condition SQL seulement quand elle existe. Le
reste de la chaîne (enveloppe, erreurs) ne change pas : c'est l'intérêt d'avoir
des règles communes.

## 7. Pour aller plus loin

- **NestJS — Interceptors** — <https://docs.nestjs.com/interceptors> — le
  cycle d'un intercepteur et l'ordre d'exécution.
- **NestJS — Serialization** — <https://docs.nestjs.com/techniques/serialization>
  — `ClassSerializerInterceptor`, `@Exclude` et `@Expose`.
- **RFC 9457 — Problem Details for HTTP APIs** —
  <https://www.rfc-editor.org/rfc/rfc9457.html> — les champs `type`, `title`,
  `status`, `detail` et `instance`.

## 8. Checklist de sortie

- [ ] Le dossier se lance seul avec `npm ci && npm run start:dev`.
- [ ] PostgreSQL démarre avec Docker Compose ou `npm run db:start`.
- [ ] `npm run migration:show` affiche les trois migrations.
- [ ] Toutes les réponses réussies ont l'enveloppe `{ donnees, meta }`.
- [ ] Aucune réponse ne contient `mot_de_passe`, `mot_de_passe_hash` ni
      `$argon2id$`.
- [ ] Toutes les erreurs ont le type `application/problem+json`.
- [ ] `GET /materiels` accepte `page` et `taille` et renvoie `pagination`.
- [ ] Les valeurs `page` et `taille` invalides renvoient `400`.
- [ ] `X-Reponse-Temps` est présent sur une réponse réussie.
- [ ] `npm run lint` passe.
- [ ] `npm test` passe (tests unitaires et e2e).
- [ ] `npm run build` passe.
- [ ] `npm run typecheck` passe.
- [ ] Chaque étape a son commit en anglais.
- [ ] Chaque fichier important est expliqué.
- [ ] Les erreurs fréquentes ont un symptôme, une cause et une correction.
- [ ] L'exercice a un énoncé, un indice, une correction et une vérification.
- [ ] Les versions sont exactes et le `package-lock.json` est commité.
- [ ] Aucun secret, aucun fichier `.env` réel.
- [ ] Aucun nom de ville ni de pays dans les exemples.
- [ ] Les sources sont citées et libres.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [B03 — Comptes utilisateurs, validation et hachage](../B03-utilisateurs/GUIDE.md) · **Étape suivante :** [B05 — Authentification de zéro](../B05-authentification/GUIDE.md)
<!-- parcours-nav-footer:end -->
