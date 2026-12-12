import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { TaskEntity } from '../database/entities/task.entity.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { TASK_REPOSITORY } from './domain/task-repository.js';
import { TypeOrmTaskRepository } from './infrastructure/typeorm-task.repository.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

// The tasks module owns the `tasks` table. It imports AuthModule for the JWT
// guard and WorkspacesModule for the membership guard; it never reads the
// workspace tables itself.
@Module({
  imports: [
    TypeOrmModule.forFeature([TaskEntity]),
    AuthModule,
    WorkspacesModule,
  ],
  controllers: [TasksController],
  providers: [
    TasksService,
    {
      provide: TASK_REPOSITORY,
      useClass: TypeOrmTaskRepository,
    },
  ],
})
export class TasksModule {}
