import type { DataSource, Repository } from 'typeorm';
import { Emprunt } from '../base-de-donnees/entites/emprunt.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';

export interface ResultatSeed {
  utilisateurs: number;
  materiels: number;
  emprunts: number;
}

// Données de démonstration, volontairement neutres : aucun nom de ville ni de
// pays. Le mot de passe n'est pas un vrai hash : il sera produit en B5.
const UTILISATEURS = [
  {
    email: 'camille@exemple.test',
    nom: 'Camille',
    motDePasseHash: 'demonstration-a-remplacer-en-b5',
    role: 'membre',
    statut: 'actif',
  },
  {
    email: 'alex@exemple.test',
    nom: 'Alex',
    motDePasseHash: 'demonstration-a-remplacer-en-b5',
    role: 'membre',
    statut: 'actif',
  },
  {
    email: 'morgan@exemple.test',
    nom: 'Morgan',
    motDePasseHash: 'demonstration-a-remplacer-en-b5',
    role: 'moderateur',
    statut: 'actif',
  },
] as const;

// Le seed est idempotent : on cherche avant d'insérer. On peut donc le lancer
// plusieurs fois sans créer de doublons et sans vider une base existante.
export async function seedDonneesDeDemonstration(
  dataSource: DataSource,
): Promise<ResultatSeed> {
  const depotUtilisateurs = dataSource.getRepository(Utilisateur);
  const depotMateriels = dataSource.getRepository(Materiel);
  const depotEmprunts = dataSource.getRepository(Emprunt);

  const camille = await assurerUtilisateur(depotUtilisateurs, UTILISATEURS[0]);
  const alex = await assurerUtilisateur(depotUtilisateurs, UTILISATEURS[1]);
  await assurerUtilisateur(depotUtilisateurs, UTILISATEURS[2]);

  const perceuse = await assurerMateriel(depotMateriels, {
    proprietaireId: camille.id,
    nom: 'Perceuse',
    etat: 'bon',
    description: 'Avec sa boîte et ses forets.',
    masqueLe: null,
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: camille.id,
    nom: 'Échelle',
    etat: 'bon',
    description: 'Échelle pliante de deux mètres.',
    masqueLe: null,
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: alex.id,
    nom: 'Machine à raclette',
    etat: 'neuf',
    description: 'Pour huit personnes.',
    masqueLe: null,
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: alex.id,
    nom: 'Appareil à fondue',
    etat: 'use',
    description: 'Retiré du catalogue par la modération.',
    masqueLe: new Date('2026-12-01T10:00:00Z'),
  });

  await assurerEmprunt(depotEmprunts, {
    materielId: perceuse.id,
    emprunteurId: alex.id,
    debutLe: '2026-12-10',
    retourPrevuLe: '2026-12-17',
    retourneLe: null,
    statut: 'en_attente',
  });

  return {
    utilisateurs: await depotUtilisateurs.count(),
    materiels: await depotMateriels.count(),
    emprunts: await depotEmprunts.count(),
  };
}

async function assurerUtilisateur(
  depot: Repository<Utilisateur>,
  donnees: (typeof UTILISATEURS)[number],
): Promise<Utilisateur> {
  const existant = await depot.findOneBy({ email: donnees.email });

  if (existant) {
    return existant;
  }

  return depot.save(depot.create({ ...donnees }));
}

async function assurerMateriel(
  depot: Repository<Materiel>,
  donnees: Pick<
    Materiel,
    'proprietaireId' | 'nom' | 'etat' | 'description' | 'masqueLe'
  >,
): Promise<Materiel> {
  const existant = await depot.findOneBy({
    proprietaireId: donnees.proprietaireId,
    nom: donnees.nom,
  });

  if (existant) {
    return existant;
  }

  return depot.save(depot.create(donnees));
}

async function assurerEmprunt(
  depot: Repository<Emprunt>,
  donnees: Pick<
    Emprunt,
    | 'materielId'
    | 'emprunteurId'
    | 'debutLe'
    | 'retourPrevuLe'
    | 'retourneLe'
    | 'statut'
  >,
): Promise<Emprunt> {
  const existant = await depot.findOneBy({
    materielId: donnees.materielId,
    emprunteurId: donnees.emprunteurId,
    debutLe: donnees.debutLe,
  });

  if (existant) {
    return existant;
  }

  return depot.save(depot.create(donnees));
}
