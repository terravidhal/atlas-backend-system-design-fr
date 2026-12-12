import type { DataSourceOptions } from 'typeorm';
import type { ConfigurationBaseDeDonnees } from './configuration.js';
import { construireConfiguration } from './configuration.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { Emprunt } from '../base-de-donnees/entites/emprunt.entity.js';
import { Categorie } from '../base-de-donnees/entites/categorie.entity.js';
import { SessionUtilisateur } from '../base-de-donnees/entites/session-utilisateur.entity.js';
import { TentativeConnexion } from '../base-de-donnees/entites/tentative-connexion.entity.js';

// En développement, la CLI TypeORM lit les migrations en TypeScript.
export const MIGRATIONS_DEVELOPPEMENT = ['migrations/*.ts'];
// En production, l'image Docker ne contient que du JavaScript compilé :
// `npm run build` place les migrations dans `dist/migrations/`.
export const MIGRATIONS_PRODUCTION = ['dist/migrations/*.js'];

// Options communes à l'application, à la CLI des migrations et au seed.
// `synchronize: false` est volontaire : le schéma ne change que par migration.
// L'URL et la journalisation viennent de la configuration validée, jamais d'une
// valeur devinée dans ce fichier. Le chemin des migrations est un paramètre :
// les tests et le développement utilisent le TypeScript, l'image de production
// utilise le JavaScript compilé.
export function construireOptionsBase(
  baseDeDonnees: ConfigurationBaseDeDonnees,
  migrations: string[] = MIGRATIONS_DEVELOPPEMENT,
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
    migrations,
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: baseDeDonnees.logging,
  };
}

// Utilisé par la CLI TypeORM et par le seed, qui ne passent pas par Nest.
// En production, on cible les migrations compilées : c'est ce qui permet à
// l'image finale de ne pas embarquer TypeScript ni `tsx`.
export function optionsDepuisEnvironnement(): DataSourceOptions {
  const configuration = construireConfiguration();
  const production = configuration.application.environnement === 'production';

  return construireOptionsBase(
    configuration.baseDeDonnees,
    production ? MIGRATIONS_PRODUCTION : MIGRATIONS_DEVELOPPEMENT,
  );
}
