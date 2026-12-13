#!/usr/bin/env node
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Ce script trouve les dossiers de chapitres du dépôt.
// Un chapitre est un dossier qui :
//   1. commence par a01-, b01-, c01-... (deux chiffres) ;
//   2. contient un package.json.
// La CI utilise la liste JSON pour créer une matrice de jobs.
const racine = resolve(
  process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..'),
);

const motifChapitre = /^[abc]\d{2}-/i;

const chapitres = readdirSync(racine, { withFileTypes: true })
  .filter((entree) => entree.isDirectory())
  .map((entree) => entree.name)
  .filter((nom) => motifChapitre.test(nom))
  .filter((nom) => existsSync(join(racine, nom, 'package.json')))
  .sort();

// Sortie volontairement minimale : le workflow la place dans GITHUB_OUTPUT.
process.stdout.write(JSON.stringify(chapitres));
