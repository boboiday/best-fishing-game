// Lanternfin Lagoon — packaging entry point.
// Copies the static game and its screenshots to the output directory,
// then asks the bundled helper to assemble the dossier describing them.
import { access, cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function copyTree(name) {
  const from = join(here, name);
  const to = join(outputDir, name);
  try {
    await access(from);
  } catch {
    throw new Error(`expected a "${name}" folder beside main.ts, but none was found`);
  }
  await cp(from, to, { recursive: true, force: true });
  return to;
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  await copyTree("game");
  await copyTree("screenshots");
  const dossierBytes = buildDossier(outputDir, caps);
  await writeFile(join(outputDir, "dossier.json"), dossierBytes);
  console.log(`Lanternfin Lagoon packaged into ${outputDir}`);
}

main().catch((error) => {
  console.error("Packaging Lanternfin Lagoon failed:", error?.message || error);
  process.exitCode = 1;
});
