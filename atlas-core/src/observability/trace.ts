import { randomBytes } from 'node:crypto';

// Minimal tracing helpers. They implement the W3C Trace Context header format
// (`traceparent`) and generate the identifiers a trace needs. The application
// logs one JSON span per request; a full OpenTelemetry SDK can replace this
// later without changing the route handlers.
//
// This is deliberately small: no collector, no exporter, no global collector. It
// answers two questions during the baseline: which request is this, and how
// long did its HTTP span take.

export interface ParsedTraceparent {
  traceId: string;
  parentSpanId: string;
  sampled: boolean;
}

const TRACEPARENT_PATTERN =
  /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/;
const ZERO_TRACE_ID = /^0{32}$/;
const ZERO_SPAN_ID = /^0{16}$/;

export function generateTraceId(): string {
  return randomBytes(16).toString('hex');
}

export function generateSpanId(): string {
  return randomBytes(8).toString('hex');
}

// Validate an incoming `traceparent`. A malformed or all-zero value is refused
// so the application starts a fresh trace instead of joining a broken one.
export function parseTraceparent(
  header: string | undefined,
): ParsedTraceparent | null {
  if (!header) {
    return null;
  }

  const match = TRACEPARENT_PATTERN.exec(header.trim().toLowerCase());

  if (!match) {
    return null;
  }

  const [, version, traceId, parentSpanId, flags] = match;

  if (version === 'ff') {
    return null;
  }

  if (ZERO_TRACE_ID.test(traceId) || ZERO_SPAN_ID.test(parentSpanId)) {
    return null;
  }

  return {
    traceId,
    parentSpanId,
    sampled: (Number.parseInt(flags, 16) & 0x01) === 1,
  };
}

export function formatTraceparent(
  traceId: string,
  spanId: string,
  sampled: boolean,
): string {
  return `00-${traceId}-${spanId}-${sampled ? '01' : '00'}`;
}
