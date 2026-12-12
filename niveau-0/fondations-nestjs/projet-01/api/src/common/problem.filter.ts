import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApplicationError } from './application-error.js';
import {
  ProblemBody,
  typeProbleme,
  titrePourStatut,
} from './problem.js';

interface ErreurAvecStatut {
  status?: number;
  statusCode?: number;
  code?: string;
  type?: string;
  message?: string;
  stack?: string;
}

const CODES_BASE_INDISPONIBLE = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '08007',
  '08P01',
  '53300',
  '57P01',
  '57P02',
  '57P03',
]);

@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const contexte = host.switchToHttp();
    const requete = contexte.getRequest<Request>();
    const reponse = contexte.getResponse<Response>();
    const problem = this.construireProblem(exception, requete);

    if (problem.status === 503) {
      reponse.setHeader('Retry-After', '5');
    }

    if (problem.status >= 500) {
      const erreur = exception as ErreurAvecStatut;
      this.logger.error(
        `${requete.method} ${requete.originalUrl} -> ${problem.status} ${problem.code ?? ''}`,
        erreur?.stack,
      );
    }

    reponse
      .status(problem.status)
      .type('application/problem+json')
      .json(problem);
  }

  private construireProblem(
    exception: unknown,
    requete: Request,
  ): ProblemBody {
    if (exception instanceof ApplicationError) {
      return {
        type: exception.options.type ?? typeProbleme(exception.code),
        title: exception.options.title ?? titrePourStatut(exception.status),
        status: exception.status,
        detail: exception.message,
        instance: requete.originalUrl,
        code: exception.code,
        ...(exception.options.errors
          ? { errors: exception.options.errors }
          : {}),
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const corps = exception.getResponse();
      const detail = this.detailDepuisCorps(corps, exception.message);
      const jsonInvalide =
        status === 400 &&
        /json|unexpected token|unexpected end|expected property name/i.test(
          detail,
        );
      const code = jsonInvalide
        ? 'JSON_INVALIDE'
        : this.codePourStatut(status);
      return {
        type: typeProbleme(code),
        title: titrePourStatut(status),
        status,
        detail: jsonInvalide
          ? 'Le corps de la requête n’est pas un JSON valide.'
          : detail,
        instance: requete.originalUrl,
        code,
      };
    }

    const erreur = exception as ErreurAvecStatut;
    const statutBrut = erreur?.status ?? erreur?.statusCode;
    const statut =
      typeof statutBrut === 'number' && statutBrut >= 400 && statutBrut <= 599
        ? statutBrut
        : 500;

    if (erreur?.type === 'entity.too.large' || statut === 413) {
      return {
        type: typeProbleme('CORPS_TROP_VOLUMINEUX'),
        title: titrePourStatut(413),
        status: 413,
        detail: 'Le corps de la requête dépasse la limite de 8 Ko.',
        instance: requete.originalUrl,
        code: 'CORPS_TROP_VOLUMINEUX',
      };
    }

    if (exception instanceof SyntaxError && statut === 400) {
      return {
        type: typeProbleme('JSON_INVALIDE'),
        title: titrePourStatut(400),
        status: 400,
        detail: 'Le corps de la requête n’est pas un JSON valide.',
        instance: requete.originalUrl,
        code: 'JSON_INVALIDE',
      };
    }

    if (this.estBaseIndisponible(erreur, statut)) {
      return {
        type: typeProbleme('BASE_INDISPONIBLE'),
        title: titrePourStatut(503),
        status: 503,
        detail:
          'La base de données ne répond pas. Réessayez dans quelques secondes.',
        instance: requete.originalUrl,
        code: 'BASE_INDISPONIBLE',
      };
    }

    if (erreur?.code === '23505') {
      return {
        type: typeProbleme('CONFLIT'),
        title: titrePourStatut(409),
        status: 409,
        detail: 'La ressource existe déjà.',
        instance: requete.originalUrl,
        code: 'CONFLIT',
      };
    }

    return {
      type: typeProbleme('ERREUR_INTERNE'),
      title: titrePourStatut(500),
      status: 500,
      detail: 'Une erreur inattendue est survenue.',
      instance: requete.originalUrl,
      code: 'ERREUR_INTERNE',
    };
  }

  private detailDepuisCorps(corps: string | object, secours: string): string {
    if (typeof corps === 'string') {
      return corps;
    }
    const message = (corps as { message?: string | string[] }).message;
    if (Array.isArray(message)) {
      return message.join(' ; ');
    }
    return message ?? secours;
  }

  private codePourStatut(status: number): string {
    switch (status) {
      case 400:
        return 'REQUETE_INVALIDE';
      case 404:
        return 'RESSOURCE_INTROUVABLE';
      case 409:
        return 'CONFLIT';
      case 410:
        return 'RESSOURCE_INDISPONIBLE';
      case 413:
        return 'CORPS_TROP_VOLUMINEUX';
      default:
        return status >= 500 ? 'ERREUR_INTERNE' : 'REQUETE_REFUSEE';
    }
  }

  private estBaseIndisponible(
    erreur: ErreurAvecStatut,
    statut: number,
  ): boolean {
    const code = erreur?.code;
    if (code && CODES_BASE_INDISPONIBLE.has(code)) {
      return true;
    }
    const message = erreur?.message ?? '';
    return (
      statut >= 500 &&
      /connect ECONNREFUSED|Connection terminated|database system is (starting up|shutting down)|timeout exceeded when trying to connect/i.test(
        message,
      )
    );
  }
}
