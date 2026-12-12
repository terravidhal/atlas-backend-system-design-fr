import type { DataSource, Repository } from 'typeorm';
import { Clic } from '../base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../base-de-donnees/entites/lien.entity.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { hacherMotDePasse } from '../utilisateurs/infrastructure/hacheur-argon2.js';

export interface ResultatSeed {
  utilisateurs: number;
  etiquettes: number;
  liens: number;
  clics: number;
}

// Mot de passe des comptes de démonstration, uniquement pour une base locale.
// Ce n'est pas un secret réel : la production ne lance jamais ce seed.
const MOT_DE_PASSE_DE_DEMONSTRATION = 'demonstration-locale-2026';

// Données de démonstration, volontairement neutres : aucun nom de ville ni de
// pays. Le mot de passe est haché par Argon2id au moment de l'insertion.
const UTILISATEURS = [
  {
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
  },
  {
    email: 'alex@exemple.test',
    nom: 'Alex',
    role: 'utilisateur',
    statut: 'actif',
  },
  {
    // Morgan sert d'administrateur de démonstration : il peut gérer les liens
    // de tous les comptes, ce qui permet de tester les refus et les
    // autorisations sans créer un compte spécial à la main.
    email: 'morgan@exemple.test',
    nom: 'Morgan',
    role: 'admin',
    statut: 'actif',
  },
] as const;

const ETIQUETTES = [
  { nom: 'equipe', slug: 'equipe' },
  { nom: 'documentation', slug: 'documentation' },
  { nom: 'produit', slug: 'produit' },
] as const;

// Le seed est idempotent : on cherche avant d'insérer. On peut donc le lancer
// plusieurs fois sans créer de doublons et sans vider une base existante.
export async function seedDonneesDeDemonstration(
  dataSource: DataSource,
): Promise<ResultatSeed> {
  const depotUtilisateurs = dataSource.getRepository(Utilisateur);
  const depotEtiquettes = dataSource.getRepository(Etiquette);
  const depotLiens = dataSource.getRepository(Lien);
  const depotClics = dataSource.getRepository(Clic);

  // Un seul hash est calculé pour les trois comptes de démonstration. Argon2id
  // génère un sel différent à chaque appel : en production, chaque compte
  // devrait avoir son propre hash, calculé lors de son inscription.
  const motDePasseHash = await hacherMotDePasse(
    MOT_DE_PASSE_DE_DEMONSTRATION,
  );

  const camille = await assurerUtilisateur(
    depotUtilisateurs,
    UTILISATEURS[0],
    motDePasseHash,
  );
  const alex = await assurerUtilisateur(
    depotUtilisateurs,
    UTILISATEURS[1],
    motDePasseHash,
  );
  await assurerUtilisateur(
    depotUtilisateurs,
    UTILISATEURS[2],
    motDePasseHash,
  );

  const equipe = await assurerEtiquette(depotEtiquettes, ETIQUETTES[0]);
  const documentation = await assurerEtiquette(
    depotEtiquettes,
    ETIQUETTES[1],
  );
  const produit = await assurerEtiquette(depotEtiquettes, ETIQUETTES[2]);

  const docs = await assurerLien(depotLiens, {
    proprietaireId: camille.id,
    code: 'docs2026',
    urlOriginale: 'https://docs.nestjs.com/',
    expireLe: null,
    supprimeLe: null,
    etiquettes: [documentation, equipe],
  });

  await assurerLien(depotLiens, {
    proprietaireId: camille.id,
    code: 'guide2026',
    urlOriginale: 'https://www.rfc-editor.org/rfc/rfc9457.html',
    expireLe: null,
    supprimeLe: null,
    etiquettes: [documentation],
  });

  await assurerLien(depotLiens, {
    proprietaireId: alex.id,
    code: 'produit1',
    urlOriginale: 'https://example.com/produit',
    expireLe: null,
    supprimeLe: null,
    etiquettes: [produit],
  });

  await assurerLien(depotLiens, {
    proprietaireId: alex.id,
    code: 'expire01',
    urlOriginale: 'https://example.com/ancien',
    // La date de création doit précéder l'expiration : la contrainte SQL
    // `expire_le > cree_le` le vérifie. On fixe donc les deux dates.
    creeLe: new Date('2025-12-01T00:00:00Z'),
    expireLe: new Date('2026-01-01T00:00:00Z'),
    supprimeLe: null,
    etiquettes: [produit],
  });

  // Trois clics de démonstration sur le premier lien, seulement à la première
  // exécution : le seed reste idempotent.
  const nombreClics = await depotClics.count({
    where: { lienId: docs.id },
  });

  if (nombreClics === 0) {
    await depotClics.save(
      depotClics.create([
        { lienId: docs.id },
        { lienId: docs.id },
        { lienId: docs.id },
      ]),
    );
  }

  return {
    utilisateurs: await depotUtilisateurs.count(),
    etiquettes: await depotEtiquettes.count(),
    liens: await depotLiens.count(),
    clics: await depotClics.count(),
  };
}

async function assurerUtilisateur(
  depot: Repository<Utilisateur>,
  donnees: (typeof UTILISATEURS)[number],
  motDePasseHash: string,
): Promise<Utilisateur> {
  const existant = await depot.findOneBy({ email: donnees.email });

  if (existant) {
    return existant;
  }

  return depot.save(depot.create({ ...donnees, motDePasseHash }));
}

async function assurerEtiquette(
  depot: Repository<Etiquette>,
  donnees: (typeof ETIQUETTES)[number],
): Promise<Etiquette> {
  const existante = await depot.findOneBy({ slug: donnees.slug });

  if (existante) {
    return existante;
  }

  return depot.save(depot.create(donnees));
}

interface DonneesLien {
  proprietaireId: string;
  code: string;
  urlOriginale: string;
  creeLe?: Date;
  expireLe: Date | null;
  supprimeLe: Date | null;
  etiquettes: Etiquette[];
}

async function assurerLien(
  depot: Repository<Lien>,
  donnees: DonneesLien,
): Promise<Lien> {
  const existant = await depot.findOne({
    where: { code: donnees.code },
    relations: { etiquettes: true },
  });

  if (existant) {
    // Une exécution précédente a pu créer le lien avant l'ajout des
    // étiquettes. On complète seulement ce qui manque, sans doublon.
    const manquantes = donnees.etiquettes.filter(
      (etiquette) =>
        !existant.etiquettes.some(
          (actuelle) => actuelle.id === etiquette.id,
        ),
    );

    if (manquantes.length > 0) {
      existant.etiquettes = [...existant.etiquettes, ...manquantes];

      return depot.save(existant);
    }

    return existant;
  }

  return depot.save(
    depot.create({
      proprietaireId: donnees.proprietaireId,
      code: donnees.code,
      urlOriginale: donnees.urlOriginale,
      expireLe: donnees.expireLe,
      supprimeLe: donnees.supprimeLe,
      ...(donnees.creeLe ? { creeLe: donnees.creeLe } : {}),
      etiquettes: donnees.etiquettes,
    }),
  );
}
