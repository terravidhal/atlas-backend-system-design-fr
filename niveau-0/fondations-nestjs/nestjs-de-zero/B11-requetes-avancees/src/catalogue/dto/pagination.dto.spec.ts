import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListerMaterielsDto } from './lister-materiels.dto.js';
import { PaginationDto } from './pagination.dto.js';

function construire(champs: Record<string, unknown>): PaginationDto {
  return plainToInstance(PaginationDto, champs);
}

function construireFiltre(
  champs: Record<string, unknown>,
): ListerMaterielsDto {
  return plainToInstance(ListerMaterielsDto, champs);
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

describe('ListerMaterielsDto', () => {
  it('accepte une catégorie absente', async () => {
    const dto = construireFiltre({});

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.categorie).toBeUndefined();
  });

  it('normalise le slug en minuscules sans espaces', async () => {
    const dto = construireFiltre({ categorie: '  Outillage ' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.categorie).toBe('outillage');
  });

  it('refuse une catégorie qui contient un caractère interdit', async () => {
    const erreurs = await validate(construireFiltre({ categorie: 'outillage!' }));

    expect(erreurs.some((e) => e.property === 'categorie')).toBe(true);
  });

  it('refuse une catégorie trop longue', async () => {
    const erreurs = await validate(
      construireFiltre({ categorie: 'a'.repeat(81) }),
    );

    expect(erreurs.some((e) => e.property === 'categorie')).toBe(true);
  });

  it('accepte une recherche absente', async () => {
    const dto = construireFiltre({});

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.q).toBeUndefined();
  });

  it('normalise la recherche en minuscules sans espaces', async () => {
    const dto = construireFiltre({ q: '  Perceuse  ' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.q).toBe('perceuse');
  });

  it('refuse une recherche trop courte', async () => {
    const erreurs = await validate(construireFiltre({ q: 'a' }));

    expect(erreurs.some((e) => e.property === 'q')).toBe(true);
  });

  it('refuse une recherche trop longue', async () => {
    const erreurs = await validate(
      construireFiltre({ q: 'a'.repeat(81) }),
    );

    expect(erreurs.some((e) => e.property === 'q')).toBe(true);
  });

  it('accepte un état valide et le normalise', async () => {
    const dto = construireFiltre({ etat: '  NEUF ' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.etat).toBe('neuf');
  });

  it('refuse un état inconnu', async () => {
    const erreurs = await validate(construireFiltre({ etat: 'casse' }));

    expect(erreurs.some((e) => e.property === 'etat')).toBe(true);
  });

  it('trie par défaut du plus récent au plus ancien', async () => {
    const dto = construireFiltre({});

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.tri).toBe('recent');
  });

  it('accepte un tri par nom', async () => {
    const dto = construireFiltre({ tri: '  NOM ' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.tri).toBe('nom');
  });

  it('refuse un tri inconnu', async () => {
    const erreurs = await validate(construireFiltre({ tri: 'prix' }));

    expect(erreurs.some((e) => e.property === 'tri')).toBe(true);
  });
});
