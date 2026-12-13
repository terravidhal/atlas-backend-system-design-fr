# Configuration par environnement — notes du chapitre B08

> Ce document complète `GUIDE.md`. Il explique pourquoi la configuration sort du
> code, comment choisir un fichier `.env`, comment valider les variables au
> démarrage et comment éviter qu'un secret arrive dans Git.

## 1. Pourquoi séparer la configuration du code

Une application a besoin de valeurs qui changent d'une machine à l'autre :

- l'adresse de la base de données ;
- le port HTTP ;
- l'activation des logs SQL ;
- les identifiants d'un service externe.

Ces valeurs ne sont pas des règles métier. Si on les écrit dans le code, il faut
modifier le code pour changer d'environnement, reconstruire l'image et risquer
de livrer en production une adresse de développement.

The Twelve-Factor App résume la règle : **stocker la configuration dans
l'environnement**. Le code devient identique partout ; seules les variables
changent. Un bon test : le dépôt pourrait être public sans qu'aucun secret ne
soit exposé.

## 2. Trois environnements, pas trente

B08 accepte exactement trois valeurs pour `NODE_ENV` :

| Valeur | Usage |
|---|---|
| `development` | machine de développement, valeurs locales, logs confortables |
| `test` | tests automatisés, base jetable, aucune donnée réelle |
| `production` | serveur réel, secrets fournis par l'hébergeur |

Une valeur inconnue (`dev`, `staging`, `recette`) est refusée. Ce n'est pas une
limite définitive : c'est un choix de formation pour que chaque environnement
ait un comportement prévisible. Ajouter `staging` plus tard demandera une ligne
dans `ENVIRONNEMENTS`, un test et une décision explicite.

`NODE_ENV` absent vaut `development`. Ce défaut est volontaire : une machine
neuve ne doit pas se comporter comme la production par accident.

## 3. Ordre des fichiers `.env`

Pour un environnement donné, les fichiers sont lus dans cet ordre :

```text
.env.<environnement>.local
.env.<environnement>
.env.local
.env
```

Le premier fichier qui définit une variable gagne. On peut donc garder un
`.env` commun et surcharger un seul réglage dans `.env.development.local`, sans
copier tout le fichier.

Une variable déjà présente dans `process.env` garde sa valeur par défaut. C'est
ce qui permet à un conteneur ou à une CI de fournir `DATABASE_URL` sans écrire
de fichier. C'est aussi la raison pour laquelle un test peut poser son URL avant
le chargement de l'application.

> Le fichier `.env` et tous les `.env.*` sont ignorés par Git. Seul
> `.env.example` est versionné. Un secret commité reste dans l'historique même
> après sa suppression : il faut le révoquer, pas seulement l'effacer.

## 4. Un schéma de validation, pas des `if` dispersés

Le schéma vit dans `src/config/environnement.ts`. Il décrit chaque variable avec
`class-validator` :

```ts
@IsIn(ENVIRONNEMENTS)
NODE_ENV: Environnement = 'development';

@Type(() => Number)
@IsInt()
@Min(1)
@Max(65535)
PORT = 3000;

@IsString()
@IsNotEmpty()
DATABASE_URL!: string;
```

`validerEnvironnement()` applique les valeurs par défaut, convertit les chaînes
(`PORT=8080` devient le nombre `8080`) et rassemble les erreurs en un message
lisible. `ConfigModule.forRoot({ validate })` l'appelle avant le démarrage : si
la fonction lève une erreur, Nest ne démarre pas.

Pourquoi ne pas utiliser Joi ? Joi est une excellente bibliothèque, mais elle
ajouterait une dépendance de plus. `class-validator` est déjà utilisé pour les
DTO depuis B03. Le chapitre montre donc un schéma avec un outil déjà connu, sans
cacher la notion derrière un nouveau paquet. Un projet qui préfère Joi peut
remplacer la fonction `validate` sans toucher au reste du code.

## 5. Configuration typée et `ConfigService`

Après validation, la configuration est regroupée par domaine :

```ts
export interface Configuration {
  application: { nom: string; environnement: Environnement; port: number };
  baseDeDonnees: { url: string; logging: boolean };
}
```

Le code lit `baseDeDonnees.url` au lieu de `process.env.DATABASE_URL`. Avantages :

- une faute de frappe est détectée par TypeScript ;
- le module qui a besoin de la base ne connaît pas le nom exact de la variable ;
- la même valeur peut être convertie ou calculée une seule fois ;
- les tests peuvent fournir une configuration en mémoire.

`ConfigService.getOrThrow('baseDeDonnees.url')` lève une erreur claire si la clé
n'existe pas. On préfère `getOrThrow` à `get` pour les valeurs obligatoires : un
`undefined` silencieux produit souvent un bug plus loin.

## 6. Valeurs par défaut sûres

Une valeur par défaut n'est pas neutre. Il faut choisir celle qui échoue le
moins dangereusement :

| Variable | Défaut | Pourquoi |
|---|---|---|
| `NODE_ENV` | `development` | ne jamais activer la production par surprise |
| `PORT` | `3000` | port de développement documenté |
| `DATABASE_URL` | aucune | une URL contient des credentials : pas de défaut |
| `DATABASE_LOGGING` | `false` | ne pas écrire de SQL sensible dans les logs par défaut |

Les seuils de sécurité de B05 (8 heures de session, 5 essais par 15 minutes) ne
sont **pas** des variables d'environnement. Une variable mal réglée ne doit pas
pouvoir affaiblir l'authentification. Un changement de seuil reste une décision
de code, relue et testée.

## 7. Secrets : ce qui est permis et ce qui ne l'est pas

Sont versionnés :

- `.env.example` avec des noms de variables et des valeurs de développement
  manifestement fausses (`POSTGRES_PASSWORD`) ;
- le code qui lit les variables ;
- les tests qui utilisent des valeurs locales.

Ne sont jamais versionnés :

- un fichier `.env` réel ;
- un mot de passe de production ;
- une clé d'API ;
- un jeton de session ;
- un certificat privé.

En production, les valeurs viennent de l'environnement du serveur ou d'un
gestionnaire de secrets. B12 reprend cette règle : l'image Docker ne contient
aucun secret, et `docker compose` reçoit les valeurs par l'environnement. Le
choix d'un gestionnaire de secrets (Vault, secret manager de l'hébergeur) reste
à faire avant un vrai déploiement. La règle de B08 est plus modeste mais déjà
utile : **le dépôt peut être lu sans qu'un secret ne soit exposé**.

## 8. Tester la validation

Les tests de `src/config/environnement.spec.ts` n'ont besoin ni de PostgreSQL ni
de réseau. Ils appellent `validerEnvironnement()` avec un objet contrôlé et
vérifient :

- le refus d'une variable obligatoire absente ;
- le refus d'un `NODE_ENV` inconnu ;
- le refus d'un port hors bornes ;
- le refus d'une URL mal formée ou d'un mauvais protocole ;
- l'application des valeurs par défaut ;
- la conversion des chaînes en nombres et en booléens ;
- le regroupement dans `Configuration`.

Un test qui ne vérifierait que le cas heureux laisserait passer exactement ce
que le chapitre veut empêcher : un démarrage avec une configuration incomplète.

## 9. Erreurs fréquentes

| Symptôme | Cause | Correction |
|---|---|---|
| `DATABASE_URL est obligatoire` | aucun `.env` et aucune variable d'environnement | `cp .env.example .env` |
| `NODE_ENV invalide : "dev"` | valeur non acceptée | écrire `development` |
| `PORT doit être un entier` | valeur vide ou texte | écrire un nombre entre 1 et 65535 |
| `DATABASE_LOGGING doit valoir true ou false` | valeur `oui` ou `1` | écrire `true` ou `false` |
| `DATABASE_URL doit commencer par postgres://` | URL MySQL ou fichier SQLite | fournir une URL PostgreSQL |
| L'application écoute sur un autre port | `PORT` défini dans le shell | une variable d'environnement gagne sur le fichier |
| Les tests e2e échouent au chargement | `setupFiles` absent | ajouter `test/setup-environnement.ts` |
| `Configuration key ... does not exist` | clé `getOrThrow` mal orthographiée | vérifier le nom dans `Configuration` |
| Un `.env` apparaît dans `git status` | `.gitignore` incomplet | vérifier `.env` et `.env.*` |

## 10. Sources

Consultées le 6 décembre 2026.

- NestJS — Configuration : <https://docs.nestjs.com/techniques/configuration>
- nestjs/config — Configuration module for Nest framework (node.js) :
  <https://github.com/nestjs/config>
- The Twelve-Factor App — III. Config : <https://12factor.net/config>
- OWASP — Secrets Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>
- Node.js — Process, `process.env` : <https://nodejs.org/api/process.html#processenv>
- dotenv — Loads environment variables from .env for nodejs projects :
  <https://github.com/motdotla/dotenv>

Ces pages sont libres et ont été consultées pour ce chapitre. Aucun texte d'un
cours payant n'est repris.
