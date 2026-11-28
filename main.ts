// Gobble Run — a turkey escape game, make.fun entry (Node 22, standard library only).
//
// The game lives in game/ beside this file: plain static files (index.html plus its
// scripts and styles), no build step and nothing loaded over the network. This program
// hands it in: it copies game/ and screenshots/ to the output directory and writes
// /output/dossier.json with the vendored make.fun library, exactly as the kit's starter
// does. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Same caps the scorer's gate uses: text at most 160 KiB, at most 4 screenshots of at
// most 256 KiB each, game/ at most 993 files and directories and 48 MiB in all.
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
