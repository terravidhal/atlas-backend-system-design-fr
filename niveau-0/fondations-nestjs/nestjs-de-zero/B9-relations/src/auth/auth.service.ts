import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  DEPOT_UTILISATEUR,
  type DepotUtilisateur,
  type UtilisateurDetail,
  type UtilisateurVue,
} from '../utilisateurs/domain/depot-utilisateur.js';
import {
  HACHEUR_MOT_DE_PASSE,
  type HacheurMotDePasse,
} from '../utilisateurs/domain/hacheur-mot-de-passe.js';
import { normaliserEmail } from '../utilisateurs/utilisateurs.service.js';
import type { ConnexionDto } from './dto/connexion.dto.js';
import {
  DEPOT_SESSION,
  type DepotSession,
} from './domain/depot-session.js';
import {
  DEPOT_TENTATIVE_CONNEXION,
  type DepotTentativeConnexion,
} from './domain/depot-tentative-connexion.js';
import type { SessionActive } from './domain/session.js';
import { GenerateurJeton } from './infrastructure/generateur-jeton.js';

// Une session dure huit heures. C'est un choix de ce cours : assez long pour
// une journée de travail, assez court pour limiter l'impact d'un jeton volé.
export const DUREE_SESSION_MS = 8 * 60 * 60 * 1000;

// Fenêtre et seuil de la limitation des essais de connexion.
export const FENETRE_TENTATIVES_MS = 15 * 60 * 1000;
export const MAX_TENTATIVES = 5;

export interface ResultatConnexion {
  jeton: string;
  expireLe: Date;
  utilisateur: UtilisateurVue;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DEPOT_UTILISATEUR)
    private readonly utilisateurs: DepotUtilisateur,
    @Inject(HACHEUR_MOT_DE_PASSE)
    private readonly hacheur: HacheurMotDePasse,
    @Inject(DEPOT_SESSION)
    private readonly sessions: DepotSession,
    @Inject(DEPOT_TENTATIVE_CONNEXION)
    private readonly tentatives: DepotTentativeConnexion,
    private readonly generateur: GenerateurJeton,
  ) {}

  async connecter(dto: ConnexionDto): Promise<ResultatConnexion> {
    const email = normaliserEmail(dto.email);
    const cle = this.generateur.empreinteEmail(email);
    const depuis = new Date(Date.now() - FENETRE_TENTATIVES_MS);

    // On vérifie la limite avant de toucher à la base des comptes : une
    // attaque par force brute ne doit pas coûter un hachage Argon2id à chaque
    // essai au-delà du seuil.
    const echecs = await this.tentatives.compterEchecsRecents(cle, depuis);

    if (echecs >= MAX_TENTATIVES) {
      throw tropDeTentatives();
    }

    const utilisateur = await this.utilisateurs.trouverDetailParEmail(email);

    // Même quand l'email est inconnu, on dépense le temps d'une vérification.
    // Sans cela, un attaquant pourrait deviner l'existence d'un compte en
    // mesurant la durée de la réponse.
    const motDePasseValide = utilisateur
      ? await this.hacheur.verifier(utilisateur.motDePasseHash, dto.mot_de_passe)
      : await this.verifierSansCompte(dto.mot_de_passe);

    // Le même message part dans tous les cas : email inconnu, mot de passe
    // faux ou compte suspendu. Le client ne peut pas savoir lequel.
    if (
      !utilisateur ||
      !motDePasseValide ||
      utilisateur.statut !== 'actif'
    ) {
      await this.tentatives.enregistrerEchec(cle);
      throw identifiantsInvalides();
    }

    await this.tentatives.reinitialiser(cle);

    const jeton = this.generateur.creerJeton();
    const expireLe = new Date(Date.now() + DUREE_SESSION_MS);

    await this.sessions.creer({
      utilisateurId: utilisateur.id,
      jetonHash: this.generateur.hacherJeton(jeton),
      expireLe,
    });

    return {
      jeton,
      expireLe,
      utilisateur: versVuePublique(utilisateur),
    };
  }

  async deconnecter(jeton: string): Promise<void> {
    await this.sessions.supprimerParJetonHash(
      this.generateur.hacherJeton(jeton),
    );
  }

  async validerSession(jeton: string): Promise<SessionActive | null> {
    if (!jeton) {
      return null;
    }

    const jetonHash = this.generateur.hacherJeton(jeton);
    const session = await this.sessions.trouverParJetonHash(jetonHash);

    if (!session) {
      return null;
    }

    if (session.expireLe.getTime() <= Date.now()) {
      // Une session expirée est supprimée au passage : la table ne grossit pas
      // indéfiniment avec des lignes inutilisables.
      await this.sessions.supprimerParJetonHash(jetonHash);
      return null;
    }

    const utilisateur = await this.utilisateurs.trouverVueParId(
      session.utilisateurId,
    );

    if (!utilisateur || utilisateur.statut !== 'actif') {
      await this.sessions.supprimerParJetonHash(jetonHash);
      return null;
    }

    return { jeton, expireLe: session.expireLe, utilisateur };
  }

  private async verifierSansCompte(motDePasse: string): Promise<boolean> {
    await this.hacheur.verifierFactice(motDePasse);
    return false;
  }
}

// Ne renvoie que les champs publics. Le hash du mot de passe reste dans la
// couche interne et ne peut pas être recopié par erreur dans la réponse.
function versVuePublique(detail: UtilisateurDetail): UtilisateurVue {
  return {
    id: detail.id,
    email: detail.email,
    nom: detail.nom,
    role: detail.role,
    statut: detail.statut,
    creeLe: detail.creeLe,
  };
}

// Une seule forme d'erreur pour tous les échecs de connexion. Le texte ne
// dit jamais si l'email existe.
function identifiantsInvalides(): UnauthorizedException {
  return new UnauthorizedException({
    type: 'https://exemple.test/problem/identifiants-invalides',
    title: 'Identifiants invalides',
    status: 401,
    detail: 'Email ou mot de passe incorrect.',
    instance: '/sessions',
  });
}

function tropDeTentatives(): HttpException {
  const secondes = Math.ceil(FENETRE_TENTATIVES_MS / 1000);

  return new HttpException(
    {
      type: 'https://exemple.test/problem/trop-de-tentatives',
      title: 'Trop de tentatives',
      status: 429,
      detail: `Trop d'essais de connexion. Réessaie dans ${Math.ceil(
        secondes / 60,
      )} minutes.`,
      instance: '/sessions',
      retry_after_secondes: secondes,
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}
