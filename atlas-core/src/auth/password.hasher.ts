import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HashingInstrumentation } from '../observability/hashing-instrumentation.service.js';
import type { Argon2Options } from './password.js';
import { hashPassword, verifyPassword } from './password.js';

// Injectable wrapper around the pure password functions. The options come from
// validated configuration, and a dummy hash is verified when an email does not
// exist so a failed login takes about the same time as a real one.
@Injectable()
export class PasswordHasher {
  private readonly options: Argon2Options;
  private dummyHash: Promise<string> | null = null;

  constructor(
    config: ConfigService,
    private readonly hashing: HashingInstrumentation,
  ) {
    this.options = {
      memoryKib: config.getOrThrow<number>('password.memoryKib'),
      timeCost: config.getOrThrow<number>('password.timeCost'),
      parallelism: config.getOrThrow<number>('password.parallelism'),
    };
  }

  hash(password: string): Promise<string> {
    const runner = this.hashing.runner;

    return runner
      ? hashPassword(password, this.options, runner)
      : hashPassword(password, this.options);
  }

  verify(password: string, encoded: string): Promise<boolean> {
    const runner = this.hashing.runner;

    return runner
      ? verifyPassword(password, encoded, runner)
      : verifyPassword(password, encoded);
  }

  // Burn the same Argon2 cost when the account does not exist, so a timing
  // difference does not reveal which emails are registered.
  async verifyAgainstDummy(password: string): Promise<void> {
    this.dummyHash ??= this.hash(randomBytes(16).toString('hex'));

    await this.verify(password, await this.dummyHash);
  }
}
