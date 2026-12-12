import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionUtilisateur } from '../base-de-donnees/entites/session-utilisateur.entity.js';
import { TentativeConnexion } from '../base-de-donnees/entites/tentative-connexion.entity.js';
import { UtilisateursModule } from '../utilisateurs/utilisateurs.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { DEPOT_SESSION } from './domain/depot-session.js';
import { DEPOT_TENTATIVE_CONNEXION } from './domain/depot-tentative-connexion.js';
import { GardeRoles } from './garde-roles.js';
import { GardeSession } from './garde-session.js';
import { DepotSessionTypeOrm } from './infrastructure/depot-session.typeorm.js';
import { DepotTentativeConnexionTypeOrm } from './infrastructure/depot-tentative-connexion.typeorm.js';
import { GenerateurJeton } from './infrastructure/generateur-jeton.js';

// Le module d'authentification dépend du module utilisateurs pour lire un
// compte et vérifier le mot de passe. Il réexporte la garde et le service
// pour que les chapitres suivants puissent protéger d'autres routes.
@Module({
  imports: [
    TypeOrmModule.forFeature([SessionUtilisateur, TentativeConnexion]),
    // `UtilisateursModule` a besoin des gardes exportées ici pour protéger sa
    // route d'administration. `forwardRef` casse le cycle entre les deux
    // modules sans dupliquer les providers.
    forwardRef(() => UtilisateursModule),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    GardeSession,
    GardeRoles,
    GenerateurJeton,
    { provide: DEPOT_SESSION, useClass: DepotSessionTypeOrm },
    {
      provide: DEPOT_TENTATIVE_CONNEXION,
      useClass: DepotTentativeConnexionTypeOrm,
    },
  ],
  exports: [AuthService, GardeSession, GardeRoles],
})
export class AuthModule {}
