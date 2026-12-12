import type { Request } from 'express';
import type { UtilisateurVue } from '../../utilisateurs/domain/depot-utilisateur.js';

// Une session vérifiée et encore valide. La garde la pose sur la requête pour
// que les contrôleurs protégés n'aient pas à relire le cookie.
export interface SessionActive {
  jeton: string;
  expireLe: Date;
  utilisateur: UtilisateurVue;
}

// Requête HTTP enrichie par la garde. Le point d'interrogation rappelle que
// ce champ n'existe que sur une route protégée.
export interface RequeteAuthentifiee extends Request {
  sessionActive?: SessionActive;
}
