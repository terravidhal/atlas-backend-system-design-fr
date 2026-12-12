// Le modèle métier de ce chapitre : une note du carnet.
// Les noms métier restent en français, comme dans le reste de la formation.
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  creeLe: string;
  modifieLe: string;
}

// Les données qu'un client a le droit d'envoyer pour créer ou remplacer une note.
// La validation de ces données reste dans les DTO du chapitre A3.
export interface DonneesNote {
  titre: string;
  contenu: string;
}
