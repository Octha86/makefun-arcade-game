// Nova Drift — entry for make.fun's "Make the best arcade game" bounty.
//
// The game is plain static files: game/index.html opens one self-contained
// canvas game (no libraries, no network requests) and screenshots/ holds
// four real JPEG renders of it being played, the first by name the cover.
//
// This program is the entry point the grader runs. It copies game/ and
// screenshots/ into the output directory and writes dossier.json there with
// the vendored make.fun library (vendor/makefun-game.ts stays exactly as the
// kit handed it out; only this file is ours).
//
// Try it the way the grader does, with MAKEFUN_OUTPUT_DIR standing in for
// /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// and play the game itself with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

// This file's folder, and where the staged entry goes.
const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps for this bounty, from the kit's RULES.txt.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

run();

function run(): void {
  mkdirSync(OUT, { recursive: true });
  cpSync(join(HERE, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  if (existsSync(join(HERE, 'screenshots'))) {
    cpSync(join(HERE, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  }

  const problems = auditEntry(OUT, CAPS);
  if (problems.length > 0) {
    console.error('dossier.json not written: the staged entry breaks ' + problems.length + ' rule(s):');
    for (const line of problems) console.error('  ' + line);
    process.exitCode = 1;
    return;
  }

  try {
    writeFileSync(join(OUT, 'dossier.json'), buildDossier(OUT, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('dossier.json not written: buildDossier refused the entry: ' + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

type EntryKind = 'file' | 'dir' | 'other';
interface Entry {
  rel: string;
  size: number;
  kind: EntryKind;
}

// A flat list of everything under a directory, paths relative to it.
function listTree(root: string): Entry[] {
  const found: Entry[] = [];
  const visit = (dir: string, prefix: string): void => {
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      const rel = prefix === '' ? name : prefix + '/' + name;
      const full = join(dir, name);
      let stat;
      try {
        stat = lstatSync(full);
      } catch {
        continue;
      }
      if (stat.isDirectory()) {
        found.push({ rel, size: 0, kind: 'dir' });
        visit(full, rel);
      } else if (stat.isFile()) {
        found.push({ rel, size: stat.size, kind: 'file' });
      } else {
        found.push({ rel, size: 0, kind: 'other' });
      }
    }
  };
  visit(root, '');
  return found;
}

function grouped(n: number): string {
  return n.toLocaleString('en-US');
}

// Every rule the staged entry breaks, one line each. This runs before
// buildDossier so a bad entry reports everything at once instead of
// stopping at the first refusal.
function auditEntry(out: string, caps: DossierCaps): string[] {
  const problems: string[] = [];

  const gameDir = join(out, 'game');
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing (it holds the static files, with index.html at its root)');
  } else {
    const entries = listTree(gameDir);
    const files = entries.filter((entry) => entry.kind === 'file');
    const totalBytes = files.reduce((sum, entry) => sum + entry.size, 0);
    for (const entry of entries) {
      if (Buffer.byteLength(entry.rel, 'utf8') > maxPath) {
        problems.push(`game/${entry.rel} has a path over ${grouped(maxPath)} bytes`);
      }
      if (entry.kind === 'other') {
        problems.push(`game/${entry.rel} is a link or special file (game/ holds plain files and directories only)`);
      }
    }
    if (entries.length > (caps.game_max_files ?? Infinity)) {
      problems.push(`game/ has ${grouped(entries.length)} entries (max ${grouped(caps.game_max_files ?? 0)})`);
    }
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      problems.push(`game/ totals ${grouped(totalBytes)} bytes (max ${grouped(caps.game_max_bytes ?? 0)})`);
    }
    const index = entries.find((entry) => entry.rel === 'index.html');
    if (!index) {
      problems.push('game/index.html is missing (the page a browser opens, at the root of game/)');
    } else if (index.kind === 'dir') {
      problems.push('game/index.html is a directory, not the page');
    } else if (index.kind === 'other') {
      problems.push('game/index.html is a link or special file, not the page');
    } else if (index.size > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${grouped(index.size)} bytes (max ${grouped(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotDir = join(out, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotDir)) {
    problems.push('screenshots/ is missing (it holds the screenshots, the first by name the cover)');
  } else {
    const names = readdirSync(shotDir).filter((name) => !name.startsWith('.')).sort();
    if (names.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) problems.push(`screenshots/ has ${grouped(names.length)} files (max ${grouped(maxShots)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const path = join(shotDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
        continue;
      }
      let size = 0;
      let head = Buffer.alloc(0);
      try {
        size = lstatSync(path).size;
        head = readFileSync(path).subarray(0, 8);
      } catch {
        problems.push(`screenshots/${name} disappeared while being read`);
        continue;
      }
      if (size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${grouped(size)} bytes (max ${grouped(maxShotBytes)})`);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  return problems;
}
