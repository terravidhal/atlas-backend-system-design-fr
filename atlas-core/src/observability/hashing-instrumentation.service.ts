import type {
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PasswordHashRunner } from './hashing-instrumentation.js';
import { HashingInstrument } from './hashing-instrumentation.js';
import { MetricsRegistry } from './metrics.js';

// Wires the N1-2a instrument. It is off by default: with
// `HASH_INSTRUMENTATION=false`, PasswordHasher never receives a runner, so the
// wrapper does not exist on the hot path and `/metrics` stays silent.
//
// The threadpool size is read before the process starts using it. Node reads
// `UV_THREADPOOL_SIZE` at startup, so this service only reports the value the
// process is actually using; a `.env` file cannot change it after boot.
const DEFAULT_THREADPOOL_SIZE = 4;

export function readThreadpoolSize(
  value: string | undefined = process.env.UV_THREADPOOL_SIZE,
): number {
  const parsed = Number.parseInt(value ?? '', 10);

  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }

  return DEFAULT_THREADPOOL_SIZE;
}

@Injectable()
export class HashingInstrumentation
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private instrument: HashingInstrument | null = null;
  private hashRunner: PasswordHashRunner | null = null;

  constructor(
    private readonly metrics: MetricsRegistry,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.get<boolean>('hashingInstrumentation.enabled', false)) {
      return;
    }

    const threadpoolSize = readThreadpoolSize();

    this.metrics.enablePasswordHashingInstrumentation(threadpoolSize);
    this.instrument = new HashingInstrument({
      sink: this.metrics,
      threadpoolSize,
    });
    this.hashRunner = (operation, task) =>
      this.instrument === null
        ? task()
        : this.instrument.run(operation, task);
  }

  onApplicationShutdown(): void {
    this.instrument = null;
    this.hashRunner = null;
    this.metrics.disablePasswordHashingInstrumentation();
  }

  // Read on every hash, so the wiring order at bootstrap does not matter.
  get runner(): PasswordHashRunner | null {
    return this.hashRunner;
  }
}
