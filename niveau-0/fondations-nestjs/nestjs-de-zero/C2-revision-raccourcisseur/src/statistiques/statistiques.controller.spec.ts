import type { StatistiquesLiens } from './domain/depot-statistiques.js';
import { StatistiquesController } from './statistiques.controller.js';
import type { StatistiquesService } from './statistiques.service.js';

const STATISTIQUES: StatistiquesLiens = {
  total_liens: 4,
  total_liens_actifs: 3,
  total_clics: 12,
  total_etiquettes: 2,
  par_etiquette: [],
  clics_derniers_7_jours: 5,
};

describe('StatistiquesController', () => {
  it('renvoie les statistiques publiques', async () => {
    const service = {
      calculerLiens: vi.fn().mockResolvedValue(STATISTIQUES),
    };
    const controleur = new StatistiquesController(
      service as unknown as StatistiquesService,
    );

    await expect(controleur.liens()).resolves.toBe(STATISTIQUES);
  });
});
