#!/usr/bin/env node
// Validate relative Markdown links across the repository and reject pure
// anchor links. No dependency: run it with `node scripts/check-links.mjs`.
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, normalize, resolve } from "node:path";

const baseDir = resolve(process.argv[2] ?? ".");
const skipDirs = new Set([".git", "node_modules", "dist", "coverage", ".next"]);
const inlineLink = /\[[^\]]*\]\(([^)]+)\)/g;
const referenceLink = /^\s*\[[^\]]+\]:\s*(\S+)/gm;
const htmlHref = /href="([^"]+)"/g;

const errors = [];
let checked = 0;

function isExternal(target) {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target) || target.startsWith("//");
}

function checkTarget(mdPath, rawTarget) {
  let target = rawTarget.trim();
  if (target.startsWith("<") && target.endsWith(">")) {
    target = target.slice(1, -1);
  }
  if (!target || isExternal(target)) return;

  if (target.startsWith("#")) {
    errors.push(`${mdPath}: pure anchor link is not allowed: ${target}`);
    return;
  }

  const pathPart = target.split("#", 1)[0].split("?", 1)[0];
  if (!pathPart) return;
  checked += 1;

  const resolved = pathPart.startsWith("/")
    ? join(baseDir, pathPart.replace(/^\/+/, ""))
    : normalize(join(dirname(mdPath), pathPart));

  return stat(resolved).then(
    () => undefined,
    () => {
      errors.push(`${mdPath}: broken link -> ${target} (resolved ${resolved})`);
    },
  );
}

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) yield* walk(join(dir, entry.name));
    } else if (entry.isFile()) {
      yield join(dir, entry.name);
    }
  }
}

const pending = [];
for await (const file of walk(baseDir)) {
  if (!file.endsWith(".md")) continue;
  const text = await readFile(file, "utf8");
  for (const re of [inlineLink, referenceLink, htmlHref]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(text)) !== null) {
      const task = checkTarget(file, match[1]);
      if (task) pending.push(task);
    }
  }
}

await Promise.all(pending);

console.log(`Checked ${checked} relative links across Markdown files.`);
if (errors.length > 0) {
  console.error(`${errors.length} problem(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log("All relative links resolve; no pure anchor links.");
