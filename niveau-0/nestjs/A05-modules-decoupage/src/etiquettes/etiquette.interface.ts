// Une étiquette sert à classer les notes.
// Le nom et la couleur sont modifiables ; les dates sont gérées par le service.
export interface Etiquette {
  id: number;
  nom: string;
  couleur: string;
  creeLe: string;
  modifieLe: string;
}

// Données acceptées à l'entrée. La couleur est facultative :
// le service choisit une valeur par défaut si le client l'omet.
export interface DonneesEtiquette {
  nom: string;
  couleur?: string;
}
