import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ModifierMaterielDto } from './modifier-materiel.dto.js';

async function analyser(corps: Record<string, unknown>): Promise<{
  dto: ModifierMaterielDto;
  messages: string[];
}> {
  const dto = plainToInstance(ModifierMaterielDto, corps);
  const erreurs = await validate(dto);
  const messages = erreurs.flatMap((erreur) =>
    Object.values(erreur.constraints ?? {}),
  );

  return { dto, messages };
}

describe('ModifierMaterielDto', () => {
  it('accepte un corps partiel', async () => {
    const { dto, messages } = await analyser({ etat: 'neuf' });

    expect(messages).toEqual([]);
    expect(dto.etat).toBe('neuf');
    expect(dto.nom).toBeUndefined();
  });

  it('nettoie le nom et transforme une description vide en null', async () => {
    const { dto, messages } = await analyser({
      nom: '  Perceuse  ',
      description: '   ',
    });

    expect(messages).toEqual([]);
    expect(dto.nom).toBe('Perceuse');
    expect(dto.description).toBeNull();
  });

  it('refuse un nom vide et un état inconnu', async () => {
    const { messages } = await analyser({ nom: '   ', etat: 'cassé' });

    expect(messages).toContain('Le nom doit contenir entre 1 et 120 caractères.');
    expect(messages).toContain("L'état doit valoir neuf, bon ou use.");
  });

  it('refuse une description trop longue ou non textuelle', async () => {
    const tropLongue = await analyser({ description: 'a'.repeat(2001) });
    expect(tropLongue.messages).toContain(
      'La description ne doit pas dépasser 2000 caractères.',
    );

    const mauvaise = await analyser({ description: 42 });
    expect(mauvaise.messages).toContain(
      'La description doit être une chaîne.',
    );
  });

  it('laisse le service refuser un corps vide', async () => {
    const { messages } = await analyser({});

    expect(messages).toEqual([]);
  });
});
