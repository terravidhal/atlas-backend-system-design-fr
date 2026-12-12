import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ModifierLienDto } from './modifier-lien.dto.js';

async function erreurs(donnees: Record<string, unknown>) {
  return validate(plainToInstance(ModifierLienDto, donnees), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('ModifierLienDto', () => {
  it('accepte un corps vide : le service décide s’il est utile', async () => {
    await expect(erreurs({})).resolves.toHaveLength(0);
  });

  it('accepte les champs modifiables', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        expire_le: null,
        etiquettes: ['equipe'],
      }),
    ).resolves.toHaveLength(0);
  });

  it('refuse une URL vide', async () => {
    await expect(
      erreurs({ url_originale: '' }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une étiquette invalide', async () => {
    await expect(
      erreurs({ etiquettes: ['Pas Bon!'] }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse de modifier le code', async () => {
    await expect(
      erreurs({ code: 'nouveau1' }),
    ).resolves.not.toHaveLength(0);
  });
});
