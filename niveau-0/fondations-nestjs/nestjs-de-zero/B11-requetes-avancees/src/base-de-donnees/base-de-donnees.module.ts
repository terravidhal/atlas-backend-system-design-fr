import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { construireOptionsBase } from '../config/database.config.js';

// Ce module branche la connexion PostgreSQL de l'application.
// `useFactory` est important : la configuration est lue au démarrage de Nest,
// pas à l'import du fichier. Les tests peuvent donc préparer leur base avant.
// L'URL vient de `ConfigService`, donc de la configuration validée une seule
// fois au démarrage.
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.getOrThrow<string>('baseDeDonnees.url');
        const logging = config.getOrThrow<boolean>('baseDeDonnees.logging');

        return construireOptionsBase({ url, logging });
      },
    }),
  ],
})
export class BaseDeDonneesModule {}
