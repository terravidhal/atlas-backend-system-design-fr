import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Utilisateur } from '../base-de-donnees/entites/utilisateur.entity.js';
import { DEPOT_UTILISATEUR } from './domain/depot-utilisateur.js';
import { HACHEUR_MOT_DE_PASSE } from './domain/hacheur-mot-de-passe.js';
import { DepotUtilisateurTypeOrm } from './infrastructure/depot-utilisateur.typeorm.js';
import { HacheurArgon2 } from './infrastructure/hacheur-argon2.js';
import { UtilisateursController } from './utilisateurs.controller.js';
import { UtilisateursService } from './utilisateurs.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Utilisateur]),
    forwardRef(() => AuthModule),
  ],
  controllers: [UtilisateursController],
  providers: [
    UtilisateursService,
    // Le service dépend des contrats ; le module choisit les implémentations.
    { provide: DEPOT_UTILISATEUR, useClass: DepotUtilisateurTypeOrm },
    { provide: HACHEUR_MOT_DE_PASSE, useClass: HacheurArgon2 },
  ],
  // Les jetons sont exportés pour que le module d'authentification puisse
  // lire un compte et vérifier un mot de passe sans dupliquer les adaptateurs.
  exports: [UtilisateursService, DEPOT_UTILISATEUR, HACHEUR_MOT_DE_PASSE],
})
export class UtilisateursModule {}
