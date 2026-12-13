import { instanceToPlain } from 'class-transformer';
import { UtilisateurReponse } from './utilisateur-reponse.js';

const HASH = '$argon2id$v=19$m=19456,t=2,p=1$sel$empreinte-secrete';

function construire(): UtilisateurReponse {
  return new UtilisateurReponse({
    id: 4,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: '2026-12-05T10:00:00.000Z',
    motDePasseHash: HASH,
  });
}

describe('UtilisateurReponse', () => {
  it('expose seulement les champs publics, au nom du contrat', () => {
    const json = instanceToPlain(construire());

    expect(json).toEqual({
      id: 4,
      email: 'camille@exemple.test',
      nom: 'Camille',
      role: 'utilisateur',
      statut: 'actif',
      cree_le: '2026-12-05T10:00:00.000Z',
    });
  });

  it('retire le hash même quand il est présent dans l’objet', () => {
    const json = instanceToPlain(construire());

    expect(json).not.toHaveProperty('motDePasseHash');
    expect(json).not.toHaveProperty('mot_de_passe_hash');
    expect(JSON.stringify(json)).not.toContain('empreinte-secrete');
  });

  it('retire un champ inconnu ajouté plus tard', () => {
    const reponse = construire() as UtilisateurReponse & {
      tokenInterne?: string;
    };
    reponse.tokenInterne = 'jeton-qui-ne-doit-pas-sortir';

    const json = instanceToPlain(reponse);

    expect(json).not.toHaveProperty('tokenInterne');
  });
});
