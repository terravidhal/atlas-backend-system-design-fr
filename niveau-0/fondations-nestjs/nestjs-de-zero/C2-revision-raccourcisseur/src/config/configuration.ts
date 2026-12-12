import type { Environnement } from './environnement.js';
import { validerEnvironnement } from './environnement.js';

// Nom stable de l'application. Il ne dépend pas de l'environnement : il sert
// aux logs et aux réponses qui doivent s'identifier.
export const NOM_APPLICATION = 'raccourcisseur';

export interface ConfigurationApplication {
  nom: string;
  environnement: Environnement;
  port: number;
}

export interface ConfigurationBaseDeDonnees {
  url: string;
  logging: boolean;
}

// Configuration typée, regroupée par domaine. Le code lit `application.port`
// ou `baseDeDonnees.url` au lieu de disperser des `process.env` partout.
export interface Configuration {
  application: ConfigurationApplication;
  baseDeDonnees: ConfigurationBaseDeDonnees;
}

// Construit la configuration à partir d'un objet de variables. La fonction est
// pure : elle ne lit pas de fichier elle-même. Les tests peuvent donc lui
// donner exactement les valeurs qu'ils veulent vérifier.
export function construireConfiguration(
  variables: Record<string, unknown> = process.env,
): Configuration {
  const valide = validerEnvironnement(variables);

  return {
    application: {
      nom: NOM_APPLICATION,
      environnement: valide.NODE_ENV,
      port: valide.PORT,
    },
    baseDeDonnees: {
      url: valide.DATABASE_URL,
      logging: valide.DATABASE_LOGGING,
    },
  };
}

// Fabrique enregistrée dans `ConfigModule.forRoot({ load: [configuration] })`.
// `@nestjs/config` l'appelle après avoir chargé les fichiers `.env`.
export const configuration = (): Configuration => construireConfiguration();
