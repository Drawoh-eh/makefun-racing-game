// Package the game and its screenshots into the dossier the Makefun judge reads.
// Run locally with `MAKEFUN_OUTPUT_DIR=out node main.ts` to write the hand-in under out/.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function prepareSubmission(): void {
  mkdirSync(outputDirectory, { recursive: true });
  cpSync(join(sourceDirectory, 'game'), join(outputDirectory, 'game'), { recursive: true });

  const screenshotsTarget = join(outputDirectory, 'screenshots');
  mkdirSync(screenshotsTarget, { recursive: true });
  const screenshotsSource = join(sourceDirectory, 'screenshots');
  if (existsSync(screenshotsSource)) cpSync(screenshotsSource, screenshotsTarget, { recursive: true });
}

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function describeGameRefusals(root: string, caps: DossierCaps): string[] {
  const reasons: string[] = [];
  const gameDirectory = join(root, 'game');
  let rootIsDirectory = false;

  try {
    rootIsDirectory = lstatSync(gameDirectory).isDirectory();
  } catch {
    // The missing-tree case is described below, along with a present non-directory.
  }

  if (!rootIsDirectory) {
    reasons.push('dossier: game/ is missing or not a directory');
  } else {
    const maxEntries = caps.game_max_files ?? Number.POSITIVE_INFINITY;
    const maxBytes = caps.game_max_bytes ?? Number.POSITIVE_INFINITY;
    const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
    const fileSizes: { path: string; bytes: number }[] = [];
    const folders: string[] = [];
    const overlongPaths: { path: string; bytes: number }[] = [];
    const pending = [''];
    let entryCount = 0;

    while (pending.length > 0) {
      const relativeFolder = pending.pop()!;
      const absoluteFolder = relativeFolder === '' ? gameDirectory : join(gameDirectory, relativeFolder);
      let children;
      try {
        children = readdirSync(absoluteFolder, { withFileTypes: true });
      } catch (error) {
        reasons.push(`dossier: game/${relativeFolder ? `${relativeFolder}/` : ''} cannot be read (${(error as Error).message})`);
        continue;
      }

      for (const child of children) {
        const relativePath = relativeFolder ? `${relativeFolder}/${child.name}` : child.name;
        const shownPath = `game/${relativePath}`;
        const pathBytes = Buffer.byteLength(relativePath);
        if (pathBytes > maxPathBytes) overlongPaths.push({ path: shownPath, bytes: pathBytes });

        let details;
        try {
          details = lstatSync(join(gameDirectory, relativePath));
        } catch {
          reasons.push(`dossier: ${shownPath} cannot be read`);
          continue;
        }

        entryCount++;
        if (details.isDirectory()) {
          folders.push(relativePath);
          pending.push(relativePath);
        } else if (details.isFile()) {
          fileSizes.push({ path: relativePath, bytes: details.size });
        } else {
          reasons.push(`dossier: ${shownPath} is a symbolic link or special file`);
        }
      }
    }

    for (const item of overlongPaths) {
      reasons.push(`dossier cap: ${item.path} has a ${item.bytes}-byte path (maximum ${maxPathBytes} bytes)`);
    }

    if (entryCount > maxEntries) {
      reasons.push(`dossier cap: game/ contains ${entryCount} files and directories (maximum ${maxEntries})`);
    }

    const totalBytes = fileSizes.reduce((sum, item) => sum + item.bytes, 0);
    if (totalBytes > maxBytes) {
      reasons.push(`dossier cap: game/ files total ${totalBytes} bytes (maximum ${maxBytes})`);
    }

    const page = fileSizes.find((item) => item.path === 'index.html');
    if (folders.includes('index.html')) {
      reasons.push('dossier: game/index.html is a directory, not the page');
    } else if (page === undefined) {
      reasons.push('dossier: game/index.html is missing');
    } else if (page.bytes > INDEX_HTML_MAX_BYTES) {
      reasons.push(`dossier cap: game/index.html is ${page.bytes} bytes (maximum ${INDEX_HTML_MAX_BYTES})`);
    }
  }

  return reasons;
}

function describeScreenshotRefusals(root: string, caps: DossierCaps): string[] {
  const reasons: string[] = [];
  const folder = join(root, 'screenshots');
  let isDirectory = false;

  try {
    isDirectory = lstatSync(folder).isDirectory();
  } catch {
    // Report a missing screenshots directory below.
  }

  if (!isDirectory) {
    reasons.push('dossier: screenshots/ is missing or not a directory');
    return reasons;
  }

  let pictures;
  try {
    pictures = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    reasons.push(`dossier: screenshots/ cannot be read (${(error as Error).message})`);
    return reasons;
  }

  const limit = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const perImageLimit = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (pictures.length === 0) reasons.push('dossier: screenshots/ contains no image (0 eligible files)');
  if (pictures.length > limit) {
    reasons.push(`dossier cap: screenshots/ contains ${pictures.length} files (maximum ${limit})`);
  }

  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of pictures) {
    const path = join(folder, name);
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('.') || name.startsWith('-')) {
      reasons.push(`dossier: screenshots/${name} has an invalid name (${name.length} characters; use 1 to 128 letters, digits, dots, underscores or hyphens, not beginning with dot or hyphen)`);
    }

    let bytesOnDisk: number;
    try {
      bytesOnDisk = lstatSync(path).size;
    } catch (error) {
      reasons.push(`dossier: screenshots/${name} cannot be read (${(error as Error).message})`);
      continue;
    }
    if (bytesOnDisk > perImageLimit) {
      reasons.push(`dossier cap: screenshots/${name} is ${bytesOnDisk} bytes (maximum ${perImageLimit})`);
    }

    const header = Buffer.alloc(8);
    let descriptor: number | undefined;
    try {
      descriptor = openSync(path, 'r');
      readSync(descriptor, header, 0, header.length, 0);
    } catch (error) {
      reasons.push(`dossier: screenshots/${name} cannot be read (${(error as Error).message})`);
      continue;
    } finally {
      if (descriptor !== undefined) closeSync(descriptor);
    }

    const isPng = header.equals(pngHeader);
    const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    if (!isPng && !isJpeg) reasons.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG by its first bytes`);
  }

  return reasons;
}

function collectRefusals(root: string, caps: DossierCaps): string[] {
  return [...describeGameRefusals(root, caps), ...describeScreenshotRefusals(root, caps)];
}

function formatRefusal(error: DossierError, root: string, caps: DossierCaps): string {
  let reasons: string[] = [];
  try {
    reasons = collectRefusals(root, caps);
  } catch {
    // If the tree changes during inspection, the library's message still records its refusal.
  }

  const report = reasons.length > 0
    ? [`Submission refused for ${reasons.length} reason${reasons.length === 1 ? '' : 's'}:`, ...reasons.map((reason) => `  ${reason}`)]
    : ['Submission refused; no additional filesystem issue could be measured.'];
  report.push(`buildDossier: ${error.message}`);
  return report.join('\n');
}

function main(): void {
  prepareSubmission();
  try {
    const dossier = buildDossier(outputDirectory, dossierCaps);
    writeFileSync(join(outputDirectory, 'dossier.json'), dossier);
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(formatRefusal(error, outputDirectory, dossierCaps));
    process.exitCode = 1;
  }
}

main();
