// Render the OpenAPI contract to YAML.
//
// Why this exists: the contract is written once in TypeScript
// (`contract/openapi-document.ts`) so the same object can drive the contract
// tests without adding a YAML parser. This small renderer writes the versioned
// `openapi.yaml` file that a human or an external tool reads.
//
// Usage:
//   npm run openapi:render   # write openapi.yaml
//   npm run openapi:check    # fail if openapi.yaml is out of date
import { readFile, writeFile } from 'node:fs/promises';
import { openApiDocument } from '../contract/openapi-document.js';

const FILE = 'openapi.yaml';
const HEADER = [
  '# OpenAPI 3.1 contract for atlas-core.',
  '# Source of truth: contract/openapi-document.ts.',
  '# Regenerate with `npm run openapi:render`; CI runs `npm run openapi:check`.',
];

// A plain YAML key must not look like a number: unquoted `200:` is parsed as
// the integer 200, while OpenAPI response keys must be strings.
const PLAIN_KEY = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const PLAIN_VALUE = /^[A-Za-z0-9_./:@-]+$/;

function scalarKey(value: string): string {
  return PLAIN_KEY.test(value) ? value : JSON.stringify(value);
}

function scalarValue(value: string | number | boolean | null): string {
  if (value === null) {
    return 'null';
  }

  if (typeof value === 'boolean' || typeof value === 'number') {
    return String(value);
  }

  const text = String(value);

  if (text.length === 0) {
    return '""';
  }

  if (PLAIN_VALUE.test(text) && !text.startsWith('#')) {
    return text;
  }

  return JSON.stringify(text);
}

function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length === 0;
  }

  return (
    typeof value === 'object' &&
    value !== null &&
    Object.keys(value).length === 0
  );
}

function renderObject(
  value: Record<string, unknown>,
  indent: number,
): string[] {
  const pad = ' '.repeat(indent);
  const lines: string[] = [];

  for (const [key, child] of Object.entries(value)) {
    lines.push(`${pad}${scalarKey(key)}:${renderInline(child)}`);

    if (!isScalar(child)) {
      lines.push(...renderNested(child, indent + 2));
    }
  }

  return lines;
}

function renderArray(value: unknown[], indent: number): string[] {
  const pad = ' '.repeat(indent);
  const lines: string[] = [];

  for (const item of value) {
    if (isScalar(item)) {
      lines.push(`${pad}- ${scalarValue(item)}`);
      continue;
    }

    lines.push(`${pad}-`);
    lines.push(...renderNested(item, indent + 2));
  }

  return lines;
}

function isScalar(
  value: unknown,
): value is string | number | boolean | null {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

// Render the part that follows `key:` on the same line: ` {}`, ` []`, a scalar
// value, or nothing when a nested block starts on the next line.
function renderInline(value: unknown): string {
  if (isScalar(value)) {
    return ` ${scalarValue(value)}`;
  }

  if (isEmpty(value)) {
    return Array.isArray(value) ? ' []' : ' {}';
  }

  // A non-empty array or object starts on the next line, indented by the
  // caller. Returning an empty string keeps the key line clean.
  return '';
}

function renderNested(value: unknown, indent: number): string[] {
  if (Array.isArray(value)) {
    return renderArray(value, indent);
  }

  if (typeof value === 'object' && value !== null) {
    return renderObject(value as Record<string, unknown>, indent);
  }

  return [];
}

function render(): string {
  const lines = [...HEADER, ...renderObject(openApiDocument, 0)];

  return `${lines.join('\n')}\n`;
}

async function main(): Promise<void> {
  const output = render();
  const check = process.argv.includes('--check');

  if (check) {
    let current = '';

    try {
      current = await readFile(FILE, 'utf8');
    } catch {
      current = '';
    }

    if (current !== output) {
      console.error(
        `${FILE} is out of date. Run \`npm run openapi:render\` and commit the result.`,
      );
      process.exitCode = 1;
      return;
    }

    console.log(`${FILE} is up to date.`);
    return;
  }

  await writeFile(FILE, output);
  console.log(`Wrote ${FILE}.`);
}

await main();
