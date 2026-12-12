import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Utilisateur } from '../../base-de-donnees/entites/utilisateur.entity.js';
import type {
  DepotUtilisateur,
  NouvelUtilisateur,
  UtilisateurDetail,
  UtilisateurVue,
} from '../domain/depot-utilisateur.js';

// Adaptateur : il traduit le contrat du domaine en requêtes TypeORM.
// Le service ne voit ni `Repository<Utilisateur>` ni les colonnes SQL.
@Injectable()
export class DepotUtilisateurTypeOrm implements DepotUtilisateur {
  constructor(
    @InjectRepository(Utilisateur)
    private readonly depot: Repository<Utilisateur>,
  ) {}

  async trouverParEmail(email: string): Promise<UtilisateurVue | null> {
    const ligne = await this.depot.findOne({ where: { email } });

    return ligne ? versVue(ligne) : null;
  }

  async trouverDetailParEmail(
    email: string,
  ): Promise<UtilisateurDetail | null> {
    const ligne = await this.depot.findOne({ where: { email } });

    return ligne ? versDetail(ligne) : null;
  }

  async trouverParId(id: number): Promise<UtilisateurDetail | null> {
    const ligne = await this.depot.findOne({ where: { id: String(id) } });

    return ligne ? versDetail(ligne) : null;
  }

  async trouverVueParId(id: number): Promise<UtilisateurVue | null> {
    const ligne = await this.depot.findOne({ where: { id: String(id) } });

    return ligne ? versVue(ligne) : null;
  }

  async lister(
    page: number,
    taille: number,
  ): Promise<{ elements: UtilisateurVue[]; total: number }> {
    // Un tri stable par date puis par identifiant évite qu'une page change
    // d'ordre entre deux appels quand deux comptes ont la même date.
    const [lignes, total] = await this.depot.findAndCount({
      order: { creeLe: 'DESC', id: 'DESC' },
      skip: (page - 1) * taille,
      take: taille,
    });

    return { elements: lignes.map(versVue), total };
  }

  async creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue> {
    const ligne = this.depot.create({
      email: donnees.email,
      nom: donnees.nom,
      motDePasseHash: donnees.motDePasseHash,
    });
    const enregistree = await this.depot.save(ligne);

    return versVue(enregistree);
  }
}

// PostgreSQL renvoie les bigint en texte. On convertit à la frontière de
// l'infrastructure pour que le reste du code manipule des nombres.
function versVue(ligne: Utilisateur): UtilisateurVue {
  return {
    id: Number(ligne.id),
    email: ligne.email,
    nom: ligne.nom,
    role: ligne.role,
    statut: ligne.statut,
    creeLe: ligne.creeLe,
  };
}

function versDetail(ligne: Utilisateur): UtilisateurDetail {
  return {
    ...versVue(ligne),
    motDePasseHash: ligne.motDePasseHash,
  };
}
