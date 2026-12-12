import { StatistiquesService } from './statistiques.service.js';
import type {
  DepotStatistiques,
  StatistiquesMateriels,
} from './domain/depot-statistiques.js';

const STATISTIQUES: StatistiquesMateriels = {
  total_visibles: 3,
  total_categories: 2,
  par_etat: [
    { etat: 'bon', total: 2 },
    { etat: 'neuf', total: 1 },
  ],
  par_categorie: [
    { id: 1, nom: 'Cuisine', slug: 'cuisine', total: 1 },
    { id: 2, nom: 'Outillage', slug: 'outillage', total: 2 },
  ],
  sans_categorie: 0,
  derniere_publication_le: '2026-12-06T10:00:00.000Z',
};

describe('StatistiquesService', () => {
  it('renvoie les statistiques du dépôt', async () => {
    const calculerMateriels = vi.fn().mockResolvedValue(STATISTIQUES);
    const depot: DepotStatistiques = { calculerMateriels };
    const service = new StatistiquesService(depot);

    await expect(service.calculerMateriels()).resolves.toEqual(STATISTIQUES);
    expect(calculerMateriels).toHaveBeenCalledTimes(1);
  });
});
