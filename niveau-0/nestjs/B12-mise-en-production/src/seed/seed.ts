import 'reflect-metadata';
import { AppDataSource } from '../config/data-source.js';
import { seedDonneesDeDemonstration } from './donnees-demonstration.js';

// Commande : npm run seed
// Elle ouvre une connexion, insère les données manquantes, puis referme.
async function main(): Promise<void> {
  await AppDataSource.initialize();

  try {
    const resultat = await seedDonneesDeDemonstration(AppDataSource);
    console.log(
      `Seed terminé : ${resultat.utilisateurs} utilisateur(s), ` +
        `${resultat.categories} catégorie(s), ${resultat.materiels} matériel(s), ` +
        `${resultat.emprunts} emprunt(s).`,
    );
  } finally {
    await AppDataSource.destroy();
  }
}

await main();
