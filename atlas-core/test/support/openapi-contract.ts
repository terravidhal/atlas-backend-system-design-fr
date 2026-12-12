// Minimal JSON Schema validator for the contract tests.
//
// Why not a full validator library: the project uses a small, controlled subset
// of JSON Schema (type, required, properties, items, enum, bounds, oneOf). A
// small validator keeps the test dependency-free and makes a failure point to
// the exact JSON path instead of a generic schema error. If the contract grows
// beyond this subset, replace this file with a real OpenAPI validator.

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

type Schema = Record<string, unknown>;

export function resolveRef(document: Record<string, unknown>, ref: string): Schema {
  if (!ref.startsWith('#/')) {
    throw new Error(`Unsupported $ref: ${ref}`);
  }

  let cursor: unknown = document;

  for (const segment of ref.slice(2).split('/')) {
    const key = segment.replaceAll('~1', '/').replaceAll('~0', '~');
    cursor = (cursor as Record<string, unknown>)[key];
  }

  if (typeof cursor !== 'object' || cursor === null) {
    throw new Error(`Unresolved $ref: ${ref}`);
  }

  return cursor as Schema;
}

export function validate(
  document: Record<string, unknown>,
  schema: Schema,
  value: unknown,
  path = '$',
): string[] {
  if (typeof schema.$ref === 'string') {
    return validate(document, resolveRef(document, schema.$ref), value, path);
  }

  const errors: string[] = [];

  if (Array.isArray(schema.oneOf)) {
    const matches = (schema.oneOf as Schema[]).filter(
      (candidate) => validate(document, candidate, value, path).length === 0,
    );

    if (matches.length !== 1) {
      errors.push(`${path}: expected exactly one oneOf branch`);
    }

    return errors;
  }

  if (Array.isArray(schema.anyOf)) {
    const matches = (schema.anyOf as Schema[]).some(
      (candidate) => validate(document, candidate, value, path).length === 0,
    );

    if (!matches) {
      errors.push(`${path}: expected at least one anyOf branch`);
    }

    return errors;
  }

  if (value === null) {
    if (schema.nullable === true) {
      return errors;
    }

    const types = Array.isArray(schema.type) ? schema.type : [schema.type];

    if (types.includes('null') || schema.type === undefined) {
      return errors;
    }

    errors.push(`${path}: expected ${types.join(' | ')}, received null`);
    return errors;
  }

  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = typeOf(value);
    // JSON Schema `number` accepts an integer; `integer` does not accept 1.5.
    const matches = types.includes(actual) ||
      (actual === 'integer' && types.includes('number'));

    if (!matches) {
      errors.push(`${path}: expected ${types.join(' | ')}, received ${actual}`);
      return errors;
    }
  }

  if (Array.isArray(schema.enum)) {
    const allowed = schema.enum as unknown[];

    if (!allowed.some((candidate) => deepEqual(candidate, value))) {
      errors.push(`${path}: value is not in the enum`);
    }
  }

  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) {
      errors.push(`${path}: shorter than ${schema.minLength}`);
    }
    if (typeof schema.maxLength === 'number' && value.length > schema.maxLength) {
      errors.push(`${path}: longer than ${schema.maxLength}`);
    }
    if (schema.format === 'uuid' && !isUuid(value)) {
      errors.push(`${path}: not a UUID`);
    }
    if (schema.format === 'date-time' && Number.isNaN(Date.parse(value))) {
      errors.push(`${path}: not a date-time`);
    }
    if (schema.format === 'email' && !/^[^@\s]+@[^@\s]+$/.test(value)) {
      errors.push(`${path}: not an email`);
    }
  }

  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) {
      errors.push(`${path}: below ${schema.minimum}`);
    }
    if (typeof schema.maximum === 'number' && value > schema.maximum) {
      errors.push(`${path}: above ${schema.maximum}`);
    }
  }

  if (Array.isArray(value) && typeof schema.items === 'object' && schema.items !== null) {
    value.forEach((item, index) => {
      errors.push(
        ...validate(document, schema.items as Schema, item, `${path}[${index}]`),
      );
    });
  }

  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const properties = (schema.properties ?? {}) as Record<string, Schema>;

    for (const required of (schema.required ?? []) as string[]) {
      if (!(required in record)) {
        errors.push(`${path}: missing required property "${required}"`);
      }
    }

    for (const [key, child] of Object.entries(record)) {
      if (properties[key]) {
        errors.push(
          ...validate(document, properties[key], child, `${path}.${key}`),
        );
      } else if (schema.additionalProperties === false) {
        errors.push(`${path}: unexpected property "${key}"`);
      }
    }
  }

  return errors;
}

function typeOf(value: unknown): string {
  if (Array.isArray(value)) {
    return 'array';
  }

  if (value === null) {
    return 'null';
  }

  return typeof value === 'number'
    ? Number.isInteger(value)
      ? 'integer'
      : 'number'
    : typeof value;
}

function deepEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
