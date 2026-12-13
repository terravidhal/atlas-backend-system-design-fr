import { ServiceUnavailableException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { SanteService } from './sante.service.js';

interface FausseBase {
  base: DataSource;
  query: ReturnType<typeof vi.fn>;
}

function creerBase(reponse: () => Promise<unknown>): FausseBase {
  const query = vi.fn(reponse);

  return {
    base: { query } as unknown as DataSource,
    query,
  };
}

describe('SanteService', () => {
  it('répond ok quand la base accepte SELECT 1', async () => {
    // Arrange
    const { base, query } = creerBase(() =>
      Promise.resolve([{ '?column?': 1 }]),
    );
    const service = new SanteService(base);

    // Act
    const etat = await service.verifierDisponibilite();

    // Assert
    expect(etat).toEqual({ statut: 'ok', base: 'ok' });
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('accepte aussi une erreur qui n’est pas un objet Error', async () => {
    // Arrange
    const { base } = creerBase(() => Promise.reject('delai depasse'));
    const service = new SanteService(base);

    // Act / Assert
    await expect(service.verifierDisponibilite()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('renvoie un problème 503 quand la base échoue', async () => {
    // Arrange
    const { base } = creerBase(() =>
      Promise.reject(new Error('connexion refusée')),
    );
    const service = new SanteService(base);

    // Act
    const erreur = await service.verifierDisponibilite().catch((e: unknown) => e);

    // Assert
    expect(erreur).toBeInstanceOf(ServiceUnavailableException);
    const probleme = (erreur as ServiceUnavailableException).getResponse();
    expect(probleme).toMatchObject({
      status: 503,
      title: 'Service indisponible',
      detail: 'La base de données ne répond pas pour le moment.',
    });
    // Le message technique du pilote ne doit pas sortir dans la réponse.
    expect(JSON.stringify(probleme)).not.toContain('connexion refusée');
  });
});
