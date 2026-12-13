import { Injectable } from '@nestjs/common';

// Un service contient du code réutilisable.
// Ici, la règle est triviale : renvoyer un texte fixe.
@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
