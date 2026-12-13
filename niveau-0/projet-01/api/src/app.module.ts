import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { LiensModule } from './liens/liens.module.js';

@Module({
  imports: [DatabaseModule, LiensModule],
})
export class AppModule {}
