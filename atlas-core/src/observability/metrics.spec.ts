import { escapeLabelValue, MetricsRegistry } from './metrics.js';

describe('MetricsRegistry', () => {
  it('counts requests per method, route and status', () => {
    const registry = new MetricsRegistry();

    registry.observeHttpRequest({
      method: 'GET',
      route: '/tasks',
      status: 200,
      durationSeconds: 0.02,
    });
    registry.observeHttpRequest({
      method: 'GET',
      route: '/tasks',
      status: 200,
      durationSeconds: 0.3,
    });
    registry.observeHttpRequest({
      method: 'POST',
      route: '/tasks',
      status: 500,
      durationSeconds: 0.001,
    });

    const text = registry.render();

    expect(text).toContain(
      'http_requests_total{method="GET",route="/tasks",status="200"} 2',
    );
    expect(text).toContain(
      'http_requests_total{method="POST",route="/tasks",status="500"} 1',
    );
    expect(text).toContain('# TYPE http_requests_total counter');
  });

  it('renders cumulative histogram buckets, sum and count', () => {
    const registry = new MetricsRegistry();

    registry.observeHttpRequest({
      method: 'GET',
      route: '/tasks',
      status: 200,
      durationSeconds: 0.02,
    });
    registry.observeHttpRequest({
      method: 'GET',
      route: '/tasks',
      status: 200,
      durationSeconds: 0.3,
    });

    const text = registry.render();

    // 0.02 fits the 25 ms bucket, the 300 ms request does not.
    expect(text).toContain(
      'http_request_duration_seconds_bucket{method="GET",route="/tasks",le="0.025"} 1',
    );
    // Both fit the 500 ms bucket.
    expect(text).toContain(
      'http_request_duration_seconds_bucket{method="GET",route="/tasks",le="0.5"} 2',
    );
    expect(text).toContain(
      'http_request_duration_seconds_bucket{method="GET",route="/tasks",le="+Inf"} 2',
    );
    expect(text).toContain(
      'http_request_duration_seconds_sum{method="GET",route="/tasks"} 0.32',
    );
    expect(text).toContain(
      'http_request_duration_seconds_count{method="GET",route="/tasks"} 2',
    );
  });

  it('tracks in-flight requests and never goes negative', () => {
    const registry = new MetricsRegistry();

    registry.beginRequest();
    registry.beginRequest();
    expect(registry.render()).toContain('http_requests_in_flight 2');

    registry.endRequest();
    expect(registry.render()).toContain('http_requests_in_flight 1');

    registry.endRequest();
    registry.endRequest();
    expect(registry.render()).toContain('http_requests_in_flight 0');
  });

  it('renders the business in-flight gauge from its provider', () => {
    const registry = new MetricsRegistry();
    let active = 3;

    registry.setBusinessInFlightProvider(() => active);
    expect(registry.render()).toContain('app_business_requests_in_flight 3');

    active = 0;
    expect(registry.render()).toContain('app_business_requests_in_flight 0');

    registry.setBusinessInFlightProvider(null);
    expect(registry.render()).toContain('app_business_requests_in_flight 0');
  });

  it('exports process CPU and memory gauges', () => {
    const text = new MetricsRegistry().render();

    expect(text).toContain('# TYPE process_cpu_seconds_total counter');
    expect(text).toContain('process_cpu_seconds_total ');
    expect(text).toContain('# TYPE process_resident_memory_bytes gauge');
    expect(text).toContain('process_resident_memory_bytes ');
    expect(text).toContain('nodejs_heap_size_used_bytes ');
    expect(text).toContain('process_start_time_seconds ');
    expect(text.endsWith('\n')).toBe(true);
  });

  it('escapes label values so the exposition format stays valid', () => {
    expect(escapeLabelValue('a"b\\c\nd')).toBe('a\\"b\\\\c\\nd');

    const registry = new MetricsRegistry();
    registry.observeHttpRequest({
      method: 'GET',
      route: '/odd"\\\n',
      status: 404,
      durationSeconds: 0.01,
    });

    expect(registry.render()).toContain('route="/odd\\"\\\\\\n"');
  });
});

describe('MetricsRegistry login refusal counters', () => {
  it('renders both rate-limit axes and the busy counter at zero from the start', () => {
    const text = new MetricsRegistry().render();

    expect(text).toContain('# TYPE login_rate_limited_total counter');
    expect(text).toContain('login_rate_limited_total{axis="account"} 0');
    expect(text).toContain('login_rate_limited_total{axis="address"} 0');
    expect(text).toContain('# TYPE login_busy_total counter');
    expect(text).toContain('login_busy_total 0');
  });

  it('counts refusals per axis and never adds an email or address label', () => {
    const registry = new MetricsRegistry();

    registry.recordLoginRateLimited('account');
    registry.recordLoginRateLimited('account');
    registry.recordLoginRateLimited('address');
    registry.recordLoginBusy();

    const text = registry.render();

    expect(text).toContain('login_rate_limited_total{axis="account"} 2');
    expect(text).toContain('login_rate_limited_total{axis="address"} 1');
    expect(text).toContain('login_busy_total 1');
    // The series are fixed: axis is the only label, no email and no address.
    expect(text).not.toContain('email=');
    expect(text).not.toContain('127.0.0.1');
  });
});

describe('MetricsRegistry database instrumentation', () => {
  it('stays silent until the database instrument is enabled', () => {
    const registry = new MetricsRegistry();

    registry.observeDbQuery({
      kind: 'read',
      durationSeconds: 0.001,
      ok: true,
    });
    registry.observeDbPoolWait({ durationSeconds: 0.001, ok: true });

    const text = registry.render();

    expect(text).not.toContain('db_query_duration_seconds');
    expect(text).not.toContain('db_pool_wait_duration_seconds');
    expect(text).not.toContain('db_queries_total');
  });

  it('renders SQL duration by statement kind and the result counters', () => {
    const registry = new MetricsRegistry();
    registry.enableDatabaseInstrumentation();

    registry.observeDbQuery({
      kind: 'read',
      durationSeconds: 0.001,
      ok: true,
    });
    registry.observeDbQuery({
      kind: 'read',
      durationSeconds: 0.005,
      ok: true,
    });
    registry.observeDbQuery({
      kind: 'write',
      durationSeconds: 0.002,
      ok: false,
    });

    const text = registry.render();

    expect(text).toContain('# TYPE db_queries_total counter');
    expect(text).toContain('db_queries_total{kind="read",result="ok"} 2');
    expect(text).toContain('db_queries_total{kind="write",result="error"} 1');
    expect(text).toContain(
      'db_query_duration_seconds_bucket{kind="read",le="0.001"} 1',
    );
    expect(text).toContain(
      'db_query_duration_seconds_bucket{kind="read",le="+Inf"} 2',
    );
    expect(text).toContain(
      'db_query_duration_seconds_count{kind="read"} 2',
    );
  });

  it('renders pool wait duration and the pool gauges', () => {
    const registry = new MetricsRegistry();
    registry.enableDatabaseInstrumentation();

    registry.observeDbPoolWait({ durationSeconds: 0.0002, ok: true });
    registry.observeDbPoolWait({ durationSeconds: 0.02, ok: false });
    registry.setDatabasePoolStatsProvider(() => ({
      total: 10,
      idle: 8,
      waiting: 1,
    }));

    const text = registry.render();

    expect(text).toContain('db_pool_connects_total{result="acquired"} 1');
    expect(text).toContain('db_pool_connects_total{result="error"} 1');
    expect(text).toContain(
      'db_pool_wait_duration_seconds_count{result="acquired"} 1',
    );
    expect(text).toContain('db_pool_total_connections 10');
    expect(text).toContain('db_pool_idle_connections 8');
    expect(text).toContain('db_pool_waiting_clients 1');
  });

  it('omits the pool gauges when the provider is removed', () => {
    const registry = new MetricsRegistry();
    registry.enableDatabaseInstrumentation();
    registry.setDatabasePoolStatsProvider(() => ({
      total: 10,
      idle: 8,
      waiting: 0,
    }));
    expect(registry.render()).toContain('db_pool_total_connections 10');

    registry.setDatabasePoolStatsProvider(null);
    expect(registry.render()).not.toContain('db_pool_total_connections');
  });
});

describe('MetricsRegistry password hashing instrumentation', () => {
  it('stays silent until the hashing instrument is enabled', () => {
    const registry = new MetricsRegistry();

    registry.observePasswordHash({
      operation: 'verify',
      durationSeconds: 0.02,
      waitSeconds: 0.001,
      ok: true,
    });
    registry.setPasswordHashStats({
      inFlight: 3,
      waiting: 1,
      threadpoolSize: 4,
    });

    expect(registry.render()).not.toContain('password_hash');
  });

  it('renders hash duration, threadpool wait, counters and gauges', () => {
    const registry = new MetricsRegistry();
    registry.enablePasswordHashingInstrumentation(4);
    registry.setPasswordHashStats({
      inFlight: 5,
      waiting: 2,
      threadpoolSize: 4,
    });

    registry.observePasswordHash({
      operation: 'verify',
      durationSeconds: 0.025,
      waitSeconds: 0.001,
      ok: true,
    });
    registry.observePasswordHash({
      operation: 'hash',
      durationSeconds: 0.03,
      waitSeconds: 0.01,
      ok: false,
    });

    const text = registry.render();

    expect(text).toContain(
      'password_hash_operations_total{operation="verify",result="ok"} 1',
    );
    expect(text).toContain(
      'password_hash_operations_total{operation="hash",result="error"} 1',
    );
    expect(text).toContain(
      'password_hash_duration_seconds_bucket{operation="verify",le="0.03"} 1',
    );
    expect(text).toContain(
      'password_hash_wait_duration_seconds_bucket{operation="verify",le="0.001"} 1',
    );
    expect(text).toContain('password_hash_in_flight 5');
    expect(text).toContain('password_hash_waiting 2');
    expect(text).toContain('password_hash_threadpool_size 4');
  });

  it('stops rendering hashing metrics when disabled', () => {
    const registry = new MetricsRegistry();
    registry.enablePasswordHashingInstrumentation(8);
    registry.observePasswordHash({
      operation: 'verify',
      durationSeconds: 0.02,
      waitSeconds: 0,
      ok: true,
    });
    expect(registry.render()).toContain('password_hash_threadpool_size 8');

    registry.disablePasswordHashingInstrumentation();

    expect(registry.render()).not.toContain('password_hash');
  });
});
