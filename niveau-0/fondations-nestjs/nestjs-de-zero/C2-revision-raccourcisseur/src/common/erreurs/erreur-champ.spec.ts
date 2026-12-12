import { erreurDeChamp } from './erreur-champ.js';

describe('erreurDeChamp', () => {
  it('inclut le champ fautif quand il est fourni', () => {
    const erreur = erreurDeChamp('valeur invalide', '#/code');

    expect(erreur.getResponse()).toMatchObject({
      title: 'Requête invalide',
      status: 400,
      detail: 'valeur invalide',
      message: ['#/code : valeur invalide'],
    });
  });

  it('reste valide sans nom de champ', () => {
    const erreur = erreurDeChamp('valeur invalide');

    expect(erreur.getResponse()).toMatchObject({
      title: 'Requête invalide',
      status: 400,
      detail: 'valeur invalide',
    });
    expect((erreur.getResponse() as { message?: unknown }).message).toBeUndefined();
  });
});
