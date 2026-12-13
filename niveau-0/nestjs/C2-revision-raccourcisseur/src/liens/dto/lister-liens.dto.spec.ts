import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListerLiensDto } from './lister-liens.dto.js';

async function erreurs(donnees: Record<string, unknown>) {
  return validate(plainToInstance(ListerLiensDto, donnees), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('ListerLiensDto', () => {
  it('applique les valeurs par défaut', async () => {
    const dto = plainToInstance(ListerLiensDto, {});

    expect(dto.page).toBe(1);
    expect(dto.taille).toBe(10);
    expect(dto.tri).toBe('recent');
    await expect(erreurs({})).resolves.toHaveLength(0);
  });

  it('accepte les filtres valides', async () => {
    await expect(
      erreurs({
        page: 2,
        taille: 20,
        q: 'Docs',
        statut: 'actif',
        etiquette: 'equipe',
        tri: 'code',
      }),
    ).resolves.toHaveLength(0);
  });

  it('refuse une recherche trop courte', async () => {
    await expect(erreurs({ q: 'a' })).resolves.not.toHaveLength(0);
  });

  it('refuse un statut, un tri ou une étiquette inconnus', async () => {
    await expect(
      erreurs({ statut: 'inconnu' }),
    ).resolves.not.toHaveLength(0);
    await expect(
      erreurs({ tri: 'prix' }),
    ).resolves.not.toHaveLength(0);
    await expect(
      erreurs({ etiquette: 'Pas Bon!' }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une recherche qui n’est pas une chaîne', async () => {
    await expect(erreurs({ q: 123 })).resolves.not.toHaveLength(0);
  });

  it('refuse une pagination hors bornes', async () => {
    await expect(erreurs({ page: 0 })).resolves.not.toHaveLength(0);
    await expect(erreurs({ taille: 51 })).resolves.not.toHaveLength(0);
  });
});
