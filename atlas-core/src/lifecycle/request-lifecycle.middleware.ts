import type { NextFunction, Request, Response } from 'express';
import { LifecycleService } from './lifecycle.service.js';

// Routes that must keep answering while the instance drains. The readiness
// probe is the whole point: the balancer reads it to remove this instance. The
// metrics endpoint must stay scannable so the shutdown is observable.
const UNTRACKED_PATHS = new Set(['/health', '/health/ready', '/metrics']);

// Counts business requests in flight. A `finish` and a `close` can both fire
// for one response; the boolean makes the decrement happen exactly once, so the
// drain cannot report idle while a request is still running.
export function requestLifecycle(lifecycle: LifecycleService) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const path = request.path || request.url.split('?')[0];

    if (UNTRACKED_PATHS.has(path)) {
      next();
      return;
    }

    lifecycle.beginRequest();

    let finished = false;
    const end = (): void => {
      if (finished) {
        return;
      }

      finished = true;
      lifecycle.endRequest();
    };

    response.on('finish', end);
    response.on('close', end);
    next();
  };
}
