import { GenerateurJeton, OCTETS_JETON } from './generateur-jeton.js';

describe('GenerateurJeton', () => {
  const generateur = new GenerateurJeton();

  it('crée des jetons aléatoires de 256 bits encodés en base64url', () => {
    const premier = generateur.creerJeton();
    const second = generateur.creerJeton();

    expect(premier).not.toBe(second);
    expect(premier).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(premier.length).toBe(Math.ceil((OCTETS_JETON * 4) / 3));
  });

  it('hache un jeton de façon stable, en SHA-256', () => {
    const jeton = 'jeton-de-test';
    const premier = generateur.hacherJeton(jeton);
    const second = generateur.hacherJeton(jeton);

    expect(premier).toBe(second);
    expect(premier).toMatch(/^[0-9a-f]{64}$/);
    expect(premier).not.toContain(jeton);
  });

  it('calcule une empreinte d’email stable et non réversible', () => {
    const empreinte = generateur.empreinteEmail('camille@exemple.test');

    expect(empreinte).toBe(
      generateur.empreinteEmail('camille@exemple.test'),
    );
    expect(empreinte).not.toBe(
      generateur.empreinteEmail('alex@exemple.test'),
    );
    expect(empreinte).toMatch(/^[0-9a-f]{64}$/);
  });
});
