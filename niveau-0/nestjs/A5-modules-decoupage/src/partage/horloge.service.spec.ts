import { HorlogeService } from './horloge.service.js';

// Test unitaire très simple d'un provider partagé.
// Il prouve que la valeur renvoyée est une date ISO valide.
describe('HorlogeService', () => {
  it('renvoie une date ISO 8601', () => {
    const horloge = new HorlogeService();
    const valeur = horloge.maintenant();

    expect(Number.isNaN(Date.parse(valeur))).toBe(false);
    expect(valeur).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });
});
