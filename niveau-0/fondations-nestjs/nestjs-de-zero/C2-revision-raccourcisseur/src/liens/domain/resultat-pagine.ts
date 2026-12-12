// Une page et son total. `nombre_pages` est calculé une fois par le service :
// le contrôleur ne refait pas l'arrondi et ne peut pas se tromper.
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
