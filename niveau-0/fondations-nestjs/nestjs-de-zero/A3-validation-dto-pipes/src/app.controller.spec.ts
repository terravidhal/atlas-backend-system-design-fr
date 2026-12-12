import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

// Test unitaire de l'exemple fourni par la CLI.
// On construit un petit module de test, sans démarrer de serveur HTTP.
describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('racine', () => {
    it('retourne "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
