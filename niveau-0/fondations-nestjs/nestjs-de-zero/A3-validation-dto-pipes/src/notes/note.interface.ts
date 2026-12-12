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
// Au chapitre A3, cette forme sera remplacée par des DTO validés à l'exécution.
export interface DonneesNote {
  titre: string;
  contenu: string;
}
