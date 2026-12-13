# Avant de commencer

> **But** : savoir quoi installer, quelle machine choisir, et comment récupérer
> seulement le dossier dont tu as besoin. Lis cette page une fois, puis reviens
> au [parcours](../PARCOURS.md).

## 1. Ce qu'il faut installer, bloc par bloc

| Bloc | À installer | Version | Remarque |
|---|---|---|---|
| [Conception](../niveau-0/conception/GUIDE.md) | rien | — | lecture seule |
| [Exercices](../niveau-0/exercices/GUIDE.md) | rien | — | lecture seule, un chronomètre suffit |
| [Cours NestJS A01 à A05](../niveau-0/nestjs/README.md) | Node.js et npm | 26.14.0 recommandé ; minimum 22.22.3 | aucun base de données |
| [Cours NestJS B01](../niveau-0/nestjs/B01-conception/GUIDE.md) | Node.js et npm | 26.14.0 recommandé | conception et squelette, pas encore de base |
| [Cours NestJS B02 à B12](../niveau-0/nestjs/B02-base-de-donnees-orm/GUIDE.md) | Node.js, npm, PostgreSQL 18 | 26.14.0 recommandé | Docker est optionnel : PostgreSQL embarqué est fourni |
| [Cours NestJS C01](../niveau-0/nestjs/C01-typescript-pour-nestjs/GUIDE.md) | Node.js et npm | 26.14.0 recommandé | atelier TypeScript |
| [Cours NestJS C02](../niveau-0/nestjs/C02-revision-raccourcisseur/GUIDE.md) | Node.js, npm, PostgreSQL 18, Docker | 26.14.0 recommandé | Docker sert à la version conteneurisée |
| [Projet 01](../niveau-0/projet-01/GUIDE.md) | Node.js et npm | 24.22.1 | les tests utilisent PGlite, sans Docker |
| [Fil rouge et `atlas-core`](../niveau-0/fil-rouge/GUIDE.md) | Node.js, npm, PostgreSQL 18 | 24.22.1 ; minimum 24.7 | Docker et k6 sont optionnels, puis utiles pour mesurer |

Ces versions viennent des fichiers du dépôt : `package.json`, `.node-version`,
`docker-compose.yml`, `compose.yaml` et les README. Le détail par partie est
aussi dans [PARCOURS.md](../PARCOURS.md).

Les niveaux 1 à 4 ne sont pas encore publiés. Rien de plus n'est à installer
pour l'instant ; cette page sera mise à jour quand un niveau sortira.

### Node.js

Vérifie ce que tu as déjà :

```bash
node --version
npm --version
```

Si la version est trop ancienne, utilise `nvm` :

```bash
nvm install 26
nvm use 26
```

Pour `projet-01`, `atlas-core` et le fil rouge, installe plutôt Node 24 :

```bash
nvm install 24.22.1
nvm use 24.22.1
```

Ne mélange pas les deux versions dans le même terminal. Le cours NestJS et le
fil rouge n'ont pas le même socle.

### PostgreSQL et Docker

PostgreSQL 18 est la version utilisée par les chapitres B02 à B12, C02, le
projet 01 et `atlas-core`.

Tu as deux options :

1. **PostgreSQL installé sur ta machine** : crée une base de test et garde les
   identifiants dans un fichier `.env` local.
2. **Docker** : lance la base fournie par le chapitre avec
   `docker compose up -d`.

Si Docker n'est pas disponible, les chapitres B02 à B12 fournissent aussi un
PostgreSQL embarqué : `npm run db:start`. Tu n'as donc pas besoin de Docker pour
suivre le cours.

Docker devient vraiment utile pour B12 (image de production) et pour le
chapitre 06 du fil rouge (mesure conteneurisée).

### k6

`k6` sert seulement aux mesures de charge du fil rouge. Il est optionnel : les
chapitres fournissent aussi un générateur en Node.

## 2. Quelle machine choisir

| Usage | Mémoire conseillée | Remarque |
|---|---|---|
| Lire la conception et les exercices | 2 Go | aucun calcul |
| Suivre A01 à A05, B01 et C01 | 4 Go | Node seul |
| Suivre B02 à B12, C02 et le projet 01 | 8 Go | Node et PostgreSQL |
| Mesurer avec le fil rouge | 8 Go ou plus, 4 cœurs ou plus | les mesures de charge demandent de la marge |

Ces valeurs sont des recommandations de confort, pas des minimums mesurés. Le
dépôt décrit une machine de labo à 8 cœurs et environ 23 Go de mémoire, partagée
avec d'autres usages. Les chapitres de mesure limitent les conteneurs à 2 cœurs
et 2 Go pour rester reproductibles.

Si ta machine a moins de 8 Go, tu peux lire et coder. Pour les mesures de charge,
utilise une machine plus grande ou GitHub Codespaces.

## 3. Trois façons de récupérer le projet

### Façon 1 — Tout cloner

C'est la plus simple quand tu as de la place et une bonne connexion.

```bash
git clone https://github.com/terravidhal/atlas-backend-system-design-fr.git
cd atlas-backend-system-design-fr
```

Vérifie que le dépôt est complet :

```bash
ls
git status
```

Tu dois voir `PARCOURS.md`, `niveau-0/` et `atlas-core/`.

Pour mettre à jour plus tard :

```bash
git pull
```

### Façon 2 — Seulement le dossier en cours

Cette méthode télécharge l'historique sans les gros fichiers, puis sort seulement
le dossier demandé. Elle est utile si tu ne veux pas tout cloner.

Les commandes ci-dessous ont été testées sur le dépôt. Remplace le nom du
dossier par celui de l'étape que tu suis.

```bash
git clone --filter=blob:none --sparse https://github.com/terravidhal/atlas-backend-system-design-fr.git
cd atlas-backend-system-design-fr
git sparse-checkout set niveau-0/nestjs/A01-premier-controleur
```

Vérifie le résultat :

```bash
ls niveau-0/nestjs/A01-premier-controleur
```

Les fichiers de la racine et les README des dossiers parents restent visibles.
C'est normal : ils portent le parcours et les liens.

Pour ajouter un autre dossier sans perdre le premier :

```bash
git sparse-checkout add niveau-0/nestjs/A02-routes-parametres-corps
```

Pour remplacer le dossier en cours par un autre :

```bash
git sparse-checkout set niveau-0/projet-01
```

Pour revenir à tout le dépôt :

```bash
git sparse-checkout set --no-cone '/*' '!/*/*'
git sparse-checkout disable
```

Exemples de dossiers utiles :

| Bloc | Commande |
|---|---|
| Cours NestJS, chapitre A01 | `git sparse-checkout set niveau-0/nestjs/A01-premier-controleur` |
| Conception | `git sparse-checkout set niveau-0/conception` |
| Exercices | `git sparse-checkout set niveau-0/exercices` |
| Projet 01 | `git sparse-checkout set niveau-0/projet-01` |
| Fil rouge | `git sparse-checkout set niveau-0/fil-rouge atlas-core` |

### Façon 3 — GitHub Codespaces

Codespaces ouvre un ordinateur dans le navigateur. C'est pratique sur une
machine faible, une tablette ou un ordinateur partagé.

1. Ouvre la page GitHub du dépôt.
2. Clique sur le bouton **Code**, puis sur l'onglet **Codespaces**.
3. Clique sur **Create codespace on main**.
4. Attends que l'éditeur s'ouvre.
5. Ouvre un terminal dans l'éditeur et vérifie Node :

```bash
node --version
npm --version
```

Si Node n'est pas à la bonne version, installe-la avec `nvm` :

```bash
nvm install 26
nvm use 26
```

Puis reprends le fichier indiqué par [PARCOURS.md](../PARCOURS.md).

#### Les limites gratuites, vérifiées à la source

GitHub indique, pour un compte personnel gratuit :

- **120 heures de calcul par mois** ;
- **15 Go-mois de stockage par mois** ;
- machine par défaut : **2 cœurs, 8 Go de mémoire et 32 Go de disque**.

Au-delà du quota, l'usage est bloqué si aucun moyen de paiement n'est
enregistré. Les heures non utilisées ne sont pas reportées au mois suivant.
Source : la page officielle de facturation de GitHub Codespaces,
<https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-codespaces/about-billing-for-github-codespaces>.

#### Ce que Codespaces ne remplace pas

- La machine gratuite a 2 cœurs. Elle suffit pour lire, coder et lancer les
  tests. Elle n'est pas fiable pour des mesures de charge sérieuses.
- Docker n'est pas garanti sur l'image par défaut. Vérifie avec
  `docker --version`. Si Docker manque, utilise PostgreSQL embarqué ou une
  machine locale pour les chapitres qui en ont besoin.
- Pense à arrêter le Codespace quand tu as fini : un Codespace allumé consomme
  du quota même si tu ne tapes rien.

## 4. Ordre à suivre

Une fois l'outil installé, ne choisis pas un fichier au hasard. Ouvre
[PARCOURS.md](../PARCOURS.md), repère l'étape, et ouvre le fichier indiqué dans
la colonne « Fichier à ouvrir ». En haut du fichier, tu verras où tu es. En bas,
tu verras où aller ensuite.
