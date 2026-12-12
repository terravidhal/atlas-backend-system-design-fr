import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreerMaterielDto,
  CreerUtilisateurDto,
  PaginationDto,
} from './exemple.js';

async function analyser<T extends object>(
  classe: new () => T,
  corps: Record<string, unknown>,
): Promise<{ dto: T; messages: string[] }> {
  const dto = plainToInstance(classe, corps);
  const erreurs = await validate(dto);
  const messages = erreurs.flatMap((erreur) =>
    Object.values(erreur.constraints ?? {}),
  );

  return { dto, messages };
}

describe('DTO et class-validator', () => {
  it('normalise l’email et accepte un corps valide', async () => {
    const { dto, messages } = await analyser(CreerUtilisateurDto, {
      email: '  Camille@Exemple.TEST ',
      nom: '  toi  ',
      mot_de_passe: 'un-mot-de-passe-solide',
    });

    expect(messages).toEqual([]);
    expect(dto.email).toBe('camille@exemple.test');
    expect(dto.nom).toBe('toi');
  });

  it('refuse un email faux et un mot de passe trop court', async () => {
    const { messages } = await analyser(CreerUtilisateurDto, {
      email: 'pas-un-email',
      nom: 'toi',
      mot_de_passe: 'court',
    });

    expect(messages).toContain("L'email n'est pas valide.");
    expect(messages).toContain(
      'Le mot de passe doit contenir au moins 12 caractères.',
    );
  });

  it('accepte une description absente et la transforme en null si vide', async () => {
    const absent = await analyser(CreerMaterielDto, {
      nom: 'Scie',
      etat: 'bon',
    });
    const vide = await analyser(CreerMaterielDto, {
      nom: 'Scie',
      etat: 'bon',
      description: '   ',
    });

    expect(absent.messages).toEqual([]);
    expect(absent.dto.description).toBeUndefined();
    expect(vide.messages).toEqual([]);
    expect(vide.dto.description).toBeNull();
  });

  it('refuse des valeurs qui ne sont pas des chaînes', async () => {
    const { messages } = await analyser(CreerUtilisateurDto, {
      email: 42,
      nom: 42,
      mot_de_passe: 42,
    });

    expect(messages).toContain("L'email n'est pas valide.");
    expect(messages).toContain('Le nom est obligatoire.');
    expect(messages).toContain('Le mot de passe est obligatoire.');
  });

  it('refuse un état inconnu', async () => {
    const { messages } = await analyser(CreerMaterielDto, {
      nom: 'Scie',
      etat: 'casse',
    });

    expect(messages).toContain("L'état doit valoir neuf, bon ou use.");
  });

  it('convertit le texte de l’URL en nombre', async () => {
    const { dto, messages } = await analyser(PaginationDto, {
      page: '2',
      taille: '5',
    });

    expect(messages).toEqual([]);
    expect(dto.page).toBe(2);
    expect(dto.taille).toBe(5);
  });

  it('refuse une pagination hors bornes', async () => {
    const { messages } = await analyser(PaginationDto, {
      page: '0',
      taille: '51',
    });

    expect(messages).toContain('Le numéro de page doit être au moins 1.');
    expect(messages).toContain(
      'La taille de page ne doit pas dépasser 50.',
    );
  });
});
