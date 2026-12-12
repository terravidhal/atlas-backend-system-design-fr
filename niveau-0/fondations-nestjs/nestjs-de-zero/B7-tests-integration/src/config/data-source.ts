import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { construireOptionsBase } from './database.config.js';

// Ce DataSource sert à la CLI TypeORM et au script de seed.
// L'application Nest, elle, passe par TypeOrmModule pour bénéficier de
// l'injection de dépendances.
export const AppDataSource = new DataSource(construireOptionsBase());
