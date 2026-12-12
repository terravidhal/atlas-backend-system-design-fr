import {
  formatTraceparent,
  generateSpanId,
  generateTraceId,
  parseTraceparent,
} from './trace.js';

describe('trace identifiers', () => {
  it('generates a 128-bit trace id and a 64-bit span id in hex', () => {
    expect(generateTraceId()).toMatch(/^[0-9a-f]{32}$/);
    expect(generateSpanId()).toMatch(/^[0-9a-f]{16}$/);
    expect(generateTraceId()).not.toBe(generateTraceId());
  });
});

describe('parseTraceparent', () => {
  const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
  const parentSpanId = '00f067aa0ba902b7';

  it('accepts a valid header and reads the sampled flag', () => {
    expect(
      parseTraceparent(`00-${traceId}-${parentSpanId}-01`),
    ).toEqual({ traceId, parentSpanId, sampled: true });

    expect(
      parseTraceparent(`00-${traceId}-${parentSpanId}-00`),
    ).toEqual({ traceId, parentSpanId, sampled: false });
  });

  it('normalizes case and surrounding spaces', () => {
    expect(
      parseTraceparent(`  00-${traceId.toUpperCase()}-${parentSpanId}-01  `),
    ).toEqual({ traceId, parentSpanId, sampled: true });
  });

  it('refuses missing, malformed, all-zero and forbidden values', () => {
    expect(parseTraceparent(undefined)).toBeNull();
    expect(parseTraceparent('not-a-trace')).toBeNull();
    expect(parseTraceparent(`00-${traceId}-${parentSpanId}`)).toBeNull();
    expect(parseTraceparent(`00-${'0'.repeat(32)}-${parentSpanId}-01`)).toBeNull();
    expect(parseTraceparent(`00-${traceId}-${'0'.repeat(16)}-01`)).toBeNull();
    expect(parseTraceparent(`ff-${traceId}-${parentSpanId}-01`)).toBeNull();
  });
});

describe('formatTraceparent', () => {
  it('builds a version 00 header with the sampled flag', () => {
    const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const spanId = '00f067aa0ba902b7';

    expect(formatTraceparent(traceId, spanId, true)).toBe(
      `00-${traceId}-${spanId}-01`,
    );
    expect(formatTraceparent(traceId, spanId, false)).toBe(
      `00-${traceId}-${spanId}-00`,
    );
  });
});
