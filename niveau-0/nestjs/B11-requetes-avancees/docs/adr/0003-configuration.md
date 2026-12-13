# ADR-0003 — Configuration par environnement et validation au démarrage

- **Statut** : proposé, à valider par le décideur
- **Date** : 2026-12-06
- **Décideurs** : toi
- **Remplacé par** : aucun
- **Reprise de** : aucun

## Contexte

Depuis B02, le code lit `process.env.DATABASE_URL` directement. Depuis B05, le
cookie lit `process.env.NODE_ENV`. Ces accès fonctionnent, mais ils posent trois
problèmes :

1. une variable absente produit une erreur tardive, parfois au premier appel
   SQL, avec un message qui ne dit pas quoi corriger ;
2. les valeurs par défaut sont dispersées et non testées ;
3. il n'existe pas de règle unique pour choisir un fichier `.env` selon
   l'environnement.

B08 doit rendre la configuration lisible, validée et sûre, sans changer le
comportement de l'API ni les décisions de sécurité de B05.

## Décision

Utiliser **`@nestjs/config@12.1.1`** avec :

- `ConfigModule.forRoot({ isGlobal: true })` ;
- un ordre de fichiers `.env.<environnement>.local`, `.env.<environnement>`,
  `.env.local`, `.env` ;
- une fonction `validate` qui applique un schéma `class-validator` et lève une
  erreur si une variable obligatoire manque ou si une valeur est invalide ;
- une configuration typée par domaine (`application`, `baseDeDonnees`) chargée
  par une fabrique `configuration()` ;
- des valeurs par défaut sûres : `NODE_ENV=development`, `PORT=3000`,
  `DATABASE_LOGGING=false`, et **aucune** valeur par défaut pour
  `DATABASE_URL` ;
- un fichier `.env.example` comme seul fichier d'environnement versionné.

Ce choix est **proposé, à valider par le décideur**. Il pourra être remplacé par un
nouvel ADR si le projet change de contraintes.

## Alternatives considérées

### 1. Garder `process.env` directement — non retenu

**Points forts**

- aucune dépendance nouvelle ;
- lecture immédiate, sans abstraction.

**Pourquoi il n'est pas retenu**

- pas de validation centralisée ;
- pas de valeurs par défaut testables ;
- les noms de variables se dispersent dans tous les modules ;
- il est facile d'oublier une variable obligatoire.

### 2. Utiliser Joi pour le schéma — non retenu pour B08

**Points forts**

- schéma déclaratif très lisible ;
- messages personnalisables ;
- intégration documentée avec `@nestjs/config`.

**Pourquoi il n'est pas retenu**

- Joi ajoute une dépendance de plus ;
- `class-validator` est déjà présent depuis B03 pour les DTO ;
- le chapitre veut montrer qu'un schéma peut se construire avec un outil déjà
  connu, sans masquer la notion derrière un nouveau paquet.

Un projet qui préfère Joi peut remplacer la fonction `validate` sans toucher au
reste du code : c'est l'intérêt d'avoir isolé le schéma dans
`src/config/environnement.ts`.

### 3. Un gestionnaire de secrets externe — reporté à B12

Vault, AWS Secrets Manager ou Parameter Store sont de bonnes solutions en
production. Ils demandent une infrastructure, une authentification et une
procédure de rotation qui n'ont pas leur place dans un chapitre de
configuration locale. B08 prépare le terrain : le code lit déjà des variables
d'environnement, donc un gestionnaire pourra les injecter sans changer les
modules.

## Conséquences

### Positives

- une variable absente arrête le démarrage avec un message précis ;
- les valeurs par défaut sont centralisées et testées ;
- le code lit des clés typées, pas des chaînes dispersées ;
- les fichiers `.env` réels restent hors de Git ;
- la CI et l'hébergeur peuvent fournir les valeurs par `process.env`.

### Négatives

- `@nestjs/config` est une dépendance supplémentaire ;
- la validation s'exécute au chargement de `AppModule`, ce qui demande un
  fichier de préparation dans les tests d'intégration et e2e ;
- une variable d'environnement déjà définie gagne sur le fichier `.env`, ce qui
  peut surprendre au début ;
- les seuils de sécurité ne sont pas configurables : c'est volontaire.

### Actions

1. B08 ajoute `@nestjs/config@12.1.1`.
2. B08 ajoute `src/config/environnement.ts`, `configuration.ts` et leurs tests.
3. B08 branche `ConfigModule` dans `AppModule`, `ConfigService` dans
   `main.ts` et `BaseDeDonneesModule`.
4. B08 ajoute `test/setup-environnement.ts` pour les suites qui importent
   `AppModule`.
5. B12 choisira le moyen de fournir les secrets en production et documentera la
   rotation.

## Références

Consultées le 6 décembre 2026.

- NestJS — Configuration : <https://docs.nestjs.com/techniques/configuration>
- nestjs/config — Configuration module for Nest framework (node.js) :
  <https://github.com/nestjs/config>
- The Twelve-Factor App — III. Config : <https://12factor.net/config>
- OWASP — Secrets Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>
