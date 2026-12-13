# Publier un niveau ou une étape

Cette page est la **checklist de publication**. Elle transforme un niveau ou une
étape validé dans le dépôt de travail en contenu public qui respecte la
structure décrite dans [STRUCTURE.md](STRUCTURE.md).

Le principe : on ne publie pas un dossier tel quel. On le range d'abord, on
vérifie les liens et les restes internes, on met à jour l'ordre de lecture et le
changelog, puis on publie **en français d'abord, en anglais ensuite**.

Les commandes se lancent depuis la racine du dépôt : le dépôt français, puis le
dépôt de l'édition anglaise.

## 0. Avant de commencer

- [ ] Le niveau ou l'étape est **validé** : le code compile, les tests passent,
      et chaque chiffre est daté et reproductible.
- [ ] Tu connais le numéro du niveau (`N`) et le tag associé (`vN`).
- [ ] Tu as relu [STRUCTURE.md](STRUCTURE.md) : dossier, numérotation, `README`
      de niveau, place dans `PARCOURS.md`, liens vers le programme et
      `atlas-core`.

## 1. Créer le dossier et le README de niveau

Un dossier `niveau-N/` à la racine, un `README.md`, puis les chapitres.

```bash
mkdir -p niveau-N
ls -1 niveau-N
```

Le `README.md` contient, dans cet ordre : objectif, porte de sortie, tableau des
étapes (`N° | sujet | état`) et lien vers le code. Il ne propose pas d'autre
parcours.

## 2. Numéroter pour l'ordre d'affichage GitHub

Les numéros sont sur deux chiffres, de `00` à `10` au minimum. GitHub trie les
noms en ordre alphabétique : sans zéro initial, `10` passerait avant `2`.

```bash
ls -1 niveau-N
```

La sortie doit déjà être dans l'ordre de lecture. Si un `1-…` côtoie un `10-…`,
renomme-le :

```bash
git mv niveau-N/1-sujet.md niveau-N/01-sujet.md
```

Répète pour chaque fichier mal numéroté, puis relance `ls -1 niveau-N`.

## 3. Placer le niveau dans PARCOURS.md

Ajoute l'étape dans le parcours débutant et, si besoin, une ligne dans les
raccourcis avancés. Vérifie ensuite que chaque `README` renvoie à `PARCOURS.md`
sans décrire un autre ordre.

```bash
grep -rn "PARCOURS.md" niveau-N
```

## 4. Relier le programme et atlas-core

- Théorie et carte des niveaux : lien relatif vers `programme/PROGRAMME.md`.
- Code et preuves : lien relatif vers `atlas-core/README.md`.
- Aucune copie de code dans un chapitre : on décrit l'état du code.

```bash
grep -rn "programme/PROGRAMME.md\|atlas-core/README.md" niveau-N
```

## 5. Retirer les restes internes

Aucun chemin de machine, aucun bilan interne, aucun plan de restructuration ne
doit rester. Ce contrôle doit **ne rien afficher** :

```bash
grep -rInE --include='*.md' --exclude-dir=node_modules \
  '(/home|/Users)/[A-Za-z0-9._-]+/|[A-Za-z]:[\\/]{1,2}Users|atlas-restructur[a]tion|BILA[N]\.md|PLA[N]\.md|REGLE-PUBLICAT[i]ON' .
```

Contrôle des secrets, qui doit aussi **ne rien afficher** :

```bash
grep -rInE --include='*.md' --exclude-dir=node_modules \
  '(BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9]{20,})' .
```

Rappel : pas de secret, pas d'adresse IP réelle, pas de ville ni de pays. Les
identifiants de test restent uniquement dans `.env.example`.

## 6. Vérifier les liens et l'ordre du parcours

```bash
node scripts/check-links.mjs
node scripts/verifier-parcours.mjs
```

La sortie doit finir par :

```text
All relative links resolve; no pure anchor links.
```

et :

```text
Every next step follows PARCOURS.md; no step is orphaned.
```

Un lien réduit à une ancre seule (`#…`) est refusé : lie le fichier complet.

## 7. Vérifier le code si le niveau en ajoute

Sur une machine partagée, baisse la priorité des installations et des tests :

```bash
nice -n 15 npm ci
nice -n 15 npm run lint
nice -n 15 npm run typecheck
nice -n 15 npm test
nice -n 15 npm run build
```

## 8. Mettre à jour le CHANGELOG

Dans `CHANGELOG.md`, sous `## [Unreleased]`, ajoute une entrée dans `### Ajouté`
et, si besoin, dans `### Modifié` ou `### Corrigé`. Une ligne par changement
notable, au présent, sans numéro de tag tant que le niveau n'est pas publié.

```bash
grep -n "Unreleased" CHANGELOG.md
```

## 9. Mettre à jour le README et les listes

- Tableau des niveaux de `README.md` : passe le statut à « publié ».
- Bloc « Ce que contient le dépôt » : ajoute `niveau-N/` et son rôle.
- Tableau des prérequis si le niveau change de version de Node.

```bash
grep -n "niveau-N\|N[N]" README.md
```

## 10. Publier en français, puis en anglais

Les deux éditions partagent la même structure. On publie **le français
d'abord**, puis on aligne l'anglais sur les mêmes chemins et la même
numérotation.

1. Dépôt français : refais les étapes 1 à 9, puis lance
   `node scripts/check-links.mjs`.
2. Édition anglaise : crée les mêmes dossiers et les mêmes numéros, traduis les
   textes, relie le programme et `atlas-core`, puis lance
   `node scripts/check-links.mjs`.
3. Compare les deux arborescences : mêmes noms de dossiers, mêmes numéros,
   mêmes fichiers.

```bash
find niveau-N -maxdepth 2 -type f | sort
```

## 11. Committer

Message de commit en anglais, auteur `terravidhal
<infiniterraetincelle@gmail.com>`, sans mention d'IA.

```bash
git add niveau-N README.md PARCOURS.md CHANGELOG.md docs
git commit --author="terravidhal <infiniterraetincelle@gmail.com>" \
  -m "docs: publish level N"
```

## 12. Taguer au moment de la publication

Le tag est **annoté** et pointe sur le commit de publication (voir
[STRUCTURE.md](STRUCTURE.md)). Ne crée pas de tag avant que les deux langues
soient vertes.

```bash
git tag -a vN -m "Niveau N published"
```

Pas de tag provisoire, pas de tag sur un travail en cours.
