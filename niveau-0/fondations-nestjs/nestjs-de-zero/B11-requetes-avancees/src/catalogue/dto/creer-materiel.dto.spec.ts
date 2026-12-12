import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreerMaterielDto } from './creer-materiel.dto.js';

async function analyser(corps: Record<string, unknown>): Promise<{
  dto: CreerMaterielDto;
  messages: string[];
}> {
  const dto = plainToInstance(CreerMaterielDto, corps);
  const erreurs = await validate(dto);
  const messages = erreurs.flatMap((erreur) =>
    Object.values(erreur.constraints ?? {}),
  );

  return { dto, messages };
}

describe('CreerMaterielDto', () => {
  it('nettoie le nom et la description', async () => {
    const { dto, messages } = await analyser({
      nom: '  Scie  ',
      etat: 'bon',
      description: '  Une scie à main.  ',
    });

    expect(messages).toEqual([]);
    expect(dto.nom).toBe('Scie');
    expect(dto.description).toBe('Une scie à main.');
  });

  it('accepte une description absente ou vide', async () => {
    const absent = await analyser({ nom: 'Scie', etat: 'bon' });
    expect(absent.dto.description).toBeUndefined();
    expect(absent.messages).toEqual([]);

    const vide = await analyser({
      nom: 'Scie',
      etat: 'bon',
      description: '   ',
    });
    expect(vide.dto.description).toBeNull();
    expect(vide.messages).toEqual([]);
  });

  it('refuse un nom vide, un état inconnu et une description trop longue', async () => {
    const { messages } = await analyser({
      nom: '   ',
      etat: 'cassé',
      description: 'a'.repeat(2001),
    });

    expect(messages).toContain('Le nom doit contenir entre 1 et 120 caractères.');
    expect(messages).toContain("L'état doit valoir neuf, bon ou use.");
    expect(messages).toContain(
      'La description ne doit pas dépasser 2000 caractères.',
    );
  });

  it('refuse un nom et une description qui ne sont pas des chaînes', async () => {
    const { messages } = await analyser({
      nom: 42,
      etat: 'bon',
      description: 42,
    });

    expect(messages).toContain('Le nom est obligatoire.');
    expect(messages).toContain('La description doit être une chaîne.');
  });
});
