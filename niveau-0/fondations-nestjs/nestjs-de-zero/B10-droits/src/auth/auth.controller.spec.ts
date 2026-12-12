import type { Response } from 'express';
import type { Mock } from 'vitest';
import { AuthController } from './auth.controller.js';
import type { AuthService, ResultatConnexion } from './auth.service.js';
import type { ConnexionDto } from './dto/connexion.dto.js';
import type {
  RequeteAuthentifiee,
  SessionActive,
} from './domain/session.js';

interface ReponseFactice {
  cookie: Mock;
  clearCookie: Mock;
}

function creerReponse(): ReponseFactice {
  return {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  };
}

function creerAuth(resultat: ResultatConnexion): {
  auth: AuthService;
  connecter: Mock;
  deconnecter: Mock;
} {
  const connecter = vi.fn().mockResolvedValue(resultat);
  const deconnecter = vi.fn().mockResolvedValue(undefined);

  return {
    auth: { connecter, deconnecter } as unknown as AuthService,
    connecter,
    deconnecter,
  };
}

const EXPIRE_LE = new Date('2026-12-05T18:00:00Z');

const SESSION: SessionActive = {
  jeton: 'jeton-opaque',
  expireLe: EXPIRE_LE,
  utilisateur: {
    id: 1,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: new Date('2026-12-05T10:00:00Z'),
  },
};

function requeteAvecSession(): RequeteAuthentifiee {
  return { sessionActive: SESSION } as unknown as RequeteAuthentifiee;
}

function dto(): ConnexionDto {
  return {
    email: 'camille@exemple.test',
    mot_de_passe: 'un-mot-de-passe-solide-2026',
  } as ConnexionDto;
}

describe('AuthController', () => {
  it('pose le cookie HttpOnly et ne renvoie que l’identifiant et l’expiration', async () => {
    // Arrange
    const { auth, connecter } = creerAuth({
      jeton: 'jeton-opaque',
      expireLe: EXPIRE_LE,
      utilisateur: SESSION.utilisateur,
    });
    const reponse = creerReponse();
    const controller = new AuthController(auth);
    const corps = dto();

    // Act
    const resultat = await controller.connecter(
      corps,
      reponse as unknown as Response,
    );

    // Assert
    expect(connecter).toHaveBeenCalledWith(corps);
    expect(reponse.cookie).toHaveBeenCalledWith(
      'session',
      'jeton-opaque',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        expires: EXPIRE_LE,
      }),
    );
    expect(resultat).toEqual({
      utilisateur_id: 1,
      expire_le: '2026-12-05T18:00:00.000Z',
    });
    expect(JSON.stringify(resultat)).not.toContain('jeton-opaque');
  });

  it('renvoie la session courante sans jamais exposer le hash', () => {
    // Arrange
    const { auth } = creerAuth({
      jeton: 'jeton-opaque',
      expireLe: EXPIRE_LE,
      utilisateur: SESSION.utilisateur,
    });
    const controller = new AuthController(auth);
    const requete = {
      sessionActive: {
        ...SESSION,
        utilisateur: {
          ...SESSION.utilisateur,
          motDePasseHash: 'empreinte-qui-ne-doit-pas-sortir',
        },
      },
    } as unknown as RequeteAuthentifiee;

    // Act
    const resultat = controller.sessionCourante(requete);

    // Assert
    expect(resultat.utilisateur).toEqual({
      id: 1,
      email: 'camille@exemple.test',
      nom: 'Camille',
      role: 'utilisateur',
      statut: 'actif',
      cree_le: '2026-12-05T10:00:00.000Z',
    });
    expect(resultat.expire_le).toBe('2026-12-05T18:00:00.000Z');
    expect(JSON.stringify(resultat)).not.toContain(
      'empreinte-qui-ne-doit-pas-sortir',
    );
  });

  it('ferme la session côté serveur puis efface le cookie', async () => {
    // Arrange
    const { auth, deconnecter } = creerAuth({
      jeton: 'jeton-opaque',
      expireLe: EXPIRE_LE,
      utilisateur: SESSION.utilisateur,
    });
    const reponse = creerReponse();
    const controller = new AuthController(auth);

    // Act
    await controller.deconnecter(
      requeteAvecSession(),
      reponse as unknown as Response,
    );

    // Assert
    expect(deconnecter).toHaveBeenCalledWith('jeton-opaque');
    expect(reponse.clearCookie).toHaveBeenCalledWith(
      'session',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      }),
    );
    const options = reponse.clearCookie.mock.calls[0]?.[1] as
      | Record<string, unknown>
      | undefined;
    expect(options).not.toHaveProperty('expires');
  });

  it('échoue clairement si la garde n’a pas rempli la requête', () => {
    // Arrange
    const { auth } = creerAuth({
      jeton: 'jeton-opaque',
      expireLe: EXPIRE_LE,
      utilisateur: SESSION.utilisateur,
    });
    const controller = new AuthController(auth);
    const requete = {} as RequeteAuthentifiee;

    // Act / Assert
    expect(() => controller.sessionCourante(requete)).toThrow(/GardeSession/);
  });

  it('ne pose aucun cookie quand la connexion échoue', async () => {
    // Arrange
    const erreur = new Error('identifiants invalides');
    const connecter = vi.fn().mockRejectedValue(erreur);
    const auth = { connecter } as unknown as AuthService;
    const reponse = creerReponse();
    const controller = new AuthController(auth);

    // Act
    const resultat = await controller
      .connecter(dto(), reponse as unknown as Response)
      .catch((e: unknown) => e);

    // Assert
    expect(resultat).toBe(erreur);
    expect(reponse.cookie).not.toHaveBeenCalled();
  });
});
