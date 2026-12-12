import 'reflect-metadata';
import { config as loadVariables } from 'dotenv';
import { DataSource } from 'typeorm';
import { optionsFromEnvironment } from './database.config.js';
import { environmentFiles } from './environment.js';

// The TypeORM CLI does not go through Nest, so it must load the same `.env`
// files in the same priority order. `quiet` avoids a message for each missing
// file.
loadVariables({
  path: environmentFiles(),
  quiet: true,
});

// This DataSource is used by the TypeORM CLI. The Nest application uses
// TypeOrmModule instead so it can benefit from dependency injection.
export const AppDataSource = new DataSource(optionsFromEnvironment());
