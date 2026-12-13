import type { SqlClient } from '../../database/sql-client.js';
import type { LienAvecStats, LienBase } from '../domain/lien.js';
import type {
  CreerLienData,
  LienRepository,
  ListerLiensParams,
  PageLiens,
} from '../domain/lien.repository.js';

interface LigneLien {
  id: string;
  code: string;
  url_originale: string;
  cree_le: Date | string;
  expire_le: Date | string | null;
  supprime_le: Date | string | null;
}

interface LigneLienStats extends LigneLien {
  total_clics: number | string | null;
  premier_clic_le: Date | string | null;
  dernier_clic_le: Date | string | null;
}

function enDate(valeur: Date | string): Date {
  return valeur instanceof Date ? valeur : new Date(valeur);
}

function enDateOuNull(valeur: Date | string | null): Date | null {
  return valeur === null ? null : enDate(valeur);
}

function versBase(ligne: LigneLien): LienBase {
  return {
    id: ligne.id,
    code: ligne.code,
    urlOriginale: ligne.url_originale,
    creeLe: enDate(ligne.cree_le),
    expireLe: enDateOuNull(ligne.expire_le),
    supprimeLe: enDateOuNull(ligne.supprime_le),
  };
}

function versStats(ligne: LigneLienStats): LienAvecStats {
  return {
    ...versBase(ligne),
    totalClics: Number(ligne.total_clics ?? 0),
    premierClicLe: enDateOuNull(ligne.premier_clic_le ?? null),
    dernierClicLe: enDateOuNull(ligne.dernier_clic_le ?? null),
  };
}

const CHAMPS_LIEN = `
  l.id,
  l.code,
  l.url_originale,
  l.cree_le,
  l.expire_le,
  l.supprime_le
`;

const STATS_LATERALES = `
  LEFT JOIN LATERAL (
    SELECT
      count(*) AS total_clics,
      min(c.clique_le) AS premier_clic_le,
      max(c.clique_le) AS dernier_clic_le
    FROM clics c
    WHERE c.lien_id = l.id
  ) s ON true
`;

export class PostgresLienRepository implements LienRepository {
  constructor(private readonly sql: SqlClient) {}

  async creer(data: CreerLienData): Promise<LienAvecStats> {
    const resultat = await this.sql.query<LigneLien>(
      `
        INSERT INTO liens (code, url_originale, expire_le)
        VALUES ($1, $2, $3)
        RETURNING id, code, url_originale, cree_le, expire_le, supprime_le
      `,
      [data.code, data.urlOriginale, data.expireLe],
    );

    const ligne = resultat.rows[0];
    if (!ligne) {
      throw new Error('La création du lien n’a rien renvoyé.');
    }

    return {
      ...versBase(ligne),
      totalClics: 0,
      premierClicLe: null,
      dernierClicLe: null,
    };
  }

  async trouverParCode(code: string): Promise<LienBase | null> {
    const resultat = await this.sql.query<LigneLien>(
      `
        SELECT id, code, url_originale, cree_le, expire_le, supprime_le
        FROM liens
        WHERE code = $1
      `,
      [code],
    );

    const ligne = resultat.rows[0];
    return ligne ? versBase(ligne) : null;
  }

  async trouverParId(id: string): Promise<LienAvecStats | null> {
    const resultat = await this.sql.query<LigneLienStats>(
      `
        SELECT ${CHAMPS_LIEN},
          COALESCE(s.total_clics, 0) AS total_clics,
          s.premier_clic_le,
          s.dernier_clic_le
        FROM liens l
        ${STATS_LATERALES}
        WHERE l.id = $1
      `,
      [id],
    );

    const ligne = resultat.rows[0];
    return ligne ? versStats(ligne) : null;
  }

  async lister(params: ListerLiensParams): Promise<PageLiens> {
    const offset = (params.page - 1) * params.limit;
    const ordre = params.sort === 'cree_le' ? 'ASC' : 'DESC';

    const [pages, total] = await Promise.all([
      this.sql.query<LigneLienStats>(
        `
          SELECT ${CHAMPS_LIEN},
            COALESCE(s.total_clics, 0) AS total_clics,
            s.premier_clic_le,
            s.dernier_clic_le
          FROM liens l
          ${STATS_LATERALES}
          WHERE ($3::text IS NULL OR l.code = $3)
          ORDER BY l.cree_le ${ordre}, l.id ${ordre}
          LIMIT $1 OFFSET $2
        `,
        [params.limit, offset, params.code],
      ),
      this.sql.query<{ total: number | string }>(
        `
          SELECT count(*) AS total
          FROM liens
          WHERE ($1::text IS NULL OR code = $1)
        `,
        [params.code],
      ),
    ]);

    return {
      items: pages.rows.map(versStats),
      total: Number(total.rows[0]?.total ?? 0),
    };
  }

  async desactiver(id: string): Promise<boolean> {
    const resultat = await this.sql.query<{ id: string }>(
      `
        UPDATE liens
        SET supprime_le = COALESCE(supprime_le, now())
        WHERE id = $1
        RETURNING id
      `,
      [id],
    );

    return resultat.rowCount > 0;
  }

  async enregistrerClic(lienId: string): Promise<void> {
    await this.sql.query('INSERT INTO clics (lien_id) VALUES ($1)', [lienId]);
  }
}

export function estViolationUnicite(erreur: unknown): boolean {
  const candidate = erreur as { code?: string; message?: string };
  return (
    candidate?.code === '23505' ||
    /duplicate key value violates unique constraint/i.test(
      candidate?.message ?? '',
    )
  );
}
