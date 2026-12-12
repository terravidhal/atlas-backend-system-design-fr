import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RechercheMaterielsDto } from './04-dto-recherche.js';

async function analyser(corps: Record<string, unknown>): Promise<{
  dto: RechercheMaterielsDto;
  messages: string[];
}> {
  const dto = plainToInstance(RechercheMaterielsDto, corps);
  const erreurs = await validate(dto);
  const messages = erreurs.flatMap((erreur) =>
    Object.values(erreur.constraints ?? {}),
  );

  return { dto, messages };
}

describe('exercice 4 — DTO de recherche', () => {
  it('normalise la recherche et applique le tri par défaut', async () => {
    const { dto, messages } = await analyser({ q: '  Perceuse ', page: '2' });

    expect(messages).toEqual([]);
    expect(dto.q).toBe('perceuse');
    expect(dto.page).toBe(2);
    expect(dto.tri).toBe('recent');
  });

  it('refuse une recherche trop courte', async () => {
    const { messages } = await analyser({ q: 'a' });

    expect(messages).toContain(
      'La recherche doit contenir au moins 2 caractères.',
    );
  });

  it('refuse un état et un tri inconnus', async () => {
    const { messages } = await analyser({ etat: 'casse', tri: 'prix' });

    expect(messages).toContain("L'état doit valoir neuf, bon ou use.");
    expect(messages).toContain('Le tri doit valoir recent ou nom.');
  });

  it('refuse des valeurs qui ne sont pas des chaînes', async () => {
    const { messages } = await analyser({ q: 42, etat: 7, tri: false });

    expect(messages).toContain('La recherche doit être une chaîne.');
    expect(messages).toContain("L'état doit valoir neuf, bon ou use.");
    expect(messages).toContain('Le tri doit valoir recent ou nom.');
  });
});
