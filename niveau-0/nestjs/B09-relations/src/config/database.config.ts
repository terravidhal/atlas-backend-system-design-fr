import type { DataSourceOptions } from 'typeorm';
import type { ConfigurationBaseDeDonnees } from './configuration.js';
import { construireConfiguration } from './configuration.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { Emprunt } from '../base-de-donnees/entites/emprunt.entity.js';
import { Categorie } from '../base-de-donnees/entites/categorie.entity.js';
import { SessionUtilisateur } from '../base-de-donnees/entites/session-utilisateur.entity.js';
import { TentativeConnexion } from '../base-de-donnees/entites/tentative-connexion.entity.js';

// Options communes à l'application, à la CLI des migrations et au seed.
// `synchronize: false` est volontaire : le schéma ne change que par migration.
// L'URL et la journalisation viennent de la configuration validée, jamais d'une
// valeur devinée dans ce fichier.
export function construireOptionsBase(
  baseDeDonnees: ConfigurationBaseDeDonnees,
): DataSourceOptions {
  return {
    type: 'postgres',
    url: baseDeDonnees.url,
    entities: [
      Utilisateur,
      Materiel,
      Emprunt,
      Categorie,
      SessionUtilisateur,
      TentativeConnexion,
    ],
    migrations: ['migrations/*.ts'],
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: baseDeDonnees.logging,
  };
}

// Utilisé par la CLI TypeORM et par le seed, qui ne passent pas par Nest.
export function optionsDepuisEnvironnement(): DataSourceOptions {
  const configuration = construireConfiguration();

  return construireOptionsBase(configuration.baseDeDonnees);
}
