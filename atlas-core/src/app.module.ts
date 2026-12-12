import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { configuration } from './config/configuration.js';
import { environmentFiles, validateEnvironment } from './config/environment.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { LifecycleModule } from './lifecycle/lifecycle.module.js';
import { ObservabilityModule } from './observability/observability.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';
import { WorkspacesModule } from './workspaces/workspaces.module.js';

// The application is a modular monolith: a small set of modules with clear
// boundaries, deployed as one process. Extracting a service would add network
// calls and distributed transactions before any measurement shows a need.
//
// Configuration is global, so every module can read ConfigService without
// importing ConfigModule. `validate` runs before start: a missing or invalid
// variable stops the application with a precise message.
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: environmentFiles(),
      validate: validateEnvironment,
      load: [configuration],
    }),
    DatabaseModule,
    UsersModule,
    AuthModule,
    WorkspacesModule,
    HealthModule,
    LifecycleModule,
    ObservabilityModule,
    TasksModule,
  ],
})
export class AppModule {}
