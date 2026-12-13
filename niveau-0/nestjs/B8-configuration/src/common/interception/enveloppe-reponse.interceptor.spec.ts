import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';
import { EnveloppeReponseInterceptor } from './enveloppe-reponse.interceptor.js';

function contexte(
  url: string,
  method: string,
  originalUrl?: string,
): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ url, method, originalUrl }),
    }),
  } as unknown as ExecutionContext;
}

function suite(valeur: unknown): CallHandler {
  return { handle: () => of(valeur) };
}

describe('EnveloppeReponseInterceptor', () => {
  it('place le contenu dans donnees et ajoute les métadonnées', async () => {
    const interceptor = new EnveloppeReponseInterceptor();

    const resultat = await firstValueFrom(
      interceptor.intercept(contexte('/materiels', 'GET'), suite([{ id: 1 }])),
    );

    expect(resultat.donnees).toEqual([{ id: 1 }]);
    expect(resultat.meta.chemin).toBe('/materiels');
    expect(resultat.meta.methode).toBe('GET');
    expect(resultat.meta.horodatage).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });

  it('garde l’URL complète, paramètres compris', async () => {
    const interceptor = new EnveloppeReponseInterceptor();

    const resultat = await firstValueFrom(
      interceptor.intercept(
        contexte('/materiels?page=2', 'GET'),
        suite({ elements: [] }),
      ),
    );

    expect(resultat.meta.chemin).toBe('/materiels?page=2');
  });

  it('préfère l’URL d’origine quand un préfixe est monté', async () => {
    // Arrange
    const interceptor = new EnveloppeReponseInterceptor();

    // Act
    const resultat = await firstValueFrom(
      interceptor.intercept(
        contexte('/materiels', 'GET', '/api/materiels?page=2'),
        suite([]),
      ),
    );

    // Assert
    expect(resultat.meta.chemin).toBe('/api/materiels?page=2');
  });

  it('enveloppe aussi une valeur primitive sans la modifier', async () => {
    // Arrange
    const interceptor = new EnveloppeReponseInterceptor();

    // Act
    const resultat = await firstValueFrom(
      interceptor.intercept(contexte('/sante', 'GET'), suite('ok')),
    );

    // Assert
    expect(resultat.donnees).toBe('ok');
    expect(resultat.meta.methode).toBe('GET');
  });
});
