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

// La garde garantit que le champ existe. Ce petit contrôle évite d'écrire un
// `!` partout et donne une erreur claire si le câblage change un jour.
export function sessionDe(requete: RequeteAuthentifiee): SessionActive {
  if (!requete.sessionActive) {
    throw new Error(
      'La garde GardeSession aurait dû remplir requete.sessionActive.',
    );
  }

  return requete.sessionActive;
}
