import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { FiltreExceptionsHttp, type Probleme } from './filtre-exceptions-http.js';

interface ReponseCapturee {
  status: number;
  type: string;
  corps: Probleme | undefined;
}

interface HoteCapture {
  host: ArgumentsHost;
  capture: ReponseCapturee;
}

function creerHote(chemin = '/utilisateurs'): HoteCapture {
  const capture: ReponseCapturee = {
    status: 0,
    type: '',
    corps: undefined,
  };

  const reponse = {
    status(code: number) {
      capture.status = code;
      return this;
    },
    type(valeur: string) {
      capture.type = valeur;
      return this;
    },
    json(corps: Probleme) {
      capture.corps = corps;
      return this;
    },
  };

  const host = {
    switchToHttp: () => ({
      getResponse: () => reponse,
      getRequest: () => ({ originalUrl: chemin }),
    }),
  } as unknown as ArgumentsHost;

  return { host, capture };
}

describe('FiltreExceptionsHttp', () => {
  it('met une HttpException au format problem+json', () => {
    const { host, capture } = creerHote('/materiels/999');
    const filtre = new FiltreExceptionsHttp();

    filtre.catch(new HttpException('Ressource absente', 404), host);

    expect(capture.status).toBe(404);
    expect(capture.type).toBe('application/problem+json');
    expect(capture.corps).toEqual({
      type: 'about:blank',
      title: 'Ressource introuvable',
      status: 404,
      detail: 'Ressource absente',
      instance: '/materiels/999',
    });
  });

  it('garde le 409 détaillé fourni par le service', () => {
    const { host, capture } = creerHote('/utilisateurs');
    const filtre = new FiltreExceptionsHttp();
    const exception = new ConflictException({
      type: 'https://exemple.test/problem/email-deja-utilise',
      title: 'Email déjà utilisé',
      status: 409,
      detail: 'Un compte existe déjà avec cet email.',
      instance: '/utilisateurs',
    });

    filtre.catch(exception, host);

    expect(capture.status).toBe(409);
    expect(capture.corps).toMatchObject({
      type: 'https://exemple.test/problem/email-deja-utilise',
      title: 'Email déjà utilisé',
      detail: 'Un compte existe déjà avec cet email.',
    });
  });

  it('place les erreurs de validation dans `erreurs`', () => {
    const { host, capture } = creerHote('/utilisateurs');
    const filtre = new FiltreExceptionsHttp();
    const exception = new BadRequestException({
      message: ['email must be an email', 'nom should not be empty'],
      error: 'Bad Request',
      statusCode: 400,
    });

    filtre.catch(exception, host);

    expect(capture.status).toBe(400);
    expect(capture.corps?.title).toBe('Requête invalide');
    expect(capture.corps?.detail).toBe('Le corps de la requête est invalide.');
    expect(capture.corps?.erreurs).toEqual([
      'email must be an email',
      'nom should not be empty',
    ]);
  });

  it('cache le détail d’une erreur inconnue derrière un 500 neutre', () => {
    const { host, capture } = creerHote('/materiels');
    const filtre = new FiltreExceptionsHttp();
    const silence = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    filtre.catch(new Error('mot de passe interne à ne pas montrer'), host);

    silence.mockRestore();
    expect(capture.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(capture.corps?.detail).toBe('Une erreur inattendue est survenue.');
    expect(JSON.stringify(capture.corps)).not.toContain('mot de passe interne');
  });
});
