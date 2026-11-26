import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

export function outputDirectory(argv: string[], env: NodeJS.ProcessEnv): string {
  const flagIndex = argv.indexOf('--output');
  const inlineFlag = argv.find((arg) => arg.startsWith('--output='));
  const chosen = flagIndex !== -1 ? argv[flagIndex + 1] : inlineFlag ? inlineFlag.slice('--output='.length) : env.MAKEFUN_OUTPUT_DIR ?? '/output';
  if (!chosen || chosen.trim() === '') throw new Error('an output directory is required');
  const resolved = resolve(chosen);
  if (resolved === '/' || resolved === here.replace(/\/$/, '')) throw new Error(`refusing unsafe output directory: ${resolved}`);
  return resolved;
}

export function emptyDirectoryContents(directory: string): void {
  if (!existsSync(directory)) {
    mkdirSync(directory, { recursive: true });
    return;
  }
  if (!statSync(directory).isDirectory()) throw new Error(`${directory} is not a directory`);
  for (const entry of readdirSync(directory)) {
    rmSync(join(directory, entry), { recursive: true, force: true });
  }
}

export function copyEntryIntoOutput(sourceRoot: string, outputRoot: string): void {
  mkdirSync(outputRoot, { recursive: true });
  for (const name of ['app', 'screenshots']) {
    const target = join(outputRoot, name);
    emptyDirectoryContents(target);
    const source = join(sourceRoot, name);
    if (existsSync(source)) cpSync(source, target, { recursive: true });
  }
}

export function walkFiles(root: string, prefix = ''): string[] {
  if (!existsSync(root)) return [];
  const entries = readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const files: string[] = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = join(root, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(full, relative));
    else if (entry.isFile()) files.push(relative);
  }
  return files;
}

export function deterministicManifest(out: string): string[] {
  const rows: string[] = [];
  for (const section of ['app', 'screenshots']) {
    const root = join(out, section);
    const files = walkFiles(root);
    const bytes = files.reduce((total, file) => total + statSync(join(root, file)).size, 0);
    rows.push(`${section}: ${files.length} files, ${bytes} bytes`);
    for (const file of files.slice(0, 8)) rows.push(`  ${file} ${statSync(join(root, file)).size}`);
  }
  const dossier = join(out, 'dossier.json');
  const digest = createHash('sha256').update(readFileSync(dossier)).digest('hex');
  rows.push(`dossier.json: ${statSync(dossier).size} bytes, sha256 ${digest}`);
  return rows;
}

const out = outputDirectory(process.argv.slice(2), process.env);
copyEntryIntoOutput(here, out);
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
for (const line of deterministicManifest(out)) console.log(line);
