import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type { DepotMateriel, MaterielVue } from '../domain/depot-materiel.js';
import { Materiel } from '../../base-de-donnees/entites/materiel.entity.js';

// Cette classe est l'adaptateur : elle traduit le contrat du domaine en
// requêtes TypeORM. Le service ne voit jamais `Repository<Materiel>`.
@Injectable()
export class DepotMaterielTypeOrm implements DepotMateriel {
  constructor(
    @InjectRepository(Materiel)
    private readonly depot: Repository<Materiel>,
  ) {}

  async listerVisibles(): Promise<MaterielVue[]> {
    const lignes = await this.depot.find({
      where: { masqueLe: IsNull() },
      order: { creeLe: 'DESC', id: 'DESC' },
    });

    return lignes.map(versVue);
  }

  async trouverVisibleParId(id: number): Promise<MaterielVue | null> {
    const ligne = await this.depot.findOne({
      where: { id: String(id), masqueLe: IsNull() },
    });

    return ligne ? versVue(ligne) : null;
  }
}

// PostgreSQL renvoie les bigint en texte. On convertit à la frontière de
// l'infrastructure pour que le reste du code manipule des nombres.
function versVue(ligne: Materiel): MaterielVue {
  return {
    id: Number(ligne.id),
    proprietaireId: Number(ligne.proprietaireId),
    nom: ligne.nom,
    etat: ligne.etat,
    description: ligne.description,
    creeLe: ligne.creeLe,
  };
}
