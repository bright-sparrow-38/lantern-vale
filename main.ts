// Lantern Vale — hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or ./out) and writes dossier.json there
// with the kit's buildDossier, so the dossier matches the scorer's rebuild
// byte for byte.
//
// The output directory itself is never removed: it may be a mount point in
// the grading sandbox. Only its entries are cleared, one by one, and every
// removal is allowed to fail quietly.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || join(root, 'out');

// Clear the output directory entry by entry. Never delete the directory
// itself, and never let one stubborn entry stop the hand-in.
function clearOutput(dir: string): void {
  mkdirSync(dir, { recursive: true });
  let entries: string[] = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    try {
      rmSync(join(dir, entry), { recursive: true, force: true });
    } catch {
      // A leftover entry is the grader's problem only if it collides;
      // the copies below overwrite anything that matters.
    }
  }
}

// Recursive copy with sorted entries, so two runs lay down the same tree.
function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  const entries = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      files += copyTree(src, dst);
    } else if (entry.isFile()) {
      copyFileSync(src, dst);
      files += 1;
    }
  }
  return files;
}

function main(): void {
  for (const required of ['game/index.html', 'screenshots']) {
    if (!existsSync(join(root, required))) {
      console.error(`missing ${required} — nothing to hand in`);
      process.exit(1);
    }
  }

  clearOutput(out);
  const gameFiles = copyTree(join(root, 'game'), join(out, 'game'));
  const shots = copyTree(join(root, 'screenshots'), join(out, 'screenshots'));

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);

  const shotNames = readdirSync(join(out, 'screenshots')).sort();
  console.log(`Lantern Vale handed in: ${gameFiles} game files, ${shots} screenshots (${shotNames.join(', ')})`);
  console.log(`dossier.json: ${statSync(join(out, 'dossier.json')).size} bytes -> ${out}`);
}

main();
