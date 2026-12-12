import type { DataSource } from 'typeorm';
import { SanteController } from './sante.controller.js';
import { SanteService } from './sante.service.js';

function creerControleur(): SanteController {
  const base = {
    query: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  } as unknown as DataSource;

  return new SanteController(new SanteService(base));
}

describe('SanteController', () => {
  it('répond ok sans dépendance sur la sonde de vie', () => {
    // Arrange
    const controller = creerControleur();

    // Act
    const resultat = controller.verifier();

    // Assert
    expect(resultat).toEqual({ statut: 'ok' });
  });

  it('délègue la sonde de disponibilité au service', async () => {
    // Arrange
    const controller = creerControleur();

    // Act
    const resultat = await controller.pret();

    // Assert
    expect(resultat).toEqual({ statut: 'ok', base: 'ok' });
  });
});
