import { ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { ApplicationError } from './application-error.js';
import type { ProblemError } from './problem.js';

function aplatir(
  erreurs: ValidationError[],
  prefixe = '',
): ProblemError[] {
  return erreurs.flatMap((erreur) => {
    const pointeur = `#/${prefixe}${erreur.property}`;
    const propres = Object.values(erreur.constraints ?? {}).map((detail) => ({
      detail,
      pointer: pointeur,
    }));
    const enfants = erreur.children?.length
      ? aplatir(erreur.children, `${prefixe}${erreur.property}/`)
      : [];
    return [...propres, ...enfants];
  });
}

export function creerValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: false,
    },
    exceptionFactory: (erreurs) =>
      new ApplicationError(
        400,
        'VALIDATION',
        'La requête contient des champs invalides.',
        {
          errors: aplatir(erreurs),
        },
      ),
  });
}
