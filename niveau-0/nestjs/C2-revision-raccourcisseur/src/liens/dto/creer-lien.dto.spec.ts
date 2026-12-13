import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreerLienDto } from './creer-lien.dto.js';

async function erreurs(donnees: Record<string, unknown>) {
  return validate(plainToInstance(CreerLienDto, donnees), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('CreerLienDto', () => {
  it('accepte un corps complet valide', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        code: 'monlien1',
        expire_le: '2027-01-01T00:00:00Z',
        etiquettes: ['equipe', 'docs'],
      }),
    ).resolves.toHaveLength(0);
  });

  it('accepte le minimum : une URL', async () => {
    await expect(
      erreurs({ url_originale: 'https://example.com/' }),
    ).resolves.toHaveLength(0);
  });

  it('refuse une URL absente ou vide', async () => {
    await expect(erreurs({})).resolves.not.toHaveLength(0);
    await expect(
      erreurs({ url_originale: '' }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une URL trop longue', async () => {
    await expect(
      erreurs({ url_originale: `https://example.com/${'a'.repeat(2048)}` }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse un code hors format', async () => {
    for (const code of ['abc', 'ABC', 'abc-def', '1234567890123']) {
      await expect(
        erreurs({ url_originale: 'https://example.com/', code }),
      ).resolves.not.toHaveLength(0);
    }
  });

  it('refuse plus de cinq étiquettes', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        etiquettes: ['a', 'b', 'c', 'd', 'e', 'f'],
      }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une étiquette invalide', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        etiquettes: ['Pas Bon!'],
      }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse des étiquettes qui ne sont pas un tableau', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        etiquettes: 'equipe',
      }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une étiquette qui n’est pas une chaîne', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        etiquettes: [123],
      }),
    ).resolves.not.toHaveLength(0);
  });

  it('refuse une propriété inconnue', async () => {
    await expect(
      erreurs({
        url_originale: 'https://example.com/',
        proprietaire_id: 2,
      }),
    ).resolves.not.toHaveLength(0);
  });
});
