import { Injectable, NotFoundException } from '@nestjs/common';
import type { DonneesNote, Note } from './note.interface.js';

// Ce service garde les notes en mémoire, dans un simple tableau.
// L'intérêt du chapitre est le transport HTTP : pas de base de données ici.
// Le chapitre A4 expliquera plus en détail l'injection de dépendances.
@Injectable()
export class NotesService {
  private readonly notes: Note[] = [];
  private prochainId = 1;

  // On renvoie une copie du tableau pour que l'appelant ne puisse pas
  // modifier la liste interne sans passer par le service.
  lister(): Note[] {
    return [...this.notes];
  }

  // Une note absente est une erreur attendue : le client demande une
  // ressource qui n'existe pas, donc l'API doit répondre 404.
  trouver(id: number): Note {
    const note = this.notes.find((candidate) => candidate.id === id);

    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = new Date().toISOString();

    const note: Note = {
      id: this.prochainId,
      titre: donnees.titre,
      contenu: donnees.contenu,
      creeLe: maintenant,
      modifieLe: maintenant,
    };

    this.prochainId += 1;
    this.notes.push(note);

    return note;
  }

  // `remplacer` correspond à PUT : le client envoie la nouvelle version
  // complète de la note. Le chapitre A3 ajoutera la validation du corps.
  remplacer(id: number, donnees: DonneesNote): Note {
    const note = this.trouver(id);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.modifieLe = new Date().toISOString();

    return note;
  }

  supprimer(id: number): void {
    const index = this.notes.findIndex((candidate) => candidate.id === id);

    if (index === -1) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    this.notes.splice(index, 1);
  }
}
