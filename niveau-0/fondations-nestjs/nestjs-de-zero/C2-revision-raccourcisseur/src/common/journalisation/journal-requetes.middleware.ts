import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const journal = new Logger('HTTP');

// Journal d'accès minimal, écrit sur la sortie standard. On journalise la
// méthode, le chemin sans query string, le statut final et la durée. On ne
// journalise jamais le corps, les en-têtes ni les cookies : un journal ne doit
// pas devenir une fuite de données personnelles ou de jetons.
//
// Un middleware Express écoute `finish` : il voit le statut réellement envoyé,
// y compris quand le filtre d'erreurs a transformé une exception en 4xx/5xx.
export function journaliserRequetes() {
  return (requete: Request, reponse: Response, suite: NextFunction): void => {
    const debut = process.hrtime.bigint();

    reponse.on('finish', () => {
      const dureeMs = Number(process.hrtime.bigint() - debut) / 1_000_000;

      journal.log(
        `${requete.method} ${requete.path} ${reponse.statusCode} ${dureeMs.toFixed(1)} ms`,
      );
    });

    suite();
  };
}
