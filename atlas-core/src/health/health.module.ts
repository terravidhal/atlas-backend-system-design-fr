import { Module } from '@nestjs/common';
import { LifecycleModule } from '../lifecycle/lifecycle.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [LifecycleModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
