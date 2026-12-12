import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PaginationDto } from './pagination.dto.js';

function construire(champs: Record<string, unknown>): PaginationDto {
  return plainToInstance(PaginationDto, champs);
}

describe('PaginationDto', () => {
  it('applique les valeurs par défaut', async () => {
    const dto = construire({});

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.taille).toBe(10);
  });

  it('convertit le texte de l’URL en nombre', async () => {
    const dto = construire({ page: '2', taille: '5' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.taille).toBe(5);
  });

  it('refuse une page inférieure à 1', async () => {
    const erreurs = await validate(construire({ page: '0' }));

    expect(erreurs.some((e) => e.property === 'page')).toBe(true);
  });

  it('refuse une taille de page supérieure à 50', async () => {
    const erreurs = await validate(construire({ taille: '51' }));

    expect(erreurs.some((e) => e.property === 'taille')).toBe(true);
  });

  it('refuse une valeur non entière', async () => {
    const erreurs = await validate(construire({ page: 'abc' }));

    expect(erreurs.some((e) => e.property === 'page')).toBe(true);
  });
});
