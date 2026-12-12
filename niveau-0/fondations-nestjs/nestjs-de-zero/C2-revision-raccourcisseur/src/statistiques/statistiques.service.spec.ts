import type {
  DepotStatistiques,
  StatistiquesLiens,
} from './domain/depot-statistiques.js';
import { StatistiquesService } from './statistiques.service.js';

const STATISTIQUES: StatistiquesLiens = {
  total_liens: 4,
  total_liens_actifs: 3,
  total_clics: 12,
  total_etiquettes: 2,
  par_etiquette: [
    { id: 1, nom: 'equipe', slug: 'equipe', total_liens: 2 },
  ],
  clics_derniers_7_jours: 5,
};

describe('StatistiquesService', () => {
  it('délègue le calcul au dépôt', async () => {
    const depot = {
      calculerLiens: vi.fn().mockResolvedValue(STATISTIQUES),
    } as unknown as DepotStatistiques;
    const service = new StatistiquesService(depot);

    await expect(service.calculerLiens()).resolves.toBe(STATISTIQUES);
  });
});
