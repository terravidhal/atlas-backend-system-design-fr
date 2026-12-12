import * as argon2 from 'argon2';
import { hacherMotDePasse, HacheurArgon2 } from './hacheur-argon2.js';

const MOT_DE_PASSE = 'un-mot-de-passe-de-12-caracteres';

describe('HacheurArgon2', () => {
  it('produit un hash Argon2id différent du mot de passe', async () => {
    const hash = await new HacheurArgon2().hacher(MOT_DE_PASSE);

    expect(hash).not.toBe(MOT_DE_PASSE);
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('produit deux hash différents pour le même mot de passe (sel aléatoire)', async () => {
    const premier = await hacherMotDePasse(MOT_DE_PASSE);
    const second = await hacherMotDePasse(MOT_DE_PASSE);

    expect(premier).not.toBe(second);
  });

  it('le hash permet de vérifier le mot de passe avec argon2', async () => {
    const hash = await hacherMotDePasse(MOT_DE_PASSE);

    await expect(argon2.verify(hash, MOT_DE_PASSE)).resolves.toBe(true);
    await expect(argon2.verify(hash, 'mauvais-mot-de-passe')).resolves.toBe(
      false,
    );
  });

  it('vérifie un mot de passe par l’interface du hacheur', async () => {
    const hacheur = new HacheurArgon2();
    const hash = await hacheur.hacher(MOT_DE_PASSE);

    await expect(hacheur.verifier(hash, MOT_DE_PASSE)).resolves.toBe(true);
    await expect(hacheur.verifier(hash, 'mauvais-mot-de-passe')).resolves.toBe(
      false,
    );
  });

  it('traite une empreinte illisible comme un échec, pas comme une panne', async () => {
    const hacheur = new HacheurArgon2();

    await expect(
      hacheur.verifier('empreinte-invalide', MOT_DE_PASSE),
    ).resolves.toBe(false);
  });

  it('dépense du temps sur un hash factice sans échouer', async () => {
    const hacheur = new HacheurArgon2();

    // Le premier appel calcule l'empreinte factice, le second réutilise la
    // même valeur mise en cache : les deux doivent se terminer sans erreur.
    await expect(
      hacheur.verifierFactice(MOT_DE_PASSE),
    ).resolves.toBeUndefined();
    await expect(
      hacheur.verifierFactice('un-autre-mot-de-passe'),
    ).resolves.toBeUndefined();
  });
});
