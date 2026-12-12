import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListerUtilisateursDto } from './lister-utilisateurs.dto.js';

async function analyser(corps: Record<string, unknown>): Promise<{
  dto: ListerUtilisateursDto;
  messages: string[];
}> {
  const dto = plainToInstance(ListerUtilisateursDto, corps);
  const erreurs = await validate(dto);
  const messages = erreurs.flatMap((erreur) =>
    Object.values(erreur.constraints ?? {}),
  );

  return { dto, messages };
}

describe('ListerUtilisateursDto', () => {
  it('applique les valeurs par défaut', async () => {
    const { dto, messages } = await analyser({});

    expect(messages).toEqual([]);
    expect(dto.page).toBe(1);
    expect(dto.taille).toBe(10);
  });

  it('convertit les valeurs de l’URL en nombres', async () => {
    const { dto, messages } = await analyser({ page: '2', taille: '25' });

    expect(messages).toEqual([]);
    expect(dto.page).toBe(2);
    expect(dto.taille).toBe(25);
  });

  it('refuse une pagination hors bornes', async () => {
    const { messages } = await analyser({ page: 0, taille: 51 });

    expect(messages).toContain('Le numéro de page doit être au moins 1.');
    expect(messages).toContain(
      'La taille de page ne doit pas dépasser 50.',
    );
  });

  it('refuse une valeur qui n’est pas un entier', async () => {
    const { messages } = await analyser({ page: 'abc', taille: 2.5 });

    expect(messages).toContain('Le numéro de page doit être un entier.');
    expect(messages).toContain('La taille de page doit être un entier.');
  });
});
