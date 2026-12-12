import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from '../config/database.config.js';

// This module wires the PostgreSQL connection. `useFactory` matters: the
// configuration is read when Nest starts, not when the file is imported, so
// tests can prepare their database first. The URL comes from ConfigService,
// meaning the configuration validated once at startup.
//
// The app itself does not run migrations (`migrations: []`); applying them is
// an explicit deployment step. The CLI and the tests own that step.
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.getOrThrow<string>('database.url');
        const logging = config.getOrThrow<boolean>('database.logging');
        const poolMax = config.getOrThrow<number>('database.poolMax');

        return buildDataSourceOptions({ url, logging, poolMax }, []);
      },
    }),
  ],
})
export class DatabaseModule {}
