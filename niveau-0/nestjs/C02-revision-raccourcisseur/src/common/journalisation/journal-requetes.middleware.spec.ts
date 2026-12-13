import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { journaliserRequetes } from './journal-requetes.middleware.js';

interface FauxServeur {
  requete: Request;
  reponse: Response;
  suite: NextFunction;
  terminer: () => void;
}

function creerFauxServeur(): FauxServeur {
  let surTermine: (() => void) | undefined;

  const requete = {
    method: 'GET',
    path: '/sante',
  } as unknown as Request;

  const reponse = {
    statusCode: 200,
    on: (evenement: string, rappel: () => void) => {
      if (evenement === 'finish') {
        surTermine = rappel;
      }
      return reponse;
    },
  } as unknown as Response;

  return {
    requete,
    reponse,
    suite: vi.fn() as unknown as NextFunction,
    terminer: () => surTermine?.(),
  };
}

describe('journaliserRequetes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('appelle la suite sans bloquer la requête', () => {
    // Arrange
    const journal = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const faux = creerFauxServeur();

    // Act
    journaliserRequetes()(faux.requete, faux.reponse, faux.suite);

    // Assert
    expect(faux.suite).toHaveBeenCalledOnce();
    expect(journal).not.toHaveBeenCalled();
  });

  it('écrit méthode, chemin, statut et durée à la fin', () => {
    // Arrange
    const journal = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const faux = creerFauxServeur();

    // Act
    journaliserRequetes()(faux.requete, faux.reponse, faux.suite);
    faux.reponse.statusCode = 204;
    faux.terminer();

    // Assert
    expect(journal).toHaveBeenCalledOnce();
    expect(journal.mock.calls[0]?.[0]).toMatch(
      /^GET \/sante 204 \d+\.\d ms$/,
    );
  });
});
