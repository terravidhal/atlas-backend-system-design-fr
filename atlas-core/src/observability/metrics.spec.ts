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
