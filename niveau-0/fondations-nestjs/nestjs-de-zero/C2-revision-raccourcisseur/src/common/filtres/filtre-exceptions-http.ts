import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

// Une erreur HTTP a toujours la même forme, celle décrite par la RFC 9457
// « Problem Details for HTTP APIs ». Le client peut donc lire `title`,
// `detail` et `status` de la même façon pour toutes les routes.
export interface Probleme {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  erreurs?: string[];
  // Champ d'extension RFC 9457 : nombre de secondes avant de réessayer.
  retry_after_secondes?: number;
}

const TITRES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Requête invalide',
  [HttpStatus.UNAUTHORIZED]: 'Authentification requise',
  [HttpStatus.FORBIDDEN]: 'Accès refusé',
  [HttpStatus.NOT_FOUND]: 'Ressource introuvable',
  [HttpStatus.CONFLICT]: 'Conflit',
  [HttpStatus.GONE]: 'Ressource disparue',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'Corps de requête trop volumineux',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Trop de tentatives',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Données invalides',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Erreur interne du serveur',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Service indisponible',
};

// Le filtre attrape tout. Les `HttpException` gardent leur statut et leur
// message ; une erreur inconnue devient un 500 neutre, sans fuite de détail
// technique vers le client.
@Catch()
export class FiltreExceptionsHttp implements ExceptionFilter {
  private readonly journal = new Logger(FiltreExceptionsHttp.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const reponse = http.getResponse<Response>();
    const requete = http.getRequest<Request>();
    const chemin = requete.originalUrl ?? requete.url ?? '';

    const probleme = construireProbleme(exception, chemin);

    // Un 500 cache la cause réelle au client, mais on la garde dans les logs
    // du serveur pour pouvoir la corriger.
    if (probleme.status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.journal.error(
        'Erreur non gérée',
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    reponse
      .status(probleme.status)
      .type('application/problem+json')
      .json(probleme);
  }
}

export function construireProbleme(
  exception: unknown,
  chemin: string,
): Probleme {
  if (!(exception instanceof HttpException)) {
    return {
      type: 'about:blank',
      title: TITRES[HttpStatus.INTERNAL_SERVER_ERROR],
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: 'Une erreur inattendue est survenue.',
      instance: chemin,
    };
  }

  const status = exception.getStatus();
  const corps = exception.getResponse();
  const titreParDefaut = TITRES[status] ?? 'Erreur HTTP';

  // Une exception peut déjà fournir un problème complet, comme le 409 de B3.
  // On le conserve, en complétant seulement les champs manquants.
  if (typeof corps === 'object' && corps !== null) {
    const champs = corps as Record<string, unknown>;
    const messages = champs.message;

    // Le `ValidationPipe` renvoie un tableau de messages. On le place dans
    // `erreurs` et on garde un `detail` court, lisible par une personne.
    if (Array.isArray(messages)) {
      return {
        type: typeof champs.type === 'string' ? champs.type : 'about:blank',
        title: typeof champs.title === 'string' ? champs.title : titreParDefaut,
        status,
        detail:
          typeof champs.detail === 'string'
            ? champs.detail
            : 'Le corps de la requête est invalide.',
        instance:
          typeof champs.instance === 'string' ? champs.instance : chemin,
        erreurs: messages.map(String),
        ...champRetryAfter(champs),
      };
    }

    return {
      type: typeof champs.type === 'string' ? champs.type : 'about:blank',
      title: typeof champs.title === 'string' ? champs.title : titreParDefaut,
      status,
      detail:
        typeof champs.detail === 'string'
          ? champs.detail
          : typeof messages === 'string'
            ? messages
            : exception.message,
      instance: typeof champs.instance === 'string' ? champs.instance : chemin,
      ...champRetryAfter(champs),
    };
  }

  return {
    type: 'about:blank',
    title: titreParDefaut,
    status,
    detail: typeof corps === 'string' ? corps : exception.message,
    instance: chemin,
  };
}

// RFC 9457 autorise des champs d'extension. On garde le nombre de secondes
// fourni par le service de limitation, sans l'inventer.
function champRetryAfter(
  champs: Record<string, unknown>,
): { retry_after_secondes?: number } {
  return typeof champs.retry_after_secondes === 'number'
    ? { retry_after_secondes: champs.retry_after_secondes }
    : {};
}
