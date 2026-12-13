import type { ExecutionContext } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import type { AuthService } from './auth.service.js';
import type { SessionActive } from './domain/session.js';
import { GardeSession } from './garde-session.js';

interface RequeteTest {
  headers: Record<string, string | undefined>;
  sessionActive?: SessionActive;
}

function contexte(requete: RequeteTest): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => requete,
    }),
  } as unknown as ExecutionContext;
}

function authAvec(
  validerSession: (jeton: string) => Promise<SessionActive | null>,
): AuthService {
  return { validerSession } as unknown as AuthService;
}

const session: SessionActive = {
  jeton: 'jeton-valide',
  expireLe: new Date('2026-12-05T18:00:00Z'),
  utilisateur: {
    id: 1,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'membre',
    statut: 'actif',
    creeLe: new Date('2026-12-05T10:00:00Z'),
  },
};

describe('GardeSession', () => {
  it('refuse une requête sans cookie de session', async () => {
    let appels = 0;
    const garde = new GardeSession(
      authAvec(async () => {
        appels += 1;
        return null;
      }),
    );

    await expect(
      garde.canActivate(contexte({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(appels).toBe(0);
  });

  it('refuse un cookie dont la session est inconnue', async () => {
    const garde = new GardeSession(authAvec(async () => null));

    await expect(
      garde.canActivate(
        contexte({ headers: { cookie: 'session=jeton-inconnu' } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('pose la session sur la requête quand le jeton est valide', async () => {
    const jetons: string[] = [];
    const garde = new GardeSession(
      authAvec(async (jeton) => {
        jetons.push(jeton);
        return session;
      }),
    );
    const requete: RequeteTest = {
      headers: { cookie: 'autre=1; session=jeton-valide' },
    };

    await expect(garde.canActivate(contexte(requete))).resolves.toBe(true);
    expect(jetons).toEqual(['jeton-valide']);
    expect(requete.sessionActive).toBe(session);
  });
});
