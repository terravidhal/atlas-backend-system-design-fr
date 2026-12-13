# Modèle de dépôt pour un chapitre

Ce dossier est un **gabarit**, pas un chapitre. Il contient les fichiers communs
que chaque chapitre copie avant d'écrire son code. Les fichiers de configuration
finissent par `.modele` pour éviter que la CI les prenne pour un vrai chapitre.

## Contenu

| Fichier | Rôle |
|---|---|
| `LICENSE` | Licence MIT, à garder dans chaque dépôt public |
| `.editorconfig` | Règles d'indentation et de fin de ligne |
| `.gitignore` | Ignore `node_modules`, `dist`, `.env` et les fichiers temporaires |
| `.gitattributes` | Force les fins de ligne LF |
| `.node-version` | Version de Node recommandée |
| `.prettierrc` | Formatage TypeScript |
| `.oxlintrc.json` | Règles de lint |
| `ci-locale.yml` | Exemple local de CI : lint, tests et build sur Node 22, 24 et 26 |
| `package.json.modele` | Scripts et dépendances de base, versions exactes |
| `tsconfig.json.modele` | Configuration TypeScript ESM |
| `tsconfig.build.json.modele` | Configuration de build |
| `nest-cli.json.modele` | Configuration de la CLI Nest |
| `vitest.config.ts.modele` | Tests unitaires |
| `vitest.config.e2e.ts.modele` | Tests e2e |
| `.env.example.modele` | Noms des variables, sans secret |

## Créer un chapitre

Depuis la racine du dépôt :

```bash
cp -r modele-depot a1-installation-premier-controleur
cd a1-installation-premier-controleur
```

Puis, dans le nouveau dossier :

```bash
mv package.json.modele package.json
mv tsconfig.json.modele tsconfig.json
mv tsconfig.build.json.modele tsconfig.build.json
mv nest-cli.json.modele nest-cli.json
mv vitest.config.ts.modele vitest.config.ts
mv vitest.config.e2e.ts.modele vitest.config.e2e.ts
mv .env.example.modele .env.example
```

Modifie le champ `name` dans `package.json`, puis installe les dépendances pour
créer le verrou :

```bash
npm install
```

Vérifie que le fichier `package-lock.json` existe avant de commiter.

## Checklist avant le premier commit

- [ ] Le dossier respecte le motif `a01-...`, `b01-...` ou `c01-...`.
- [ ] `package.json` a un `name` unique et les versions exactes de
      `docs/VERSIONS.md`.
- [ ] `engines.node` vaut `^22.22.3 || ^24.15.0 || >=26.0.0`.
- [ ] `package-lock.json` est présent.
- [ ] `ci-locale.yml` est présent, comme exemple local.
- [ ] `LICENSE` et `.editorconfig` sont présents.
- [ ] Le `README.md` du chapitre explique le démarrage en trois commandes.
- [ ] Le `GUIDE.md` suit `GUIDE-CHAPITRE.md`.
- [ ] Aucun `.env` réel n'est commité.
- [ ] `npm run lint`, `npm test` et `npm run build` passent.

## CI du chapitre

La CI du modèle s'exécute **à la racine du dépôt du chapitre**. Elle teste
Node 22.23.5, 24.23.0 et 26.14.0. Si un chapitre ajoute PostgreSQL (B02, B07), il
ajoute un service PostgreSQL 18.7 dans son propre workflow, avec les variables
d'environnement nécessaires. Un test d'intégration ne doit pas être remplacé par
une base factice.

Le workflow racine de `niveau-0/nestjs` fait autre chose : il découvre les dossiers
de chapitres présents dans le dépôt et lance leur CI. Les deux mécanismes sont
complémentaires : le premier sert quand un chapitre est publié seul, le second
sert à vérifier le dépôt complet.

## Ce que le modèle ne contient pas

- Pas de `src/` : le code dépend du chapitre.
- Pas de `README.md` de chapitre : il est propre à chaque chapitre.
- Pas de `GUIDE.md` : il suit le modèle `GUIDE-CHAPITRE.md`.
- Pas de secret, pas de mot de passe, pas de clé.
- Pas de dépendance métier : TypeORM, Swagger ou la configuration s'ajoutent au
  chapitre qui en a besoin, avec la version exacte de `docs/VERSIONS.md`.
