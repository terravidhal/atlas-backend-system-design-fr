import 'reflect-metadata';
import { config as chargerVariables } from 'dotenv';
import { DataSource } from 'typeorm';
import { optionsDepuisEnvironnement } from './database.config.js';
import { fichiersEnvironnement } from './environnement.js';

// La CLI TypeORM et le seed ne passent pas par Nest : ils doivent charger les
// mêmes fichiers `.env` que l'application, dans le même ordre de priorité.
// `quiet` évite un message pour chaque fichier absent.
chargerVariables({
  path: fichiersEnvironnement(),
  quiet: true,
});

// Ce DataSource sert à la CLI TypeORM et au script de seed.
// L'application Nest, elle, passe par TypeOrmModule pour bénéficier de
// l'injection de dépendances.
export const AppDataSource = new DataSource(optionsDepuisEnvironnement());
