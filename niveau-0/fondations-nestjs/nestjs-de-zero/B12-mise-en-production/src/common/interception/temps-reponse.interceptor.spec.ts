import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of, throwError } from 'rxjs';
import { TempsReponseInterceptor } from './temps-reponse.interceptor.js';

function contexte(entetes: Record<string, string>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getResponse: () => ({
        setHeader: (nom: string, valeur: string) => {
          entetes[nom] = valeur;
        },
      }),
    }),
  } as unknown as ExecutionContext;
}

function suite(valeur: unknown): CallHandler {
  return { handle: () => of(valeur) };
}

describe('TempsReponseInterceptor', () => {
  it('ajoute un en-tête de durée et laisse le corps intact', async () => {
    const entetes: Record<string, string> = {};
    const interceptor = new TempsReponseInterceptor();

    const resultat = await firstValueFrom(
      interceptor.intercept(contexte(entetes), suite({ statut: 'ok' })),
    );

    expect(resultat).toEqual({ statut: 'ok' });
    expect(entetes['X-Reponse-Temps']).toMatch(/^\d+(\.\d+)? ms$/);
  });

  it('ne pose pas d’en-tête quand la suite échoue', async () => {
    // Arrange
    const entetes: Record<string, string> = {};
    const interceptor = new TempsReponseInterceptor();
    const suiteEnErreur: CallHandler = {
      handle: () => throwError(() => new Error('boum')),
    };

    // Act
    const resultat = await firstValueFrom(
      interceptor.intercept(contexte(entetes), suiteEnErreur),
    ).catch((e: unknown) => e);

    // Assert
    expect(resultat).toBeInstanceOf(Error);
    expect(entetes['X-Reponse-Temps']).toBeUndefined();
  });
});
