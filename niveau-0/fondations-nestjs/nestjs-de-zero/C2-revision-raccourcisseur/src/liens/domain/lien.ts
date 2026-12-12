export type StatutLien = 'ACTIF' | 'EXPIRE' | 'SUPPRIME';

export interface LienBase {
  expireLe: Date | null;
  supprimeLe: Date | null;
}

// Le statut n'est pas une colonne : il se calcule à la lecture. Une tâche de
// mise à jour oubliée ne peut donc pas laisser un lien expiré marqué actif.
export function calculerStatut(
  lien: LienBase,
  maintenant = new Date(),
): StatutLien {
  if (lien.supprimeLe !== null) {
    return 'SUPPRIME';
  }

  if (lien.expireLe !== null && lien.expireLe.getTime() <= maintenant.getTime()) {
    return 'EXPIRE';
  }

  return 'ACTIF';
}
