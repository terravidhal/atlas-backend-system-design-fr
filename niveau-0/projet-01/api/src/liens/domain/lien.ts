export type StatutLien = 'ACTIF' | 'EXPIRE' | 'SUPPRIME';

export interface LienBase {
  id: string;
  code: string;
  urlOriginale: string;
  creeLe: Date;
  expireLe: Date | null;
  supprimeLe: Date | null;
}

export interface LienStats {
  totalClics: number;
  premierClicLe: Date | null;
  dernierClicLe: Date | null;
}

export type LienAvecStats = LienBase & LienStats;

export function calculerStatut(
  lien: Pick<LienBase, 'expireLe' | 'supprimeLe'>,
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
