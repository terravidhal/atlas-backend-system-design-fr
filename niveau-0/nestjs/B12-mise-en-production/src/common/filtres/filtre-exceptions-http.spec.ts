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
  return creerHoteAvecRequete({ originalUrl: chemin });
}

function creerHoteAvecRequete(
  requete: Record<string, unknown>,
): HoteCapture {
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
      getRequest: () => requete,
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

  it('garde le champ d’extension retry_after_secondes pour un 429', () => {
    // Arrange
    const { host, capture } = creerHote('/sessions');
    const filtre = new FiltreExceptionsHttp();
    const exception = new HttpException(
      {
        title: 'Trop de tentatives',
        retry_after_secondes: 900,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.status).toBe(429);
    expect(capture.corps).toMatchObject({
      type: 'about:blank',
      title: 'Trop de tentatives',
      status: 429,
      retry_after_secondes: 900,
    });
  });

  it('donne un titre lisible au 503 d’une sonde de disponibilité', () => {
    // Arrange
    const { host, capture } = creerHote('/sante/pret');
    const filtre = new FiltreExceptionsHttp();
    const exception = new HttpException(
      { message: 'Base absente' },
      HttpStatus.SERVICE_UNAVAILABLE,
    );

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.status).toBe(503);
    expect(capture.corps).toMatchObject({
      title: 'Service indisponible',
      status: 503,
      instance: '/sante/pret',
    });
  });

  it('utilise un message texte comme détail', () => {
    // Arrange
    const { host, capture } = creerHote('/utilisateurs/999');
    const filtre = new FiltreExceptionsHttp();
    const exception = new HttpException(
      { message: 'Adresse inconnue' },
      HttpStatus.NOT_FOUND,
    );

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.corps).toEqual({
      type: 'about:blank',
      title: 'Ressource introuvable',
      status: 404,
      detail: 'Adresse inconnue',
      instance: '/utilisateurs/999',
    });
  });

  it('complète un problème partiel fourni par l’exception', () => {
    // Arrange
    const { host, capture } = creerHote('/utilisateurs');
    const filtre = new FiltreExceptionsHttp();
    const exception = new HttpException(
      {
        type: 'https://exemple.test/problem/partiel',
        title: 'Problème partiel',
        detail: 'Un détail déjà fourni.',
        instance: '/utilisateurs',
        retry_after_secondes: 30,
      },
      HttpStatus.BAD_REQUEST,
    );

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.corps).toEqual({
      type: 'https://exemple.test/problem/partiel',
      title: 'Problème partiel',
      status: 400,
      detail: 'Un détail déjà fourni.',
      instance: '/utilisateurs',
      retry_after_secondes: 30,
    });
  });

  it('complète un tableau de validation sans champs optionnels', () => {
    // Arrange
    const { host, capture } = creerHote('/utilisateurs');
    const filtre = new FiltreExceptionsHttp();
    const exception = new BadRequestException({
      message: ['a doit être valide', 'b est obligatoire'],
    });

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.corps).toEqual({
      type: 'about:blank',
      title: 'Requête invalide',
      status: 400,
      detail: 'Le corps de la requête est invalide.',
      instance: '/utilisateurs',
      erreurs: ['a doit être valide', 'b est obligatoire'],
    });
  });

  it('donne un titre générique à un statut sans libellé connu', () => {
    // Arrange
    const { host, capture } = creerHote('/theiere');
    const filtre = new FiltreExceptionsHttp();

    // Act
    filtre.catch(new HttpException('Je suis une théière', 418), host);

    // Assert
    expect(capture.corps).toEqual({
      type: 'about:blank',
      title: 'Erreur HTTP',
      status: 418,
      detail: 'Je suis une théière',
      instance: '/theiere',
    });
  });

  it('utilise l’URL simple quand originalUrl manque', () => {
    // Arrange
    const { host, capture } = creerHoteAvecRequete({
      url: '/sante',
      method: 'GET',
    });
    const filtre = new FiltreExceptionsHttp();

    // Act
    filtre.catch(new HttpException('Absent', 404), host);

    // Assert
    expect(capture.corps?.instance).toBe('/sante');
  });

  it('utilise une instance vide quand la requête n’a pas d’URL', () => {
    // Arrange
    const { host, capture } = creerHoteAvecRequete({ method: 'GET' });
    const filtre = new FiltreExceptionsHttp();

    // Act
    filtre.catch(new HttpException('Absent', 404), host);

    // Assert
    expect(capture.corps?.instance).toBe('');
  });

  it('journalise sans planter une erreur qui n’est pas un objet Error', () => {
    // Arrange
    const { host, capture } = creerHote('/materiels');
    const filtre = new FiltreExceptionsHttp();
    const silence = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    // Act
    filtre.catch('panne-textuelle', host);

    // Assert
    silence.mockRestore();
    expect(capture.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(capture.corps?.detail).toBe('Une erreur inattendue est survenue.');
  });

  it('respecte les champs déjà fournis avec un tableau de validation', () => {
    // Arrange
    const { host, capture } = creerHote('/sessions');
    const filtre = new FiltreExceptionsHttp();
    const exception = new BadRequestException({
      type: 'https://exemple.test/problem/corps-invalide',
      title: 'Données invalides',
      detail: 'Corrige les champs signalés.',
      instance: '/sessions',
      message: ["L'email n'est pas valide."],
      retry_after_secondes: 10,
    });

    // Act
    filtre.catch(exception, host);

    // Assert
    expect(capture.corps).toEqual({
      type: 'https://exemple.test/problem/corps-invalide',
      title: 'Données invalides',
      status: 400,
      detail: 'Corrige les champs signalés.',
      instance: '/sessions',
      erreurs: ["L'email n'est pas valide."],
      retry_after_secondes: 10,
    });
  });
});
