import { SanteController } from './sante.controller.js';

// Test unitaire : on teste le contrôleur seul, sans HTTP et sans Nest.
// C'est rapide, mais cela ne prouve pas que la route est bien branchée.
describe('SanteController', () => {
  it('retourne le statut ok', () => {
    const controleur = new SanteController();

    expect(controleur.verifier()).toEqual({ statut: 'ok' });
  });
});
