import type { DataSource, Repository } from 'typeorm';
import { Categorie } from '../base-de-donnees/entites/categorie.entity.js';
import { Emprunt } from '../base-de-donnees/entites/emprunt.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { hacherMotDePasse } from '../utilisateurs/infrastructure/hacheur-argon2.js';

export interface ResultatSeed {
  utilisateurs: number;
  categories: number;
  materiels: number;
  emprunts: number;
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
    // Morgan sert d'administrateur de démonstration : il peut gérer les
    // ressources de tous les comptes, ce qui permet de tester les refus et les
    // autorisations sans créer un compte spécial à la main.
    email: 'morgan@exemple.test',
    nom: 'Morgan',
    role: 'admin',
    statut: 'actif',
  },
] as const;

const CATEGORIES = [
  { nom: 'Outillage', slug: 'outillage' },
  { nom: 'Cuisine', slug: 'cuisine' },
  { nom: 'Jardin', slug: 'jardin' },
] as const;

// Le seed est idempotent : on cherche avant d'insérer. On peut donc le lancer
// plusieurs fois sans créer de doublons et sans vider une base existante.
export async function seedDonneesDeDemonstration(
  dataSource: DataSource,
): Promise<ResultatSeed> {
  const depotUtilisateurs = dataSource.getRepository(Utilisateur);
  const depotCategories = dataSource.getRepository(Categorie);
  const depotMateriels = dataSource.getRepository(Materiel);
  const depotEmprunts = dataSource.getRepository(Emprunt);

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

  const outillage = await assurerCategorie(depotCategories, CATEGORIES[0]);
  const cuisine = await assurerCategorie(depotCategories, CATEGORIES[1]);
  const jardin = await assurerCategorie(depotCategories, CATEGORIES[2]);

  const perceuse = await assurerMateriel(depotMateriels, {
    proprietaireId: camille.id,
    nom: 'Perceuse',
    etat: 'bon',
    description: 'Avec sa boîte et ses forets.',
    masqueLe: null,
    categories: [outillage],
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: camille.id,
    nom: 'Échelle',
    etat: 'bon',
    description: 'Échelle pliante de deux mètres.',
    masqueLe: null,
    categories: [outillage, jardin],
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: alex.id,
    nom: 'Machine à raclette',
    etat: 'neuf',
    description: 'Pour huit personnes.',
    masqueLe: null,
    categories: [cuisine],
  });

  await assurerMateriel(depotMateriels, {
    proprietaireId: alex.id,
    nom: 'Appareil à fondue',
    etat: 'use',
    description: 'Retiré du catalogue par la modération.',
    masqueLe: new Date('2026-12-01T10:00:00Z'),
    categories: [cuisine],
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
    categories: await depotCategories.count(),
    materiels: await depotMateriels.count(),
    emprunts: await depotEmprunts.count(),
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

async function assurerCategorie(
  depot: Repository<Categorie>,
  donnees: (typeof CATEGORIES)[number],
): Promise<Categorie> {
  const existante = await depot.findOneBy({ slug: donnees.slug });

  if (existante) {
    return existante;
  }

  return depot.save(depot.create(donnees));
}

interface DonneesMateriel {
  proprietaireId: string;
  nom: string;
  etat: string;
  description: string | null;
  masqueLe: Date | null;
  categories: Categorie[];
}

async function assurerMateriel(
  depot: Repository<Materiel>,
  donnees: DonneesMateriel,
): Promise<Materiel> {
  const existant = await depot.findOne({
    where: {
      proprietaireId: donnees.proprietaireId,
      nom: donnees.nom,
    },
    relations: { categories: true },
  });

  if (existant) {
    // Une exécution précédente a pu créer le matériel avant l'ajout des
    // catégories. On complète seulement ce qui manque, sans doublon.
    const manquantes = donnees.categories.filter(
      (categorie) =>
        !existant.categories.some((actuelle) => actuelle.id === categorie.id),
    );

    if (manquantes.length > 0) {
      existant.categories = [...existant.categories, ...manquantes];

      return depot.save(existant);
    }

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
