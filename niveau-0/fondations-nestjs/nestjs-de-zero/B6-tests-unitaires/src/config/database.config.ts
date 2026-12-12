import 'dotenv/config';
import type { DataSourceOptions } from 'typeorm';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { Emprunt } from '../base-de-donnees/entites/emprunt.entity.js';
import { SessionUtilisateur } from '../base-de-donnees/entites/session-utilisateur.entity.js';
import { TentativeConnexion } from '../base-de-donnees/entites/tentative-connexion.entity.js';

// La configuration est lue au démarrage, jamais devinée.
// Une variable absente doit arrêter le programme avec un message clair,
// plutôt que laisser l'application tourner avec une base inconnue.
export function lireUrlBase(): string {
  const url = process.env.DATABASE_URL?.trim();

  if (!url) {
    throw new Error(
      'DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur.',
    );
  }

  let adresse: URL;
  try {
    adresse = new URL(url);
  } catch {
    throw new Error(
      'DATABASE_URL est mal formée. Exemple : postgres://prets:dev_seulement@localhost:5432/prets',
    );
  }

  if (adresse.protocol !== 'postgres:' && adresse.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL doit commencer par postgres:// ou postgresql://');
  }

  return url;
}

// Options communes à l'application, à la CLI des migrations et au seed.
// `synchronize: false` est volontaire : le schéma ne change que par migration.
export function construireOptionsBase(): DataSourceOptions {
  return {
    type: 'postgres',
    url: lireUrlBase(),
    entities: [
      Utilisateur,
      Materiel,
      Emprunt,
      SessionUtilisateur,
      TentativeConnexion,
    ],
    migrations: ['migrations/*.ts'],
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: process.env.DATABASE_LOGGING === 'true',
  };
}
