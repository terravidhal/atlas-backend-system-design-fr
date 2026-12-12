import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { construireOptionsBase } from '../config/database.config.js';

// Ce module branche la connexion PostgreSQL de l'application.
// `useFactory` est important : la configuration est lue au démarrage de Nest,
// pas à l'import du fichier. Les tests peuvent donc préparer leur base avant.
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => construireOptionsBase(),
    }),
  ],
})
export class BaseDeDonneesModule {}
