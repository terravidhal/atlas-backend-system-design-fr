import { expectTypeOf } from 'vitest';
import {
  type UtilisateurStrict,
  emailOuRepli,
  estSupprime,
  lireMessage,
  trouverEmail,
} from './exemple.js';

const actif: UtilisateurStrict = {
  id: 1,
  email: 'camille@exemple.test',
  supprimeLe: null,
};

describe('mode strict', () => {
  it('traite explicitement un email absent', () => {
    expect(emailOuRepli(actif)).toBe('camille@exemple.test');
    expect(emailOuRepli({ id: 2, supprimeLe: null })).toBe('email inconnu');
  });

  it('traite explicitement une date de suppression', () => {
    expect(estSupprime(actif)).toBe(false);
    expect(estSupprime({ id: 2, supprimeLe: new Date() })).toBe(true);
  });

  it('vérifie une valeur unknown avant de l’utiliser', () => {
    expect(lireMessage(new Error('connexion refusée'))).toBe(
      'connexion refusée',
    );
    expect(lireMessage('texte brut')).toBe('texte brut');
    expect(lireMessage({ message: 'objet sans Error' })).toBe('Erreur inconnue');
    expectTypeOf(lireMessage).parameter(0).toBeUnknown();
  });

  it('renvoie null plutôt qu’une valeur inventée', () => {
    expect(trouverEmail([actif], 1)).toBe('camille@exemple.test');
    expect(trouverEmail([actif], 99)).toBeNull();
  });

  it('refuse les affectations interdites par strict', () => {
    // @ts-expect-error `null` n'est pas une chaîne sous strictNullChecks.
    const nomNull: string = null;
    // @ts-expect-error Un nombre n'est pas une chaîne sous strict.
    const nombreCommeTexte: string = 42;

    expect(nomNull).toBeNull();
    expect(nombreCommeTexte).toBe(42);
  });
});
