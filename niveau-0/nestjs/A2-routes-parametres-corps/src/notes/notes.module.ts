import { Module } from '@nestjs/common';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

// Le module « notes » regroupe le contrôleur HTTP et le service qui stocke
// les notes. Un module par sujet garde le code lisible quand l'application
// grandit (le chapitre A5 approfondira cette idée).
@Module({
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
