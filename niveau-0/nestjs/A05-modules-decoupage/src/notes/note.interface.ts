// Le modèle métier d'une note.
// `etiquetteIds` contient les identifiants des étiquettes associées.
// On stocke des identifiants, pas les objets complets : les étiquettes
// appartiennent à un autre module, qui reste responsable de leur vie.
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  etiquetteIds: number[];
  creeLe: string;
  modifieLe: string;
}

// Données acceptées à l'entrée. Les étiquettes sont facultatives.
export interface DonneesNote {
  titre: string;
  contenu: string;
  etiquetteIds?: number[];
}
