import { describe, expect, it } from 'vitest';
import { calculerStatut } from './lien.js';

const MAINTENANT = new Date('2026-11-29T12:00:00.000Z');

describe('statut d’un lien', () => {
  it('est ACTIF sans expiration ni suppression', () => {
    expect(
      calculerStatut({ expireLe: null, supprimeLe: null }, MAINTENANT),
    ).toBe('ACTIF');
  });

  it('est EXPIRE après la date d’expiration', () => {
    expect(
      calculerStatut(
        {
          expireLe: new Date('2026-11-29T11:00:00.000Z'),
          supprimeLe: null,
        },
        MAINTENANT,
      ),
    ).toBe('EXPIRE');
  });

  it('est SUPPRIME dès que supprime_le est rempli, même si expiré', () => {
    expect(
      calculerStatut(
        {
          expireLe: new Date('2026-11-28T11:00:00.000Z'),
          supprimeLe: new Date('2026-11-29T10:00:00.000Z'),
        },
        MAINTENANT,
      ),
    ).toBe('SUPPRIME');
  });
});
