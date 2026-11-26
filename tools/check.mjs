#!/usr/bin/env node
// Contract checker for the SAKU entry: scans app/ for forbidden references,
// verifies every local reference resolves, and reports byte budgets vs caps.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, posix, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const appRoot = join(root, 'app');
const shotsRoot = join(root, 'screenshots');

const failures = [];
const notes = [];
const fail = (msg) => failures.push(msg);
const note = (msg) => notes.push(msg);

function walk(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, rel));
    else if (entry.isFile()) out.push({ rel, full, size: statSync(full).size });
  }
  return out;
}

const files = walk(appRoot);
const totalBytes = files.reduce((t, f) => t + f.size, 0);

// --- caps -----------------------------------------------------------------
if (files.length > 993) fail(`app has ${files.length} files (cap 993)`);
if (totalBytes > 16777216) fail(`app is ${totalBytes} bytes (cap 16777216)`);
const indexSize = statSync(join(appRoot, 'index.html')).size;
if (indexSize > 1048576) fail(`index.html ${indexSize} bytes over 1 MiB`);
for (const f of files) {
  const bytes = Buffer.byteLength(f.rel, 'utf8');
  if (bytes > 1000) fail(`path too long: ${f.rel}`);
}

// --- forbidden network references -----------------------------------------
const netPatterns = [
  { re: /https?:\/\//i, label: 'http(s) URL' },
  { re: /wss?:\/\//i, label: 'websocket URL' },
  { re: /(?:src|href|action)\s*=\s*["']\/\/[^"']+/i, label: 'protocol-relative attribute' },
  { re: /url\(\s*["']?\/\//i, label: 'protocol-relative css url()' },
  { re: /@import\s/i, label: 'css @import' },
  { re: /<meta[^>]+http-equiv\s*=\s*["']?refresh/i, label: 'meta refresh' },
];
const behaviorPatterns = [
  { re: /\beval\s*\(/, label: 'eval(' },
  { re: /new\s+Function\b/, label: 'new Function' },
  { re: /document\.cookie/, label: 'document.cookie' },
  { re: /serviceWorker/, label: 'service worker' },
];

for (const f of files) {
  const text = readFileSync(f.full, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const p of netPatterns) {
      // allow the string "https://" inside guide copy only if it is not load-bearing:
      // the contract forbids it anywhere, so flag everything.
      if (p.re.test(line)) fail(`${f.rel}:${i + 1} forbidden ${p.label}: ${line.trim().slice(0, 90)}`);
    }
    if (/\.(js|mjs|html)$/.test(f.rel)) {
      for (const p of behaviorPatterns) {
        if (p.re.test(line)) fail(`${f.rel}:${i + 1} forbidden ${p.label}`);
      }
    }
  });
}

// --- import/reference resolution ------------------------------------------
const fileSet = new Set(files.map((f) => f.rel));
function resolves(fromRel, spec) {
  if (spec.startsWith('/')) return fileSet.has(spec.slice(1));
  const base = posix.dirname(fromRel);
  const resolved = posix.normalize(posix.join(base, spec));
  return fileSet.has(resolved);
}

for (const f of files) {
  const text = readFileSync(f.full, 'utf8');
  if (/\.js$/.test(f.rel)) {
    for (const m of text.matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]/g)) {
      if (!m[1].startsWith('.')) fail(`${f.rel} bare import specifier: ${m[1]}`);
      else if (!resolves(f.rel, m[1])) fail(`${f.rel} unresolved import: ${m[1]}`);
    }
    for (const m of text.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      if (!m[1].startsWith('.')) fail(`${f.rel} bare dynamic import: ${m[1]}`);
      else if (!resolves(f.rel, m[1])) fail(`${f.rel} unresolved dynamic import: ${m[1]}`);
    }
  }
  if (/\.html$/.test(f.rel)) {
    for (const m of text.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
      const spec = m[1];
      if (spec.startsWith('#') || spec.startsWith('data:')) continue;
      if (!resolves(f.rel, spec)) fail(`${f.rel} unresolved reference: ${spec}`);
    }
  }
  if (/\.css$/.test(f.rel)) {
    for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      const spec = m[1];
      if (spec.startsWith('data:')) continue;
      if (!resolves(f.rel, spec)) fail(`${f.rel} unresolved css url(): ${spec}`);
    }
  }
}

// --- screenshots ------------------------------------------------------------
const shotFiles = existsSync(shotsRoot) ? walk(shotsRoot) : [];
if (shotFiles.length < 3 || shotFiles.length > 4) fail(`screenshots count ${shotFiles.length} (need 3-4)`);
for (const s of shotFiles) {
  if (s.size > 262144) fail(`${s.rel} is ${s.size} bytes (cap 262144)`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(png|jpe?g)$/i.test(s.rel)) fail(`bad screenshot name: ${s.rel}`);
}

// --- report -------------------------------------------------------------------
console.log(`app: ${files.length} files, ${totalBytes} bytes (caps: 993 files, 16777216 bytes)`);
console.log(`index.html: ${indexSize} bytes`);
console.log(`screenshots: ${shotFiles.length} files, ${shotFiles.reduce((t, s) => t + s.size, 0)} bytes`);
for (const n of notes) console.log(`note: ${n}`);
if (failures.length) {
  console.error(`\nFAILURES (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('\ncheck: all clean');
