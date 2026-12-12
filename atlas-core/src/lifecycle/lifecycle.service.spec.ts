import { LifecycleService } from './lifecycle.service.js';

describe('LifecycleService', () => {
  it('starts ready and not draining', () => {
    const lifecycle = new LifecycleService();

    expect(lifecycle.isDraining).toBe(false);
    expect(lifecycle.activeRequests).toBe(0);
  });

  it('counts in-flight requests and ignores a double decrement', () => {
    const lifecycle = new LifecycleService();

    lifecycle.beginRequest();
    lifecycle.beginRequest();
    expect(lifecycle.activeRequests).toBe(2);

    lifecycle.endRequest();
    lifecycle.endRequest();
    lifecycle.endRequest();

    expect(lifecycle.activeRequests).toBe(0);
  });

  it('waits until the last in-flight request finishes', async () => {
    const lifecycle = new LifecycleService();
    lifecycle.beginRequest();
    lifecycle.beginRequest();

    const idle = lifecycle.waitForIdle(1_000);

    lifecycle.endRequest();
    expect(lifecycle.activeRequests).toBe(1);

    lifecycle.endRequest();

    await expect(idle).resolves.toBe(true);
  });

  it('resolves false on timeout and does not hide the running request', async () => {
    const lifecycle = new LifecycleService();
    lifecycle.beginRequest();

    await expect(lifecycle.waitForIdle(5)).resolves.toBe(false);
    expect(lifecycle.activeRequests).toBe(1);
  });

  it('stays draining once it starts draining', () => {
    const lifecycle = new LifecycleService();

    lifecycle.startDraining();

    expect(lifecycle.isDraining).toBe(true);
  });
});
