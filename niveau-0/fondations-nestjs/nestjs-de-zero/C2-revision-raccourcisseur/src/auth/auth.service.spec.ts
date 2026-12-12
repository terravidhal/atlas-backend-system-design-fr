import { HttpException, UnauthorizedException } from '@nestjs/common';
import type { ConnexionDto } from './dto/connexion.dto.js';
import {
  MAX_TENTATIVES,
  AuthService,
  DUREE_SESSION_MS,
} from './auth.service.js';
import type {
  DepotSession,
  NouvelleSession,
  SessionEnregistree,
} from './domain/depot-session.js';
import type { DepotTentativeConnexion } from './domain/depot-tentative-connexion.js';
import { GenerateurJeton } from './infrastructure/generateur-jeton.js';
import type {
  DepotUtilisateur,
  UtilisateurDetail,
  UtilisateurVue,
} from '../utilisateurs/domain/depot-utilisateur.js';
import type { HacheurMotDePasse } from '../utilisateurs/domain/hacheur-mot-de-passe.js';

class DepotUtilisateurFake implements DepotUtilisateur {
  constructor(private readonly utilisateurs: UtilisateurDetail[]) {}

  async trouverParEmail(email: string): Promise<UtilisateurVue | null> {
    const detail = await this.trouverDetailParEmail(email);

    return detail ? versVue(detail) : null;
  }

  async trouverDetailParEmail(
    email: string,
  ): Promise<UtilisateurDetail | null> {
    return this.utilisateurs.find((u) => u.email === email) ?? null;
  }

  async trouverParId(id: number): Promise<UtilisateurDetail | null> {
    return this.utilisateurs.find((u) => u.id === id) ?? null;
  }

  async trouverVueParId(id: number): Promise<UtilisateurVue | null> {
    const detail = await this.trouverParId(id);

    return detail ? versVue(detail) : null;
  }

  async lister(
    page: number,
    taille: number,
  ): Promise<{ elements: UtilisateurVue[]; total: number }> {
    const debut = (page - 1) * taille;

    return {
      elements: this.utilisateurs
        .slice(debut, debut + taille)
        .map(versVue),
      total: this.utilisateurs.length,
    };
  }

  async creer(): Promise<UtilisateurVue> {
    throw new Error('Non utilisé dans ces tests.');
  }

  // Simule la suppression d'un compte entre l'ouverture et la validation
  // d'une session. La garde doit alors refuser la session.
  retirer(id: number): void {
    const index = this.utilisateurs.findIndex((u) => u.id === id);

    if (index !== -1) {
      this.utilisateurs.splice(index, 1);
    }
  }
}

class DepotSessionFake implements DepotSession {
  readonly sessions = new Map<string, SessionEnregistree>();
  private compteur = 0;

  async creer(donnees: NouvelleSession): Promise<void> {
    this.compteur += 1;
    this.sessions.set(donnees.jetonHash, {
      id: this.compteur,
      utilisateurId: donnees.utilisateurId,
      jetonHash: donnees.jetonHash,
      expireLe: donnees.expireLe,
    });
  }

  async trouverParJetonHash(
    jetonHash: string,
  ): Promise<SessionEnregistree | null> {
    return this.sessions.get(jetonHash) ?? null;
  }

  async supprimerParJetonHash(jetonHash: string): Promise<void> {
    this.sessions.delete(jetonHash);
  }
}

class DepotTentativeFake implements DepotTentativeConnexion {
  readonly echecs = new Map<string, Date[]>();

  async compterEchecsRecents(cleEmail: string, depuis: Date): Promise<number> {
    return (this.echecs.get(cleEmail) ?? []).filter(
      (date) => date.getTime() >= depuis.getTime(),
    ).length;
  }

  async enregistrerEchec(cleEmail: string): Promise<void> {
    const dates = this.echecs.get(cleEmail) ?? [];
    dates.push(new Date());
    this.echecs.set(cleEmail, dates);
  }

  async reinitialiser(cleEmail: string): Promise<void> {
    this.echecs.delete(cleEmail);
  }
}

class HacheurFactice implements HacheurMotDePasse {
  readonly verifications: string[] = [];
  readonly factices: string[] = [];

  async hacher(motDePasse: string): Promise<string> {
    return `hash:${motDePasse}`;
  }

  async verifier(empreinte: string, motDePasse: string): Promise<boolean> {
    this.verifications.push(motDePasse);
    return empreinte === `hash:${motDePasse}`;
  }

  async verifierFactice(motDePasse: string): Promise<void> {
    this.factices.push(motDePasse);
  }
}

const MOT_DE_PASSE = 'un-mot-de-passe-solide-2026';

function utilisateur(
  champs: Partial<UtilisateurDetail> = {},
): UtilisateurDetail {
  return {
    id: 1,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: new Date('2026-12-05T10:00:00Z'),
    motDePasseHash: `hash:${MOT_DE_PASSE}`,
    ...champs,
  };
}

function dto(champs: Partial<ConnexionDto> = {}): ConnexionDto {
  return {
    email: 'camille@exemple.test',
    mot_de_passe: MOT_DE_PASSE,
    ...champs,
  } as ConnexionDto;
}

function versVue(detail: UtilisateurDetail): UtilisateurVue {
  return {
    id: detail.id,
    email: detail.email,
    nom: detail.nom,
    role: detail.role,
    statut: detail.statut,
    creeLe: detail.creeLe,
  };
}

function creerService(
  options: {
    utilisateurs?: UtilisateurDetail[];
    hacheur?: HacheurFactice;
    sessions?: DepotSessionFake;
    tentatives?: DepotTentativeFake;
  } = {},
): {
  service: AuthService;
  depot: DepotUtilisateurFake;
  hacheur: HacheurFactice;
  sessions: DepotSessionFake;
  tentatives: DepotTentativeFake;
} {
  const hacheur = options.hacheur ?? new HacheurFactice();
  const sessions = options.sessions ?? new DepotSessionFake();
  const tentatives = options.tentatives ?? new DepotTentativeFake();
  const depot = new DepotUtilisateurFake(
    options.utilisateurs ?? [utilisateur()],
  );

  return {
    service: new AuthService(
      depot,
      hacheur,
      sessions,
      tentatives,
      new GenerateurJeton(),
    ),
    depot,
    hacheur,
    sessions,
    tentatives,
  };
}

describe('AuthService', () => {
  it('connecte un compte actif et ouvre une session', async () => {
    const { service, sessions, tentatives } = creerService();

    const resultat = await service.connecter(
      dto({ email: '  Camille@Exemple.Test ' }),
    );

    expect(resultat.utilisateur).toMatchObject({
      id: 1,
      email: 'camille@exemple.test',
      nom: 'Camille',
    });
    expect(resultat.utilisateur).not.toHaveProperty('motDePasseHash');
    expect(resultat.expireLe.getTime()).toBeGreaterThan(
      Date.now() + DUREE_SESSION_MS - 5000,
    );
    expect(sessions.sessions.size).toBe(1);
    expect(sessions.sessions.has(resultat.jeton)).toBe(false);
    expect(tentatives.echecs.size).toBe(0);
  });

  it('refuse un mot de passe faux avec un message générique', async () => {
    const { service, tentatives } = creerService();

    const erreur = await service
      .connecter(dto({ mot_de_passe: 'mauvais-mot-de-passe' }))
      .catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(UnauthorizedException);
    expect((erreur as UnauthorizedException).getResponse()).toMatchObject({
      title: 'Identifiants invalides',
      detail: 'Email ou mot de passe incorrect.',
      status: 401,
    });
    expect(tentatives.echecs.size).toBe(1);
  });

  it('refuse un email inconnu avec le même message et vérifie un hash factice', async () => {
    const hacheur = new HacheurFactice();
    const { service, tentatives } = creerService({ hacheur });

    const erreur = await service
      .connecter(dto({ email: 'inconnu@exemple.test' }))
      .catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(UnauthorizedException);
    expect((erreur as UnauthorizedException).getResponse()).toMatchObject({
      title: 'Identifiants invalides',
      detail: 'Email ou mot de passe incorrect.',
    });
    expect(hacheur.factices).toEqual([MOT_DE_PASSE]);
    expect(tentatives.echecs.size).toBe(1);
  });

  it('refuse un compte suspendu sans révéler la raison', async () => {
    const { service } = creerService({
      utilisateurs: [utilisateur({ statut: 'suspendu' })],
    });

    await expect(service.connecter(dto())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('bloque après le seuil d’échecs et ne vérifie plus le mot de passe', async () => {
    const tentatives = new DepotTentativeFake();
    const hacheur = new HacheurFactice();
    const cle = new GenerateurJeton().empreinteEmail(
      'camille@exemple.test',
    );

    tentatives.echecs.set(
      cle,
      Array.from({ length: MAX_TENTATIVES }, () => new Date()),
    );

    const { service } = creerService({ tentatives, hacheur });

    const erreur = await service.connecter(dto()).catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(HttpException);
    expect((erreur as HttpException).getStatus()).toBe(429);
    expect((erreur as HttpException).getResponse()).toMatchObject({
      title: 'Trop de tentatives',
      status: 429,
      retry_after_secondes: 900,
    });
    expect(hacheur.verifications).toHaveLength(0);
  });

  it('efface les échecs après une connexion réussie', async () => {
    const tentatives = new DepotTentativeFake();
    const cle = new GenerateurJeton().empreinteEmail(
      'camille@exemple.test',
    );

    tentatives.echecs.set(cle, [new Date()]);

    const { service } = creerService({ tentatives });

    await service.connecter(dto());

    expect(tentatives.echecs.size).toBe(0);
  });

  it('ferme la session à la déconnexion', async () => {
    const { service, sessions } = creerService();
    const resultat = await service.connecter(dto());

    await service.deconnecter(resultat.jeton);

    expect(sessions.sessions.size).toBe(0);
  });

  it('valide un jeton et renvoie l’utilisateur', async () => {
    const { service } = creerService();
    const resultat = await service.connecter(dto());

    const session = await service.validerSession(resultat.jeton);

    expect(session).toMatchObject({
      jeton: resultat.jeton,
      utilisateur: { id: 1, email: 'camille@exemple.test' },
    });
  });

  it('refuse un jeton absent', async () => {
    const { service } = creerService();

    await expect(service.validerSession('jeton-invente')).resolves.toBeNull();
  });

  it('supprime une session expirée', async () => {
    const { service, sessions } = creerService();
    const resultat = await service.connecter(dto());
    const enregistree = sessions.sessions.get(
      new GenerateurJeton().hacherJeton(resultat.jeton),
    );

    if (!enregistree) {
      throw new Error('La session aurait dû exister.');
    }

    enregistree.expireLe = new Date(Date.now() - 1000);

    await expect(service.validerSession(resultat.jeton)).resolves.toBeNull();
    expect(sessions.sessions.size).toBe(0);
  });

  it('refuse une session dont le compte est suspendu', async () => {
    const utilisateurSuspendu = utilisateur();
    const { service, sessions } = creerService({
      utilisateurs: [utilisateurSuspendu],
    });
    const resultat = await service.connecter(dto());

    utilisateurSuspendu.statut = 'suspendu';

    await expect(service.validerSession(resultat.jeton)).resolves.toBeNull();
    expect(sessions.sessions.size).toBe(0);
  });

  it('laisse passer le quatrième échec puis bloque le suivant', async () => {
    // Arrange : quatre échecs sont déjà enregistrés pour cet email.
    const tentatives = new DepotTentativeFake();
    const cle = new GenerateurJeton().empreinteEmail('camille@exemple.test');
    tentatives.echecs.set(
      cle,
      Array.from({ length: MAX_TENTATIVES - 1 }, () => new Date()),
    );
    const { service } = creerService({ tentatives });

    // Act : le quatrième essai est encore vérifié, puis compté.
    const quatrieme = await service
      .connecter(dto({ mot_de_passe: 'mauvais-mot-de-passe' }))
      .catch((e: unknown) => e);

    // Assert
    expect(quatrieme).toBeInstanceOf(UnauthorizedException);
    expect(tentatives.echecs.get(cle)).toHaveLength(MAX_TENTATIVES);

    // Act : le cinquième essai est refusé avant tout calcul de hash.
    const cinquieme = await service
      .connecter(dto({ mot_de_passe: 'mauvais-mot-de-passe' }))
      .catch((e: unknown) => e);

    // Assert
    expect(cinquieme).toBeInstanceOf(HttpException);
    expect((cinquieme as HttpException).getStatus()).toBe(429);
  });

  it('compte les échecs sur l’email normalisé, pas sur la casse saisie', async () => {
    // Arrange
    const tentatives = new DepotTentativeFake();
    const cle = new GenerateurJeton().empreinteEmail('camille@exemple.test');
    tentatives.echecs.set(
      cle,
      Array.from({ length: MAX_TENTATIVES }, () => new Date()),
    );
    const { service } = creerService({ tentatives });

    // Act
    const erreur = await service
      .connecter(dto({ email: '  Camille@Exemple.Test ' }))
      .catch((e: unknown) => e);

    // Assert
    expect(erreur).toBeInstanceOf(HttpException);
    expect((erreur as HttpException).getStatus()).toBe(429);
  });

  it('indique le nombre de secondes avant de réessayer', async () => {
    // Arrange
    const tentatives = new DepotTentativeFake();
    const cle = new GenerateurJeton().empreinteEmail('camille@exemple.test');
    tentatives.echecs.set(
      cle,
      Array.from({ length: MAX_TENTATIVES }, () => new Date()),
    );
    const { service } = creerService({ tentatives });

    // Act
    const erreur = await service.connecter(dto()).catch((e: unknown) => e);

    // Assert
    expect((erreur as HttpException).getResponse()).toMatchObject({
      detail: "Trop d'essais de connexion. Réessaie dans 15 minutes.",
      retry_after_secondes: 900,
    });
  });

  it('refuse un jeton vide sans interroger la base', async () => {
    // Arrange
    const { service, sessions } = creerService();

    // Act
    const session = await service.validerSession('');

    // Assert
    expect(session).toBeNull();
    expect(sessions.sessions.size).toBe(0);
  });

  it('stocke l’empreinte du jeton et jamais le jeton en clair', async () => {
    // Arrange
    const { service, sessions } = creerService();
    const generateur = new GenerateurJeton();

    // Act
    const resultat = await service.connecter(dto());

    // Assert
    expect(sessions.sessions.has(generateur.hacherJeton(resultat.jeton))).toBe(
      true,
    );
    expect(sessions.sessions.has(resultat.jeton)).toBe(false);
  });

  it('supprime une session dont le compte n’existe plus', async () => {
    // Arrange
    const { service, depot, sessions } = creerService();
    const resultat = await service.connecter(dto());
    depot.retirer(resultat.utilisateur.id);

    // Act
    const session = await service.validerSession(resultat.jeton);

    // Assert
    expect(session).toBeNull();
    expect(sessions.sessions.size).toBe(0);
  });

  it('déconnecte un jeton inconnu sans lever d’erreur', async () => {
    // Arrange
    const { service, sessions } = creerService();

    // Act
    const resultat = await service.deconnecter('jeton-inconnu');

    // Assert
    expect(resultat).toBeUndefined();
    expect(sessions.sessions.size).toBe(0);
  });
});
