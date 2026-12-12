import { Injectable } from '@nestjs/common';

// Step 1: one process must be able to leave the load balancer before it stops.
//
// Why this exists: `SIGTERM` used to close the HTTP server at once. Behind a
// load balancer that is a race: the balancer may still route a request to an
// instance whose socket is already closing, and that request is lost. This
// service holds the two pieces the shutdown sequence needs:
//
//   1. a one-way `draining` flag. `/health/ready` returns 503 as soon as it is
//      set, while `/health` (liveness) keeps returning 200. A balancer that
//      polls readiness therefore stops sending new traffic without restarting
//      the process.
//   2. a count of the business requests currently in flight, and a way to wait
//      until that count reaches zero. Probes and `/metrics` are not counted:
//      the balancer must still be able to read readiness during the drain.
//
// The service only tracks *correctness* state for shutdown. Sessions were
// already externalized (JWT + refresh tokens in PostgreSQL). The login gate and
// the slow rate limiter stay per process on purpose; see the local-limits note.
@Injectable()
export class LifecycleService {
  private draining = false;
  private inFlight = 0;
  private idleWaiters: Array<() => void> = [];

  get isDraining(): boolean {
    return this.draining;
  }

  get activeRequests(): number {
    return this.inFlight;
  }

  beginRequest(): void {
    this.inFlight += 1;
  }

  endRequest(): void {
    if (this.inFlight > 0) {
      this.inFlight -= 1;
    }

    if (this.inFlight === 0) {
      this.releaseIdleWaiters();
    }
  }

  // One way on purpose: an instance that announced it is leaving must not
  // silently come back in the middle of a shutdown.
  startDraining(): void {
    this.draining = true;
  }

  // Resolves `true` when the process became idle, `false` on timeout. The
  // caller decides what to log and when to close anyway; this method never
  // hides a request that was still running.
  async waitForIdle(timeoutMs: number): Promise<boolean> {
    if (this.inFlight === 0) {
      return true;
    }

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timer: NodeJS.Timeout;

      const finish = (becameIdle: boolean): void => {
        if (settled) {
          return;
        }

        settled = true;
        clearTimeout(timer);
        resolve(becameIdle);
      };

      timer = setTimeout(() => finish(false), timeoutMs);

      this.idleWaiters.push(() => finish(true));
    });
  }

  private releaseIdleWaiters(): void {
    if (this.idleWaiters.length === 0) {
      return;
    }

    const waiters = this.idleWaiters;
    this.idleWaiters = [];

    for (const waiter of waiters) {
      waiter();
    }
  }
}
