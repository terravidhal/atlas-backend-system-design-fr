import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ConnexionDto } from './connexion.dto.js';

function construire(champs: Record<string, unknown>): ConnexionDto {
  return plainToInstance(ConnexionDto, champs);
}

describe('ConnexionDto', () => {
  it('normalise l’email sans toucher au mot de passe', async () => {
    const dto = construire({
      email: '  Camille@Exemple.Test ',
      mot_de_passe: ' Un mot de passe avec des espaces ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.email).toBe('camille@exemple.test');
    expect(dto.mot_de_passe).toBe(' Un mot de passe avec des espaces ');
  });

  it('refuse un email invalide', async () => {
    const dto = construire({
      email: 'pas-un-email',
      mot_de_passe: 'un-mot-de-passe',
    });

    const erreurs = await validate(dto);

    expect(erreurs.some((e) => e.property === 'email')).toBe(true);
  });

  it('refuse un mot de passe vide', async () => {
    const dto = construire({
      email: 'camille@exemple.test',
      mot_de_passe: '',
    });

    const erreurs = await validate(dto);

    expect(erreurs.some((e) => e.property === 'mot_de_passe')).toBe(true);
  });
});
