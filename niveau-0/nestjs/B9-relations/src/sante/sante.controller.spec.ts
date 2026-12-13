import { SanteController } from './sante.controller.js';

describe('SanteController', () => {
  it('répond ok sans dépendance', () => {
    // Arrange
    const controller = new SanteController();

    // Act
    const resultat = controller.verifier();

    // Assert
    expect(resultat).toEqual({ statut: 'ok' });
  });
});
