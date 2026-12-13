// Base publique des liens courts. En production, elle viendrait d'une
// variable d'environnement (comme PUBLIC_SHORT_BASE_URL dans le projet 1).
// On la garde ici pour que le corrigé reste simple à lancer sans configuration
// supplémentaire ; le README explique comment la rendre configurable.
export const BASE_URL_COURTE = 'https://sho.rt';

export function construireUrlCourte(code: string): string {
  return `${BASE_URL_COURTE}/${code}`;
}
