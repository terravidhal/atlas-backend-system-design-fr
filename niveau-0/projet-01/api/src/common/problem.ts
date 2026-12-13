export interface ProblemError {
  detail: string;
  pointer: string;
}

export interface ProblemBody {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  errors?: ProblemError[];
}

export function typeProbleme(code: string): string {
  const slug = code.toLowerCase().replaceAll('_', '-');
  return `https://sho.rt/problemes/${slug}`;
}

export function titrePourStatut(status: number): string {
  switch (status) {
    case 400:
      return 'Requête invalide';
    case 401:
      return 'Authentification requise';
    case 403:
      return 'Accès refusé';
    case 404:
      return 'Ressource absente';
    case 409:
      return 'Conflit d’état';
    case 410:
      return 'Ressource indisponible';
    case 413:
      return 'Corps de requête trop volumineux';
    case 415:
      return 'Type de média non supporté';
    case 422:
      return 'Entité non traitable';
    case 429:
      return 'Trop de requêtes';
    case 503:
      return 'Service indisponible';
    default:
      return status >= 500 ? 'Erreur interne' : 'Requête refusée';
  }
}
