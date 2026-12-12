// Cinder Sigil 3D — dossier entrypoint (written fresh from the vendor interface).
// Copies game/ + screenshots/ into the output dir and writes dossier.json
// with buildDossier, exactly as the kit's vendor module defines it.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const HERE = resolve(import.meta.dirname ?? '.');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  mkdirSync(OUT, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    const src = join(HERE, name);
    const dst = join(OUT, name);
    if (!existsSync(src)) throw new Error(`missing ${name}/ next to main.ts`);
    rmSync(dst, { recursive: true, force: true });
    cpSync(src, dst, { recursive: true });
  }
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  if (dossier.length > DOSSIER_MAX_BYTES) {
    console.error(`dossier too large: ${dossier.length} > ${DOSSIER_MAX_BYTES}`);
    process.exit(1);
  }
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`dossier.json written: ${dossier.length} bytes (${DOSSIER_MAX_IMAGES} images max, index.html max ${INDEX_HTML_MAX_BYTES} B, path max ${GAME_PATH_MAX_BYTES} B)`);
}

main();
