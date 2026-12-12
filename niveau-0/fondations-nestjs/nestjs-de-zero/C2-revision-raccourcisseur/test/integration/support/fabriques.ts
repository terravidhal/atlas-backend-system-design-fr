import type { DataSource } from 'typeorm';
import { Clic } from '../../../src/base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../../../src/base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../../../src/base-de-donnees/entites/lien.entity.js';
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
  role?: 'utilisateur' | 'admin';
  statut?: 'actif' | 'suspendu';
}

// Fabrique de données : elle crée une ligne directement avec le vrai hash
// Argon2id. Elle sert à préparer un décor (un compte suspendu, un propriétaire
// de lien) sans repasser par la route d'inscription.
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
      role: options.role ?? 'utilisateur',
      statut: options.statut ?? 'actif',
    }),
  );
}

export interface OptionsEtiquette {
  nom?: string;
  slug?: string;
}

export async function creerEtiquette(
  dataSource: DataSource,
  options: OptionsEtiquette = {},
): Promise<Etiquette> {
  const depot = dataSource.getRepository(Etiquette);

  return depot.save(
    depot.create({
      nom: options.nom ?? 'equipe',
      slug: options.slug ?? 'equipe',
    }),
  );
}

export interface OptionsLien {
  proprietaireId: string | number;
  code?: string;
  urlOriginale?: string;
  expireLe?: Date | null;
  supprimeLe?: Date | null;
  creeLe?: Date;
  etiquettes?: Etiquette[];
}

export async function creerLien(
  dataSource: DataSource,
  options: OptionsLien,
): Promise<Lien> {
  const depot = dataSource.getRepository(Lien);

  // Le code dépend de l'option : on évite de générer un code aléatoire dans une
  // fabrique, car un test doit pouvoir retrouver la ligne qu'il a créée.
  const enregistre = await depot.save(
    depot.create({
      proprietaireId: String(options.proprietaireId),
      code: options.code ?? 'lien0001',
      urlOriginale: options.urlOriginale ?? 'https://example.com/',
      expireLe: options.expireLe ?? null,
      supprimeLe: options.supprimeLe ?? null,
      ...(options.creeLe ? { creeLe: options.creeLe } : {}),
      etiquettes: options.etiquettes ?? [],
    }),
  );

  // `@CreateDateColumn` remplit la date à l'insertion. Pour tester le tri, on
  // la corrige après coup : le test reste maître de l'ordre des données.
  if (options.creeLe) {
    await depot.update({ id: enregistre.id }, { creeLe: options.creeLe });
  }

  return depot.findOneOrFail({
    where: { id: enregistre.id },
    relations: { etiquettes: true },
  });
}

export interface OptionsClic {
  lienId: string;
  cliqueLe?: Date;
}

export async function creerClic(
  dataSource: DataSource,
  options: OptionsClic,
): Promise<Clic> {
  const depot = dataSource.getRepository(Clic);
  const enregistre = await depot.save(
    depot.create({ lienId: options.lienId }),
  );

  // Même raison que pour `creerLien` : la date de création est fixée par la
  // base, on la corrige quand le test a besoin d'un clic ancien.
  if (options.cliqueLe) {
    await depot.update(
      { id: enregistre.id },
      { cliqueLe: options.cliqueLe },
    );
  }

  return depot.findOneOrFail({ where: { id: enregistre.id } });
}
