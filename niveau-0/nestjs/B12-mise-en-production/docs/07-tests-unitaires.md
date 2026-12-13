# Tests unitaires approfondis — notes du chapitre B06

> Ce document complète `GUIDE.md`. Il explique les notions qui reviennent dans
> les tests : les doublures, le rythme Arrange/Act/Assert, les cas limites, la
> couverture et la frontière avec les autres formes de tests.

## 1. Ce qu'un test unitaire isole

Un test unitaire vérifie **une règle** en faisant tourner le moins de choses
possible autour d'elle. On instancie la classe à la main ou avec un petit
module de test, puis on remplace ses dépendances par des doublures.

Exemple : `AuthService.connecter` ne doit pas ouvrir une vraie connexion
PostgreSQL pour prouver qu'un mauvais mot de passe est refusé. Le test fournit
un dépôt en mémoire et un hacheur factice. La règle testée reste la même :
décider si la connexion est acceptée.

Un test unitaire répond à une question précise :

- « Que renvoie ce service quand le compte est suspendu ? »
- « La garde appelle-t-elle la vérification de session quand le cookie manque ? »
- « Le filtre garde-t-il `retry_after_secondes` pour un `429` ? »

Il ne répond pas à « est-ce que PostgreSQL accepte cette migration ? » ni à
« est-ce que le cookie arrive vraiment jusqu'au navigateur ? ». Ces questions
appartiennent aux tests d'intégration et aux tests e2e.

## 2. Les doublures de test

Une doublure remplace un objet de production pendant un test. Martin Fowler
regroupe sous le terme **Test Double** plusieurs rôles. Le vocabulaire aide à
choisir la bonne doublure.

| Rôle | Définition | Exemple dans B06 |
|---|---|---|
| **Dummy** | Objet passé mais jamais utilisé, seulement pour remplir un paramètre. | Une requête vide castée en `RequeteAuthentifiee` pour prouver qu'une session absente lève une erreur. |
| **Stub** | Réponse préparée à l'avance, sans logique. | `authAvec(async () => null)` dans les tests de la garde. |
| **Spy** | Doublure qui enregistre les appels, souvent posée sur un objet réel. | `vi.spyOn(Logger.prototype, 'error')` pour empêcher un log de polluer la sortie. |
| **Mock** | Doublure programmée avec des attentes sur les appels reçus. | `vi.fn().mockResolvedValue(...)` pour un service de contrôleur, puis `toHaveBeenCalledWith(...)`. |
| **Fake** | Vraie implémentation simplifiée, utilisable en mémoire. | `DepotSessionFake`, `DepotUtilisateurFake`, `DepotTentativeFake`. |

### 2.1 Quand choisir un fake

Un **fake** est utile quand le contrat a un état et que plusieurs appels
comptent. Un dépôt de sessions doit pouvoir créer une ligne, la relire puis la
supprimer. Un simple stub ne suffit pas : le test veut vérifier l'état après
plusieurs opérations.

```ts
class DepotSessionFake implements DepotSession {
  readonly sessions = new Map<string, SessionEnregistree>();

  async creer(donnees: NouvelleSession): Promise<void> {
    this.sessions.set(donnees.jetonHash, {
      id: this.sessions.size + 1,
      utilisateurId: donnees.utilisateurId,
      jetonHash: donnees.jetonHash,
      expireLe: donnees.expireLe,
    });
  }

  async trouverParJetonHash(jetonHash: string): Promise<SessionEnregistree | null> {
    return this.sessions.get(jetonHash) ?? null;
  }

  async supprimerParJetonHash(jetonHash: string): Promise<void> {
    this.sessions.delete(jetonHash);
  }
}
```

Le fake respecte l'interface `DepotSession`. Si l'interface change, TypeScript
signale le fake à corriger : c'est une garantie utile.

### 2.2 Quand choisir un stub

Un **stub** renvoie une valeur fixe. Il suffit quand le test ne se soucie pas de
l'état, seulement de la réponse.

```ts
function authAvec(
  validerSession: (jeton: string) => Promise<SessionActive | null>,
): AuthService {
  return { validerSession } as unknown as AuthService;
}
```

Ici, la garde n'a besoin que de `validerSession`. Le reste d'`AuthService`
n'existe pas dans le test.

### 2.3 Quand choisir un spy

Un **spy** observe un objet existant sans le réécrire entièrement. On l'utilise
pour vérifier qu'un appel a eu lieu, ou pour neutraliser un effet de bord.

```ts
const silence = vi
  .spyOn(Logger.prototype, 'error')
  .mockImplementation(() => undefined);

filtre.catch(new Error('panne interne'), host);
silence.mockRestore();
```

Le spy est restauré après le test. Sans `mockRestore`, l'espion reste actif pour
les tests suivants et peut fausser leurs résultats.

### 2.4 Quand choisir un mock

Un **mock** est une doublure dont on vérifie les interactions. C'est le bon
choix à une frontière : un contrôleur doit appeler son service avec les bons
arguments et poser le bon cookie.

```ts
const connecter = vi.fn().mockResolvedValue(resultat);
const auth = { connecter } as unknown as AuthService;
const controller = new AuthController(auth);

await controller.connecter(dto, reponse);

expect(connecter).toHaveBeenCalledWith(dto);
```

On vérifie ici un **comportement observable** : le service est appelé avec le
corps reçu. On ne vérifie pas l'ordre interne des instructions du contrôleur.

### 2.5 Quand choisir un dummy

Un **dummy** remplit un paramètre obligatoire mais n'est jamais lu. C'est le cas
d'une requête vide dans un test qui déclenche volontairement l'erreur de
câblage :

```ts
const requete = {} as RequeteAuthentifiee;
expect(() => controller.sessionCourante(requete)).toThrow(/GardeSession/);
```

Le dummy n'a pas de comportement. Il sert seulement à rendre l'appel possible.

### 2.6 La règle de choix

1. Préférer un **fake** quand l'état compte.
2. Préférer un **stub** quand une réponse fixe suffit.
3. Utiliser un **spy** pour observer un objet réel.
4. Utiliser un **mock** quand l'interaction elle-même est le comportement à
   prouver.
5. Éviter les doublures inutiles : un vrai objet simple (une date, une chaîne,
   un DTO) rend le test plus lisible.

## 3. Arrange / Act / Assert

Un test lisible se lit en trois temps :

1. **Arrange** : préparer les données et les doublures.
2. **Act** : exécuter l'action testée, une seule fois si possible.
3. **Assert** : vérifier le résultat observable.

```ts
it('refuse un cookie de session vide sans appeler le service', async () => {
  // Arrange
  let appels = 0;
  const garde = new GardeSession(
    authAvec(async () => {
      appels += 1;
      return null;
    }),
  );

  // Act
  const resultat = await garde
    .canActivate(contexte({ headers: { cookie: 'session=' } }))
    .catch((e: unknown) => e);

  // Assert
  expect(resultat).toBeInstanceOf(UnauthorizedException);
  expect(appels).toBe(0);
});
```

Trois conseils :

- **Un test, un comportement.** Si le nom contient « et », découpe souvent en
  deux tests.
- **Pas de logique dans le test.** Une boucle ou un `if` dans un test cache une
  erreur. On préfère des données explicites.
- **Des noms qui décrivent le comportement.** « refuse un jeton absent » est
  meilleur que « test validerSession 2 ».

## 4. Cas limites et erreurs

Un test heureux ne suffit pas. Les bugs vivent aux bords :

- la cinquième tentative de connexion, juste avant le blocage ;
- un email écrit avec des majuscules et des espaces ;
- un jeton vide ;
- une session dont le compte a été supprimé ;
- un cookie vide, mal formé, ou dont le nom ressemble à `session` ;
- une empreinte Argon2id illisible ;
- un statut HTTP sans libellé connu ;
- une erreur qui n'est pas un objet `Error`.

Pour les erreurs, on capture l'exception et on vérifie sa **forme publique** :

```ts
const erreur = await service
  .connecter(dto({ mot_de_passe: 'mauvais-mot-de-passe' }))
  .catch((e: unknown) => e);

expect(erreur).toBeInstanceOf(UnauthorizedException);
expect((erreur as UnauthorizedException).getResponse()).toMatchObject({
  title: 'Identifiants invalides',
  status: 401,
});
```

On évite `try/catch` autour de plusieurs assertions : une assertion qui échoue
serait confondue avec l'erreur attendue. Le motif `.catch((e) => e)` garde le
test lisible.

## 5. La couverture

La couverture mesure le code exécuté par les tests. Vitest utilise le
fournisseur `v8` par défaut ; `@vitest/coverage-v8` est déjà présent dans le
projet.

### 5.1 Lire le rapport

Quatre nombres apparaissent :

- **Statements** : instructions exécutées ;
- **Branches** : côtés `if`, ternaires, `??`, `||` ;
- **Functions** : fonctions appelées ;
- **Lines** : lignes exécutées.

Un fichier peut être à 100 % de lignes et à 50 % de branches : le test a exécuté
la ligne, mais pas les deux chemins d'un `if`.

### 5.2 Le seuil

Le fichier `vitest.config.ts` fixe un seuil global :

```ts
thresholds: {
  statements: 95,
  branches: 90,
  functions: 95,
  lines: 95,
},
```

Si une mesure passe sous le seuil, `npm run test:cov` échoue. Le seuil n'est pas
une décoration : il empêche une baisse silencieuse.

### 5.3 Ce que l'on inclut et ce que l'on exclut

Le chapitre mesure le code qui porte une règle : services, gardes, pipes,
intercepteurs, filtre, DTO, contrôleurs, configuration de validation.

Il exclut volontairement :

- `main.ts` et `config/data-source.ts`, qui démarrent un processus ;
- les modules Nest, qui ne font que câbler des dépendances ;
- les entités TypeORM, qui décrivent le schéma ;
- les adaptateurs `infrastructure/depot-*.typeorm.ts`, qui parlent SQL ;
- `src/seed/**`, qui remplit une base réelle ;
- les fichiers `domain/**`, qui ne contiennent que des types et des contrats.

Ces fichiers ne sont pas « cachés » : ils sont vérifiés par les tests e2e de B05
et le seront par les tests d'intégration de B07. Un test unitaire ne doit pas
simuler PostgreSQL pour se donner l'impression de le couvrir.

### 5.4 Le piège du chiffre

100 % de couverture ne veut pas dire 0 bug. La couverture dit ce qui a été
exécuté, pas ce qui a été vérifié. Un test sans assertion exécute du code et
n'attrape rien. On écrit donc des assertions fortes et des cas limites.

## 6. Unitaire, intégration, e2e

| Type | Ce qu'il prouve | Exemple |
|---|---|---|
| **Unitaire** | Une règle isolée, avec des doublures. | `AuthService` refuse un compte suspendu. |
| **Intégration** | Le code réel contre une vraie base ou un vrai adaptateur. | Une migration crée la table `session_utilisateur`. |
| **e2e** | Le parcours HTTP complet, du cookie à la base. | Se connecter, lire `/sessions/moi`, se déconnecter. |

B06 approfondit le premier. B05 garde ses tests e2e. B07 ajoutera l'intégration.
Les trois se complètent ; aucun ne remplace les autres.

## 7. Ce qu'un test unitaire ne doit pas tester

- **Le framework.** On ne teste pas que Nest injecte un provider ou qu'Express
  lit un en-tête : c'est le rôle du framework et des tests e2e.
- **La base de données.** On ne teste pas une requête SQL avec un faux
  `Repository` en espérant prouver que PostgreSQL l'accepte. On teste
  l'adaptateur en intégration.
- **Les bibliothèques tierces.** On ne réécrit pas les tests d'Argon2id ni de
  SHA-256. On vérifie seulement que notre code les appelle correctement.
- **Les détails privés.** Un test ne doit pas casser parce qu'une fonction
  privée a été renommée. Il vérifie le résultat public.
- **Le démarrage.** `main.ts`, le seed et la lecture réelle des variables
  d'environnement se vérifient autrement.
- **La couverture pour elle-même.** Écrire un test vide pour atteindre 100 %
  n'apporte rien.
- **Les snapshots fragiles.** Un snapshot de toute une réponse casse au moindre
  ajout de champ. On vérifie les champs qui portent un contrat.

## 8. Erreurs fréquentes

| Symptôme | Cause | Correction |
|---|---|---|
| `vi is not defined` | `globals` désactivé et `vi` non importé. | Importer `vi` depuis `vitest`, ou activer `globals`. |
| Un mock garde son état d'un test à l'autre | Le mock est partagé et n'est pas restauré. | Créer les doublures dans le test ou appeler `mockRestore`. |
| `Coverage threshold not met` | Une branche ou une ligne n'est pas testée. | Lire le rapport HTML et ajouter le cas manquant. |
| Le test passe seul mais échoue en suite | `process.env` ou un état global n'est pas restauré. | Sauvegarder puis restaurer dans `afterEach`. |
| `toHaveBeenCalledWith` échoue | L'objet attendu n'est pas la même référence. | Utiliser `expect.objectContaining` ou la même variable. |
| Le test dépend de l'heure | `Date.now()` rend le résultat variable. | Fixer les dates de données, ou injecter une horloge. |
| La couverture inclut un fichier non testé | `include` est trop large. | Restreindre l'`include` ou justifier une exclusion. |
| `Cannot read properties of undefined` sur `getResponse` | L'erreur capturée n'est pas une `HttpException`. | Vérifier d'abord `toBeInstanceOf`. |

## 9. Sources

- Vitest — Coverage : <https://vitest.dev/guide/coverage>
- Vitest — Mocking : <https://vitest.dev/guide/mocking>
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>
- Martin Fowler — Test Double (17 janvier 2006) :
  <https://martinfowler.com/bliki/TestDouble.html>

Ces pages sont libres et ont été consultées pour ce chapitre. Aucun texte d'un
cours payant n'est repris.
