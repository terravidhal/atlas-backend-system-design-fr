import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreerUtilisateurDto } from './creer-utilisateur.dto.js';

function construire(champs: Record<string, unknown>): CreerUtilisateurDto {
  return plainToInstance(CreerUtilisateurDto, champs);
}

describe('CreerUtilisateurDto', () => {
  it('normalise l’email et le nom', async () => {
    const dto = construire({
      email: '  Camille@Exemple.Test ',
      nom: '  Camille  ',
      mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.email).toBe('camille@exemple.test');
    expect(dto.nom).toBe('Camille');
  });

  it('refuse un email invalide', async () => {
    const dto = construire({
      email: 'pas-un-email',
      nom: 'Camille',
      mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
    });

    const erreurs = await validate(dto);

    expect(erreurs.some((e) => e.property === 'email')).toBe(true);
  });

  it('refuse un mot de passe trop court', async () => {
    const dto = construire({
      email: 'camille@exemple.test',
      nom: 'Camille',
      mot_de_passe: 'trop-court',
    });

    const erreurs = await validate(dto);

    expect(erreurs.some((e) => e.property === 'mot_de_passe')).toBe(true);
  });

  it('refuse un nom fait uniquement d’espaces', async () => {
    const dto = construire({
      email: 'camille@exemple.test',
      nom: '   ',
      mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
    });

    const erreurs = await validate(dto);

    expect(erreurs.some((e) => e.property === 'nom')).toBe(true);
  });
});
