import type { DataSource } from 'typeorm';
import { Categorie } from '../../../src/base-de-donnees/entites/categorie.entity.js';
import { Emprunt } from '../../../src/base-de-donnees/entites/emprunt.entity.js';
import { Materiel } from '../../../src/base-de-donnees/entites/materiel.entity.js';
import { Utilisateur } from '../../../src/base-de-donnees/entites/utilisateur.entity.js';
import { hacherMotDePasse } from '../../../src/utilisateurs/infrastructure/hacheur-argon2.js';

// Mot de passe utilisé par les fabriques. Les tests qui vérifient un parcours
// réel passent leurs propres valeurs ; cette constante sert aux données de
// décor.
export const MOT_DE_PASSE_FABRIQUE = 'un-mot-de-passe-solide-2026';

export interface OptionsUtilisateur {
  email: string;
  nom?: string;
  motDePasse?: string;
  role?: 'membre' | 'moderateur' | 'admin';
  statut?: 'actif' | 'suspendu';
}

// Fabrique de données : elle crée une ligne directement avec le vrai hash
// Argon2id. Elle sert à préparer un décor (un compte suspendu, un
// propriétaire de matériel) sans repasser par la route d'inscription.
export async function creerUtilisateur(
  dataSource: DataSource,
  options: OptionsUtilisateur,
): Promise<Utilisateur> {
  const depot = dataSource.getRepository(Utilisateur);
  const motDePasseHash = await hacherMotDePasse(
    options.motDePasse ?? MOT_DE_PASSE_FABRIQUE,
  );

  return depot.save(
    depot.create({
      email: options.email.trim().toLowerCase(),
      nom: options.nom ?? 'Camille',
      motDePasseHash,
      role: options.role ?? 'membre',
      statut: options.statut ?? 'actif',
    }),
  );
}

export interface OptionsCategorie {
  nom?: string;
  slug?: string;
}

export async function creerCategorie(
  dataSource: DataSource,
  options: OptionsCategorie = {},
): Promise<Categorie> {
  const depot = dataSource.getRepository(Categorie);

  return depot.save(
    depot.create({
      nom: options.nom ?? 'Outillage',
      slug: options.slug ?? 'outillage',
    }),
  );
}

export interface OptionsMateriel {
  proprietaireId: string | number;
  nom?: string;
  etat?: 'neuf' | 'bon' | 'use';
  description?: string | null;
  masqueLe?: Date | null;
  categories?: Categorie[];
}

export async function creerMateriel(
  dataSource: DataSource,
  options: OptionsMateriel,
): Promise<Materiel> {
  const depot = dataSource.getRepository(Materiel);

  return depot.save(
    depot.create({
      proprietaireId: String(options.proprietaireId),
      nom: options.nom ?? 'Perceuse',
      etat: options.etat ?? 'bon',
      description: options.description ?? null,
      masqueLe: options.masqueLe ?? null,
      categories: options.categories ?? [],
    }),
  );
}

export interface OptionsEmprunt {
  materielId: string | number;
  emprunteurId: string | number;
  debutLe?: string;
  retourPrevuLe?: string;
  retourneLe?: string | null;
  statut?: string;
}

export async function creerEmprunt(
  dataSource: DataSource,
  options: OptionsEmprunt,
): Promise<Emprunt> {
  const depot = dataSource.getRepository(Emprunt);

  return depot.save(
    depot.create({
      materielId: String(options.materielId),
      emprunteurId: String(options.emprunteurId),
      debutLe: options.debutLe ?? '2026-01-10',
      retourPrevuLe: options.retourPrevuLe ?? '2026-01-17',
      retourneLe: options.retourneLe ?? null,
      statut: options.statut ?? 'en_attente',
    }),
  );
}
