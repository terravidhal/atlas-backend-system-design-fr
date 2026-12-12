// Notion 4 — classes et injection de dépendances.
//
// Une classe existe à l'exécution. C'est pour cela que Nest peut l'utiliser
// comme jeton d'injection. Une interface, elle, disparaît : il faut alors un
// jeton explicite (`Symbol`) et `@Inject`. Extraits du chapitre A4.

import { Inject, Injectable, Module, NotFoundException } from '@nestjs/common';

// Chapitre A4, src/notes/note.interface.ts.
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  creeLe: string;
  modifieLe: string;
}

export interface DonneesNote {
  titre: string;
  contenu: string;
}

// Chapitre A4, src/notes/depot-notes.ts.
// Le `Symbol` est un jeton unique : deux modules peuvent écrire le même texte
// sans se marcher dessus.
export const DEPOT_NOTES = Symbol('DEPOT_NOTES');

export interface DepotNotes {
  lister(): Note[];
  trouver(id: number): Note | undefined;
  prochainId(): number;
  ajouter(note: Note): Note;
  enregistrer(note: Note): Note;
  supprimer(id: number): boolean;
}

// Chapitre A4, src/notes/depot-notes.memoire.ts.
// `implements` vérifie à la compilation que la classe respecte le contrat.
@Injectable()
export class DepotNotesMemoire implements DepotNotes {
  private readonly notes = new Map<number, Note>();
  private dernierId = 0;

  lister(): Note[] {
    return [...this.notes.values()];
  }

  trouver(id: number): Note | undefined {
    return this.notes.get(id);
  }

  prochainId(): number {
    this.dernierId += 1;
    return this.dernierId;
  }

  ajouter(note: Note): Note {
    this.notes.set(note.id, note);
    return note;
  }

  enregistrer(note: Note): Note {
    this.notes.set(note.id, note);
    return note;
  }

  supprimer(id: number): boolean {
    return this.notes.delete(id);
  }
}

// Chapitre A4, src/notes/notes.service.ts.
// Le paramètre `private readonly depot: DepotNotes` est une propriété de
// paramètre : TypeScript crée le champ et l'affecte automatiquement.
// `@Inject(DEPOT_NOTES)` est indispensable : le type `DepotNotes` est une
// interface, donc absent du JavaScript produit.
@Injectable()
export class NotesService {
  constructor(
    @Inject(DEPOT_NOTES)
    private readonly depot: DepotNotes,
  ) {}

  lister(): Note[] {
    return this.depot.lister();
  }

  trouver(id: number): Note {
    const note = this.depot.trouver(id);

    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = new Date().toISOString();

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      titre: donnees.titre,
      contenu: donnees.contenu,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  remplacer(id: number, donnees: DonneesNote): Note {
    const note = this.trouver(id);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.modifieLe = new Date().toISOString();

    return this.depot.enregistrer(note);
  }

  supprimer(id: number): void {
    if (!this.depot.supprimer(id)) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }
  }
}

// Chapitre A4, src/notes/notes.module.ts.
// `useClass` dit : quand quelqu'un demande le jeton `DEPOT_NOTES`, construis
// un `DepotNotesMemoire`. Le service ne connaît pas cette classe.
@Module({
  providers: [
    NotesService,
    {
      provide: DEPOT_NOTES,
      useClass: DepotNotesMemoire,
    },
  ],
})
export class NotesModule {}
