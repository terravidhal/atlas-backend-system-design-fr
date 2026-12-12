import { Module } from '@nestjs/common';
import { LiensController } from './liens.controller.js';
import { LiensService } from './liens.service.js';
import { RedirectController } from './redirect.controller.js';

@Module({
  controllers: [LiensController, RedirectController],
  providers: [LiensService],
  exports: [LiensService],
})
export class LiensModule {}
