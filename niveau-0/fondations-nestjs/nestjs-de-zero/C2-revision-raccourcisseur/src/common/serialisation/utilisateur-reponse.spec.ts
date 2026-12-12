import { instanceToPlain } from 'class-transformer';
import { UtilisateurReponse } from './utilisateur-reponse.js';

describe('UtilisateurReponse', () => {
  it('expose seulement les champs prévus et renomme cree_le', () => {
    const json = instanceToPlain(
      new UtilisateurReponse({
        id: 1,
        email: 'camille@exemple.test',
        nom: 'Camille',
        role: 'utilisateur',
        statut: 'actif',
        creeLe: '2026-12-07T10:00:00.000Z',
        motDePasseHash: '$argon2id$secret',
      }),
    );

    expect(json).toEqual({
      id: 1,
      email: 'camille@exemple.test',
      nom: 'Camille',
      role: 'utilisateur',
      statut: 'actif',
      cree_le: '2026-12-07T10:00:00.000Z',
    });
  });

  it('accepte un objet vide', () => {
    expect(instanceToPlain(new UtilisateurReponse())).toEqual({});
  });
});
