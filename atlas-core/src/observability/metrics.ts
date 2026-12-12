import { Injectable } from '@nestjs/common';

// A small in-process metrics registry. It exposes four things a baseline
// needs: request count, request latency (histogram), in-flight requests and
// process CPU/RSS. The format is the Prometheus text exposition format, so a
// Prometheus server can scrape `/metrics` without a sidecar in the application.
//
// No external client library is used on purpose. The exposition format is
// small and stable, and this keeps the runtime free of another dependency
// before a measurement proves one is needed.

// Buckets in seconds. They cover a fast in-memory route (< 5 ms) up to a
// saturated database query (> 5 s), which is the range this first baseline
// explores.
export const HTTP_DURATION_BUCKETS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
];

export interface HttpMeasurement {
  method: string;
  route: string;
  status: number;
  durationSeconds: number;
}

interface DurationSeries {
  buckets: number[];
  sum: number;
  count: number;
}

const PREFIX = 'http_request_duration_seconds';

@Injectable()
export class MetricsRegistry {
  private readonly requests = new Map<string, number>();
  private readonly durations = new Map<string, DurationSeries>();
  private inFlight = 0;

  beginRequest(): void {
    this.inFlight += 1;
  }

  endRequest(): void {
    if (this.inFlight > 0) {
      this.inFlight -= 1;
    }
  }

  observeHttpRequest(measurement: HttpMeasurement): void {
    const countKey = labels({
      method: measurement.method,
      route: measurement.route,
      status: String(measurement.status),
    });
    this.requests.set(countKey, (this.requests.get(countKey) ?? 0) + 1);

    const seriesKey = labels({
      method: measurement.method,
      route: measurement.route,
    });
    let series = this.durations.get(seriesKey);

    if (!series) {
      series = {
        buckets: HTTP_DURATION_BUCKETS.map(() => 0),
        sum: 0,
        count: 0,
      };
      this.durations.set(seriesKey, series);
    }

    series.count += 1;
    series.sum += measurement.durationSeconds;

    // A Prometheus histogram bucket is cumulative: a request slower than 50 ms
    // still counts in every bucket from 50 ms upward, and always in `+Inf`.
    for (let index = 0; index < HTTP_DURATION_BUCKETS.length; index += 1) {
      if (measurement.durationSeconds <= HTTP_DURATION_BUCKETS[index]) {
        series.buckets[index] += 1;
      }
    }
  }

  render(): string {
    const lines: string[] = [];

    lines.push(
      '# HELP http_requests_total Total number of HTTP requests handled.',
      '# TYPE http_requests_total counter',
    );

    for (const [key, count] of sortedEntries(this.requests)) {
      lines.push(`http_requests_total{${key}} ${count}`);
    }

    lines.push(
      '# HELP http_request_duration_seconds HTTP request latency in seconds.',
      '# TYPE http_request_duration_seconds histogram',
    );

    for (const [key, series] of sortedEntries(this.durations)) {
      for (let index = 0; index < HTTP_DURATION_BUCKETS.length; index += 1) {
        lines.push(
          `${PREFIX}_bucket{${key},le="${HTTP_DURATION_BUCKETS[index]}"} ${series.buckets[index]}`,
        );
      }

      lines.push(`${PREFIX}_bucket{${key},le="+Inf"} ${series.count}`);
      lines.push(
        `${PREFIX}_sum{${key}} ${Number(series.sum.toFixed(6))}`,
      );
      lines.push(`${PREFIX}_count{${key}} ${series.count}`);
    }

    lines.push(
      '# HELP http_requests_in_flight HTTP requests currently being served.',
      '# TYPE http_requests_in_flight gauge',
      `http_requests_in_flight ${this.inFlight}`,
    );

    this.appendProcessMetrics(lines);

    return `${lines.join('\n')}\n`;
  }

  private appendProcessMetrics(lines: string[]): void {
    const cpu = process.cpuUsage();
    const memory = process.memoryUsage();

    // `cpuUsage` returns microseconds; Prometheus wants seconds.
    lines.push(
      '# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds.',
      '# TYPE process_cpu_seconds_total counter',
      `process_cpu_seconds_total ${((cpu.user + cpu.system) / 1_000_000).toFixed(6)}`,
    );

    lines.push(
      '# HELP process_resident_memory_bytes Resident memory size in bytes.',
      '# TYPE process_resident_memory_bytes gauge',
      `process_resident_memory_bytes ${memory.rss}`,
      '# HELP nodejs_heap_size_used_bytes Heap memory used in bytes.',
      '# TYPE nodejs_heap_size_used_bytes gauge',
      `nodejs_heap_size_used_bytes ${memory.heapUsed}`,
      '# HELP nodejs_heap_size_total_bytes Total heap memory in bytes.',
      '# TYPE nodejs_heap_size_total_bytes gauge',
      `nodejs_heap_size_total_bytes ${memory.heapTotal}`,
      '# HELP nodejs_external_memory_bytes Memory used by C++ objects bound to JavaScript.',
      '# TYPE nodejs_external_memory_bytes gauge',
      `nodejs_external_memory_bytes ${memory.external}`,
    );

    const startTimeSeconds = Date.now() / 1000 - process.uptime();
    lines.push(
      '# HELP process_start_time_seconds Start time of the process since the Unix epoch in seconds.',
      '# TYPE process_start_time_seconds gauge',
      `process_start_time_seconds ${startTimeSeconds.toFixed(3)}`,
    );
  }
}

function sortedEntries<T>(map: Map<string, T>): [string, T][] {
  return [...map.entries()].sort(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0,
  );
}

function labels(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([name, value]) => `${name}="${escapeLabelValue(value)}"`)
    .join(',');
}

// Prometheus label values need three escapes: backslash, double quote and
// newline. Without them, a crafted route could break the exposition format.
export function escapeLabelValue(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\n', '\\n');
}
