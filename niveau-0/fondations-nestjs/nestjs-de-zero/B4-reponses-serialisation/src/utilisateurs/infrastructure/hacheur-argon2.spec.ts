import * as argon2 from 'argon2';
import { hacherMotDePasse, HacheurArgon2 } from './hacheur-argon2.js';

describe('HacheurArgon2', () => {
  it('produit un hash Argon2id différent du mot de passe', async () => {
    const motDePasse = 'un-mot-de-passe-de-12-caracteres';
    const hash = await new HacheurArgon2().hacher(motDePasse);

    expect(hash).not.toBe(motDePasse);
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('produit deux hash différents pour le même mot de passe (sel aléatoire)', async () => {
    const motDePasse = 'un-mot-de-passe-de-12-caracteres';
    const premier = await hacherMotDePasse(motDePasse);
    const second = await hacherMotDePasse(motDePasse);

    expect(premier).not.toBe(second);
  });

  it('le hash permet de vérifier le mot de passe avec argon2', async () => {
    const motDePasse = 'un-mot-de-passe-de-12-caracteres';
    const hash = await hacherMotDePasse(motDePasse);

    await expect(argon2.verify(hash, motDePasse)).resolves.toBe(true);
    await expect(argon2.verify(hash, 'mauvais-mot-de-passe')).resolves.toBe(
      false,
    );
  });
});
