import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreerUtilisateurDto } from './dto/creer-utilisateur.dto.js';
import {
  DEPOT_UTILISATEUR,
  type DepotUtilisateur,
  type UtilisateurDetail,
  type UtilisateurVue,
} from './domain/depot-utilisateur.js';
import {
  HACHEUR_MOT_DE_PASSE,
  type HacheurMotDePasse,
} from './domain/hacheur-mot-de-passe.js';

@Injectable()
export class UtilisateursService {
  constructor(
    @Inject(DEPOT_UTILISATEUR)
    private readonly depot: DepotUtilisateur,
    @Inject(HACHEUR_MOT_DE_PASSE)
    private readonly hacheur: HacheurMotDePasse,
  ) {}

  async creer(dto: CreerUtilisateurDto): Promise<UtilisateurVue> {
    const email = normaliserEmail(dto.email);

    // Première barrière : un message clair, sans attendre une erreur SQL.
    const existant = await this.depot.trouverParEmail(email);

    if (existant) {
      throw emailDejaUtilise();
    }

    // Le mot de passe en clair ne quitte jamais cette fonction : seule son
    // empreinte Argon2id est transmise au dépôt.
    const motDePasseHash = await this.hacheur.hacher(dto.mot_de_passe);

    try {
      return await this.depot.creer({
        email,
        nom: dto.nom.trim(),
        motDePasseHash,
      });
    } catch (erreur) {
      // Deuxième barrière : la contrainte UNIQUE protège même si deux requêtes
      // arrivent en même temps, entre la recherche et l'insertion.
      if (estDoublonEmail(erreur)) {
        throw emailDejaUtilise();
      }

      throw erreur;
    }
  }

  // Liste d'administration : seulement des vues publiques, jamais le hash.
  async lister(
    page: number,
    taille: number,
  ): Promise<{ elements: UtilisateurVue[]; total: number }> {
    return this.depot.lister(page, taille);
  }

  // Lecture interne d'un compte. La vue contient le hash : c'est le contrôleur
  // et la sérialisation qui garantissent qu'il ne sort jamais de l'API.
  async trouverProfil(id: number): Promise<UtilisateurDetail> {
    const utilisateur = await this.depot.trouverParId(id);

    if (!utilisateur) {
      throw new NotFoundException(
        `Aucun utilisateur avec l'identifiant ${id}.`,
      );
    }

    return utilisateur;
  }
}

// L'email est la clé d'identité du compte : on le compare sans espace autour
// et sans tenir compte des majuscules.
export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

function emailDejaUtilise(): ConflictException {
  return new ConflictException({
    type: 'https://exemple.test/problem/email-deja-utilise',
    title: 'Email déjà utilisé',
    status: 409,
    detail: 'Un compte existe déjà avec cet email.',
    instance: '/utilisateurs',
  });
}

// PostgreSQL signale une violation de contrainte d'unicité par le code
// `23505`. TypeORM peut placer l'information sur l'erreur elle-même ou sur
// `driverError` : on vérifie les deux.
function estDoublonEmail(erreur: unknown): boolean {
  if (typeof erreur !== 'object' || erreur === null) {
    return false;
  }

  const brute = erreur as {
    code?: string;
    constraint?: string;
    driverError?: { code?: string; constraint?: string };
  };
  const code = brute.code ?? brute.driverError?.code;
  const contrainte = brute.constraint ?? brute.driverError?.constraint;

  return code === '23505' && contrainte?.includes('email') === true;
}
