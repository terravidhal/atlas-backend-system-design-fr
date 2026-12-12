import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../database/entities/user.entity.js';
import { USER_REPOSITORY } from './domain/user-repository.js';
import { TypeOrmUserRepository } from './infrastructure/typeorm-user.repository.js';
import { UsersService } from './users.service.js';

// The users module owns the `users` table. Auth uses its service; no other
// module reads the table directly.
@Module({
  imports: [TypeOrmModule.forFeature([UserEntity])],
  providers: [
    UsersService,
    {
      provide: USER_REPOSITORY,
      useClass: TypeOrmUserRepository,
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
