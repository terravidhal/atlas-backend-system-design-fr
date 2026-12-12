import type { StatistiquesMateriels } from './domain/depot-statistiques.js';
import { StatistiquesController } from './statistiques.controller.js';
import type { StatistiquesService } from './statistiques.service.js';

const STATISTIQUES: StatistiquesMateriels = {
  total_visibles: 1,
  total_categories: 1,
  par_etat: [{ etat: 'bon', total: 1 }],
  par_categorie: [
    { id: 1, nom: 'Outillage', slug: 'outillage', total: 1 },
  ],
  sans_categorie: 0,
  derniere_publication_le: '2026-12-06T10:00:00.000Z',
};

describe('StatistiquesController', () => {
  it('renvoie les statistiques calculées par le service', async () => {
    const calculerMateriels = vi.fn().mockResolvedValue(STATISTIQUES);
    const service = {
      calculerMateriels,
    } as unknown as StatistiquesService;
    const controller = new StatistiquesController(service);

    await expect(controller.materiels()).resolves.toEqual(STATISTIQUES);
    expect(calculerMateriels).toHaveBeenCalledTimes(1);
  });
});
