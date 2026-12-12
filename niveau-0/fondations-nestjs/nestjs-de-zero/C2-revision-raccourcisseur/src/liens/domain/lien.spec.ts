import { calculerStatut } from './lien.js';

const MAINTENANT = new Date('2026-12-07T10:00:00Z');

describe('calculerStatut', () => {
  it('renvoie ACTIF sans expiration ni suppression', () => {
    expect(
      calculerStatut({ expireLe: null, supprimeLe: null }, MAINTENANT),
    ).toBe('ACTIF');
  });

  it('renvoie ACTIF avant l’expiration', () => {
    expect(
      calculerStatut(
        { expireLe: new Date('2026-12-08T10:00:00Z'), supprimeLe: null },
        MAINTENANT,
      ),
    ).toBe('ACTIF');
  });

  it('renvoie EXPIRE à la date d’expiration', () => {
    expect(
      calculerStatut(
        { expireLe: new Date('2026-12-07T10:00:00Z'), supprimeLe: null },
        MAINTENANT,
      ),
    ).toBe('EXPIRE');
  });

  it('renvoie SUPPRIME prioritaire sur l’expiration', () => {
    expect(
      calculerStatut(
        {
          expireLe: new Date('2026-12-08T10:00:00Z'),
          supprimeLe: new Date('2026-12-07T09:00:00Z'),
        },
        MAINTENANT,
      ),
    ).toBe('SUPPRIME');
  });
});
