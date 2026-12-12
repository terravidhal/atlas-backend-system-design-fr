// Forme commune à toute liste paginée. Le client sait toujours où il en est :
// page courante, taille demandée, total disponible et nombre de pages.
export interface Pagination {
  page: number;
  taille: number;
  total: number;
  nombre_pages: number;
}

export interface ResultatPagine<T> {
  elements: T[];
  pagination: Pagination;
}
