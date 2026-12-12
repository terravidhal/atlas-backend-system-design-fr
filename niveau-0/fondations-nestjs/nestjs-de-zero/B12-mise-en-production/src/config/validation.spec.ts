import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { ConnexionDto } from '../auth/dto/connexion.dto.js';
import { CreerUtilisateurDto } from '../utilisateurs/dto/creer-utilisateur.dto.js';
import { creerPipeValidation } from './validation.js';

// Le pipe est le même que celui de l'application : ces tests prouvent le
// comportement réel de `ValidationPipe`, pas une copie de sa configuration.
const CORPS: ArgumentMetadata = {
  type: 'body',
  metatype: ConnexionDto,
};

describe('creerPipeValidation', () => {
  it('transforme un corps valide en instance de DTO normalisée', async () => {
    // Arrange
    const pipe = creerPipeValidation();

    // Act
    const resultat = (await pipe.transform(
      {
        email: '  Camille@Exemple.Test ',
        mot_de_passe: ' Un mot de passe avec des espaces ',
      },
      CORPS,
    )) as ConnexionDto;

    // Assert
    expect(resultat).toBeInstanceOf(ConnexionDto);
    expect(resultat.email).toBe('camille@exemple.test');
    expect(resultat.mot_de_passe).toBe(' Un mot de passe avec des espaces ');
  });

  it('refuse un champ inconnu au lieu de le supprimer en silence', async () => {
    // Arrange
    const pipe = creerPipeValidation();

    // Act
    const erreur = await pipe
      .transform(
        {
          email: 'camille@exemple.test',
          mot_de_passe: 'un-mot-de-passe',
          administrateur: true,
        },
        CORPS,
      )
      .catch((e: unknown) => e);

    // Assert
    expect(erreur).toBeInstanceOf(BadRequestException);
    const corps = (erreur as BadRequestException).getResponse() as {
      message?: string[];
    };
    expect(corps.message?.join(' ')).toContain('administrateur');
  });

  it('refuse un email invalide avant d’appeler le service', async () => {
    // Arrange
    const pipe = creerPipeValidation();

    // Act
    const erreur = await pipe
      .transform(
        { email: 'pas-un-email', mot_de_passe: 'un-mot-de-passe' },
        CORPS,
      )
      .catch((e: unknown) => e);

    // Assert
    expect(erreur).toBeInstanceOf(BadRequestException);
    const corps = (erreur as BadRequestException).getResponse() as {
      message?: string[];
    };
    expect(corps.message).toContain("L'email n'est pas valide.");
  });

  it('applique la politique de mot de passe du DTO de création', async () => {
    // Arrange
    const pipe = creerPipeValidation();
    const creation: ArgumentMetadata = {
      type: 'body',
      metatype: CreerUtilisateurDto,
    };

    // Act
    const erreur = await pipe
      .transform(
        {
          email: 'camille@exemple.test',
          nom: 'Camille',
          mot_de_passe: 'trop-court',
        },
        creation,
      )
      .catch((e: unknown) => e);

    // Assert
    expect(erreur).toBeInstanceOf(BadRequestException);
    const corps = (erreur as BadRequestException).getResponse() as {
      message?: string[];
    };
    expect(corps.message).toContain(
      'Le mot de passe doit contenir au moins 12 caractères.',
    );
  });

  it('laisse passer un corps sans métatype de classe', async () => {
    // Arrange
    const pipe = creerPipeValidation();
    const sansClasse: ArgumentMetadata = { type: 'body' };

    // Act
    const resultat = await pipe.transform({ libre: true }, sansClasse);

    // Assert
    expect(resultat).toEqual({ libre: true });
  });
});
