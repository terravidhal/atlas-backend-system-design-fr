# Tests d'intégration — notes du chapitre B07

> Ce document complète `GUIDE.md`. Il explique ce qu'un test d'intégration
> prouve de plus qu'un test unitaire, comment démarrer une vraie base, comment
> isoler chaque test et comment fabriquer des données sans rendre la suite
> fragile.

## 1. Unitaire, intégration, e2e

Les trois mots ne sont pas des niveaux de qualité : ce sont des **périmètres**.

| Type | Ce qu'il met en jeu | Exemple |
|---|---|---|
| **Unitaire** | Une classe isolée, avec des doublures. | `AuthService` refuse un compte suspendu. |
| **Intégration** | Le code réel contre une vraie base, un vrai adaptateur SQL ou une vraie route HTTP. | La contrainte `pas_de_chevauchement` refuse deux emprunts actifs. |
| **e2e** | Le parcours complet, du client HTTP au stockage. | S'inscrire, se connecter, lire `/sessions/moi`, se déconnecter. |

B06 a approfondi le premier. B05 possédait déjà des tests e2e, mais ils
partageaient les mêmes données pendant tout un fichier. B07 ajoute une suite
d'intégration où **chaque test part d'une base vide**.

Un test d'intégration ne remplace pas un test unitaire : il coûte plus cher, il
démarre PostgreSQL et il est plus lent. On l'utilise pour prouver ce qu'un faux
dépôt ne peut pas prouver :

- une migration crée bien les tables, les index et les contraintes ;
- l'adaptateur TypeORM envoie bien la requête attendue ;
- une transaction ou un `ON DELETE CASCADE` se comporte comme prévu ;
- la route HTTP réelle, le pipe, la garde et le filtre travaillent ensemble.

## 2. Démarrer une vraie base

`test/support/base-de-test.ts` existe depuis B02. Il :

1. supprime l'ancien dossier `.pgdata-test` ;
2. démarre un PostgreSQL jetable avec `embedded-postgres` sur le port `55432` ;
3. crée la base `prets_test` ;
4. ouvre un `DataSource` et applique **toutes les migrations** ;
5. rend l'URL à l'application Nest par `DATABASE_URL`.

```ts
const dataSource = new DataSource(construireOptionsBase());
await dataSource.initialize();
await dataSource.runMigrations();
```

`runMigrations()` est la différence importante avec `synchronize: true`. Le
schéma vient des fichiers de `migrations/`, pas d'une comparaison automatique
entre les entités et la base. Un test d'intégration vérifie donc le même schéma
qu'un déploiement réel.

Le chapitre reste sans Docker : `embedded-postgres` est déjà l'option retenue
depuis B02. `docker compose up -d` reste possible pour lancer l'application à la
main.

## 3. Un contexte par fichier, une base vide par test

Chaque fichier d'intégration suit le même rythme :

```ts
let contexte: ContexteIntegration;

beforeAll(async () => {
  contexte = await demarrerIntegration();
}, 120000);

beforeEach(async () => {
  await nettoyerBase(contexte.base);
});

afterAll(async () => {
  if (contexte) {
    await contexte.fermer();
  }
}, 120000);
```

- `beforeAll` démarre PostgreSQL, applique les migrations, compile `AppModule`
  et ouvre l'application Nest.
- `beforeEach` vide les tables. Chaque test voit les identifiants repartir à 1.
- `afterAll` ferme l'application, détruit le `DataSource` et arrête PostgreSQL.

Pourquoi un fichier par base plutôt qu'une base pour toute la suite ? Parce que
deux fichiers Vitest pourraient sinon se disputer le même port et le même
dossier. La configuration impose déjà `fileParallelism: false`, mais démarrer
une base par fichier rend la règle évidente et isole aussi les pannes.

## 4. Nettoyer : `TRUNCATE` plutôt qu'une transaction

Deux stratégies courantes existent.

### 4.1 Transaction par test

Le test ouvre une transaction, exécute la requête, puis fait un `ROLLBACK`. Très
rapide, mais il faut que **tout le code testé utilise la même connexion** que la
transaction. Ici, l'application Nest possède son propre pool de connexions : une
transaction ouverte par le test ne voit pas les requêtes faites par l'application.
La stratégie ne fonctionne donc pas telle quelle.

### 4.2 `TRUNCATE` avant chaque test

```sql
TRUNCATE TABLE
  emprunt,
  materiel,
  session_utilisateur,
  tentative_connexion,
  utilisateur
RESTART IDENTITY CASCADE;
```

- `RESTART IDENTITY` remet les séquences à leur début ;
- `CASCADE` inclut les tables qui référencent celles de la liste ;
- la base repart vide, quel que soit l'ordre des tests.

C'est la stratégie choisie. Elle est simple à lire et difficile à casser. Son
coût : un `ACCESS EXCLUSIVE` sur les tables, acceptable pour une suite qui
s'exécute fichier par fichier.

`TRUNCATE` ne déclenche pas les triggers `ON DELETE`, contrairement à `DELETE`.
Ce n'est pas un problème ici : le nettoyage ne sert pas à tester une cascade. La
cascade est testée séparément avec un vrai `DELETE FROM utilisateur`.

## 5. Fabriques de données

Une fabrique crée une ligne prête à l'emploi sans passer par HTTP :

```ts
const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
  email: 'proprietaire@exemple.test',
  nom: 'Camille',
});

await creerMateriel(contexte.base.dataSource, {
  proprietaireId: proprietaire.id,
  nom: 'Perceuse',
});
```

Règles des fabriques de B07 :

1. **Un défaut lisible, des options explicites.** `nom` vaut `Perceuse` par
   défaut ; un test qui veut un autre nom l'écrit.
2. **Le vrai hash.** Les utilisateurs sont créés avec Argon2id, pas avec une
   chaîne `hash`. Une connexion réelle doit pouvoir fonctionner sur ces comptes.
3. **Pas d'état global.** La fabrique reçoit le `DataSource` et n'écrit que dans
   la base courante.
4. **Pas de dépendance à l'ordre.** Elle ne suppose pas qu'une autre ligne
   existe déjà, sauf quand le test le dit clairement (`proprietaireId`).

On utilise une fabrique pour le **décor** (un compte suspendu, un propriétaire,
un matériel masqué). On utilise la route HTTP pour le **parcours testé**
(inscription, connexion, déconnexion). Mélanger les deux fait perdre la preuve :
si l'inscription passe par une fabrique, on ne teste plus l'inscription.

## 6. Parcours complets et erreurs

Les tests de B07 couvrent :

- l'inscription : validation, normalisation, hash Argon2id, email unique ;
- la connexion : cookie `HttpOnly`, session en base, expiration de 8 heures ;
- la limitation : cinq échecs, puis `429` avec `retry_after_secondes` ;
- la déconnexion : suppression de la ligne et refus de l'ancien cookie ;
- les erreurs : `400`, `401`, `404`, `409`, `429` au format RFC 9457 ;
- le catalogue : pagination SQL, matériels masqués ;
- le schéma : migrations, contrainte d'exclusion, `ON DELETE CASCADE`.

Pour une erreur, on ne vérifie pas seulement le code HTTP. On vérifie aussi :

```ts
expect(reponse.headers['content-type']).toContain(
  'application/problem+json',
);
expect(reponse.body).toMatchObject({
  type: expect.any(String),
  title: expect.any(String),
  status: 400,
  detail: expect.any(String),
  instance: expect.any(String),
});
```

Un test qui ne regarde que `reponse.status` laisserait passer une erreur qui ne
respecte pas le contrat. Un test qui compare toute la réponse casse au premier
champ ajouté : on vérifie les champs qui portent le contrat, pas les détails
futurs.

## 7. Ce que B07 ne teste pas

- **Le unitaire déjà couvert par B06.** On ne réécrit pas les règles isolées.
- **Les bibliothèques tierces.** On vérifie notre usage d'Argon2id, pas
  l'algorithme lui-même.
- **Le navigateur.** Supertest simule des requêtes HTTP ; il ne prouve pas
  qu'un vrai navigateur renvoie un cookie `Secure` sur HTTPS.
- **La charge.** Aucune mesure de performance ici : c'est le rôle des projets
  suivants.
- **Le déploiement.** Docker et la production arrivent en B12.

## 8. Erreurs fréquentes

| Symptôme | Cause | Correction |
|---|---|---|
| `EADDRINUSE` sur le port `55432` | une autre suite e2e tourne encore | arrêter l'autre exécution, puis relancer |
| Le test passe seul mais échoue en suite | une donnée n'a pas été nettoyée | vérifier `beforeEach` et la liste des tables |
| `relation ... does not exist` | les migrations n'ont pas été appliquées | appeler `runMigrations()` dans le support |
| Un identifiant attendu n'est plus le même | `RESTART IDENTITY` absent | ajouter `RESTART IDENTITY` au `TRUNCATE` |
| Un test dépend d'un autre | une fabrique réutilise une ligne créée ailleurs | créer les données dans le test, laisser `beforeEach` vider |
| `TRUNCATE` échoue sur une clé étrangère | `CASCADE` absent ou table oubliée | ajouter `CASCADE`, lister toutes les tables métier |
| Le cookie n'est pas trouvé | l'en-tête `set-cookie` est un tableau | lire le premier élément, puis garder la paire `session=...` |
| Un `409` arrive au lieu d'un `400` | le corps est valide mais l'email existe déjà | vérifier l'ordre du test et la base vide |
| `showMigrations()` renvoie `true` | une migration n'a pas été appliquée | lire la sortie de `runMigrations()` |
| Le test reste bloqué | PostgreSQL n'a pas démarré | regarder les logs, vérifier le dossier `.pgdata-test` |

### Un test qui dépend de l'ordre

```ts
it('crée un compte', async () => {
  await request(app.getHttpServer()).post('/utilisateurs').send({ ... });
});

it('refuse le même email', async () => {
  // Suppose que le test précédent a créé le compte : fragile.
});
```

Avec `beforeEach`, le second test ne voit pas le compte du premier. Il doit le
créer lui-même. C'est plus long à écrire, mais le test peut être lancé seul et
dans n'importe quel ordre.

## 9. Sources

- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- TypeORM — Migrations, Setup : <https://typeorm.io/docs/migrations/setup/>
- PostgreSQL 18 — Constraints :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>
- PostgreSQL 18 — TRUNCATE :
  <https://www.postgresql.org/docs/18/sql-truncate.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- Vitest — Coverage : <https://vitest.dev/guide/coverage>
- supertest — HTTP assertions made easy via superagent :
  <https://github.com/forwardemail/supertest>

Ces pages sont libres et ont été consultées pour ce chapitre. Aucun texte d'un
cours payant n'est repris.
