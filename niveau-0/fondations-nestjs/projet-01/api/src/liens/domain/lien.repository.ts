import type { LienAvecStats, LienBase } from './lien.js';

export const LIEN_REPOSITORY = Symbol('LIEN_REPOSITORY');

export interface CreerLienData {
  code: string;
  urlOriginale: string;
  expireLe: Date | null;
}

export type TriLiens = 'cree_le' | '-cree_le';

export interface ListerLiensParams {
  page: number;
  limit: number;
  sort: TriLiens;
  code: string | null;
}

export interface PageLiens {
  items: LienAvecStats[];
  total: number;
}

export interface LienRepository {
  creer(data: CreerLienData): Promise<LienAvecStats>;
  trouverParCode(code: string): Promise<LienBase | null>;
  trouverParId(id: string): Promise<LienAvecStats | null>;
  lister(params: ListerLiensParams): Promise<PageLiens>;
  desactiver(id: string): Promise<boolean>;
  enregistrerClic(lienId: string): Promise<void>;
}
