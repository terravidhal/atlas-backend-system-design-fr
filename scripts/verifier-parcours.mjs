#!/usr/bin/env node
// Verify that every "next step" link follows PARCOURS.md and that no step is
// orphaned. No dependency: run it with `node scripts/verifier-parcours.mjs`.
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, normalize, resolve } from "node:path";

const baseDir = resolve(process.argv[2] ?? ".");
const skipDirs = new Set([".git", "node_modules", "dist", "coverage", ".next"]);
const errors = [];

function rel(absPath) {
  return normalize(absPath).slice(baseDir.length + 1).split("\\").join("/");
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

// 1. Read the official order from PARCOURS.md ("Tous les fichiers, dans l'ordre").
const parcours = await readFile(join(baseDir, "PARCOURS.md"), "utf8");
const ordered = [];
let inTable = false;
for (const line of parcours.split("\n")) {
  if (line.startsWith("## Tous les fichiers")) {
    inTable = true;
    continue;
  }
  if (inTable && line.startsWith("## ")) break;
  if (!inTable) continue;
  const cells = line.split("|").map((cell) => cell.trim());
  if (cells.length < 5) continue;
  const index = Number(cells[1]);
  if (!Number.isInteger(index) || index < 1) continue;
  const link = /\]\(([^)]+)\)/.exec(cells[3]);
  if (!link) continue;
  ordered.push({
    index,
    step: Number(cells[2]),
    file: normalize(join(baseDir, link[1])),
  });
}
if (ordered.length === 0) {
  console.error("PARCOURS.md: ordered file table not found.");
  process.exit(1);
}

// 2. Read the navigation block of every Markdown file that has one.
const nav = new Map();
for await (const file of walk(baseDir)) {
  if (!file.endsWith(".md")) continue;
  const text = await readFile(file, "utf8");
  if (!text.includes("<!-- parcours-nav:start -->")) continue;

  const header = /Tu es ici : étape (\d+) sur (\d+)/.exec(text);
  const footer =
    /<!-- parcours-nav-footer:start -->([\s\S]*?)<!-- parcours-nav-footer:end -->/.exec(
      text,
    );
  const previous = footer
    ? /\*\*Étape précédente :\*\* \[[^\]]*\]\(([^)]+)\)/.exec(footer[1])
    : null;
  const next = footer
    ? /\*\*Étape suivante :\*\* \[[^\]]*\]\(([^)]+)\)/.exec(footer[1])
    : null;

  if (!header) errors.push(`${rel(file)}: missing "Tu es ici" step header.`);
  if (!footer) errors.push(`${rel(file)}: missing parcours footer.`);

  nav.set(normalize(file), {
    file: normalize(file),
    step: header ? Number(header[1]) : null,
    total: header ? Number(header[2]) : null,
    previous: previous
      ? normalize(join(dirname(file), previous[1]))
      : null,
    next: next ? normalize(join(dirname(file), next[1])) : null,
    previousRaw: previous ? previous[1] : null,
    nextRaw: next ? next[1] : null,
  });
}

// 3. Every file in the official order exists and has the right step number.
for (const entry of ordered) {
  const info = nav.get(entry.file);
  if (!info) {
    errors.push(`${rel(entry.file)}: no navigation block.`);
    continue;
  }
  if (info.step !== entry.index) {
    errors.push(
      `${rel(entry.file)}: says step ${info.step}, PARCOURS.md says ${entry.index}.`,
    );
  }
  if (info.total !== ordered.length) {
    errors.push(
      `${rel(entry.file)}: says "${info.total}" steps, PARCOURS.md has ${ordered.length}.`,
    );
  }
}

// 4. Every previous/next link resolves to a real file.
for (const info of nav.values()) {
  for (const [kind, target, raw] of [
    ["previous", info.previous, info.previousRaw],
    ["next", info.next, info.nextRaw],
  ]) {
    if (!target) continue;
    try {
      await stat(target);
    } catch {
      errors.push(
        `${rel(info.file)}: ${kind} link does not resolve (${raw}).`,
      );
    }
  }
}

// 5. Follow the "next" chain from the single start and check it.
const starts = [...nav.values()].filter(
  (info) => info.step === ordered[0].index && !info.previous,
);
if (starts.length !== 1) {
  errors.push(
    `expected exactly one start (step ${ordered[0].index}, no previous), found ${starts.length}.`,
  );
}

const chain = [];
const seen = new Set();
let current = starts[0] ?? null;
while (current) {
  if (seen.has(current.file)) {
    errors.push(`navigation cycle at ${rel(current.file)}.`);
    break;
  }
  seen.add(current.file);
  chain.push(current);
  current = current.next ? nav.get(current.next) ?? null : null;
}

// 6. The ordered steps appear in the chain, in the official order.
const orderedFiles = new Set(ordered.map((entry) => entry.file));
const chainOrder = chain
  .filter((info) => orderedFiles.has(info.file))
  .map((info) => info.file);
const expectedOrder = ordered.map((entry) => entry.file);
if (chainOrder.length !== expectedOrder.length) {
  errors.push(
    `chain visits ${chainOrder.length} of ${expectedOrder.length} ordered steps.`,
  );
}
for (let i = 0; i < expectedOrder.length; i += 1) {
  if (chainOrder[i] !== expectedOrder[i]) {
    errors.push(
      `step ${i + 1}: chain points to ${rel(chainOrder[i])}, expected ${rel(expectedOrder[i])}.`,
    );
  }
}

// 7. No step and no navigation entry is orphaned.
for (const entry of ordered) {
  if (!seen.has(entry.file)) {
    errors.push(`${rel(entry.file)}: step is orphaned (never reached).`);
  }
}
for (const info of nav.values()) {
  if (!seen.has(info.file)) {
    errors.push(`${rel(info.file)}: navigation entry is orphaned.`);
  }
}

// 8. Back links match the forward chain.
if (chain[0] && chain[0].previous) {
  errors.push(`${rel(chain[0].file)}: start should have no previous step.`);
}
for (let i = 1; i < chain.length; i += 1) {
  if (chain[i].previous !== chain[i - 1].file) {
    errors.push(
      `${rel(chain[i].file)}: previous should be ${rel(chain[i - 1].file)}.`,
    );
  }
}

// 9. Step numbers never go backwards.
let lastStep = 0;
for (const info of chain) {
  if (info.step === null) continue;
  if (info.step < lastStep) {
    errors.push(
      `${rel(info.file)}: step ${info.step} comes after step ${lastStep}.`,
    );
  }
  lastStep = info.step;
}

console.log(
  `Checked ${ordered.length} ordered steps and ${nav.size} navigation blocks.`,
);
if (errors.length > 0) {
  console.error(`${errors.length} problem(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log("Every next step follows PARCOURS.md; no step is orphaned.");
