/**
 * update-worker.ts
 *
 * This script is spawned as a detached, un-referenced child process.
 * It silently checks for a newer package version and writes the result
 * to a local cache file so the parent CLI can read it on the next run.
 *
 * argv[2] = pkgName   e.g. "@qingmeitks/create"
 * argv[3] = cacheFile  absolute path to the JSON cache file
 */

import fs from 'node:fs';
import path from 'node:path';

const REGISTRIES = [
  'https://registry.npmjs.org',
  'https://registry.npmmirror.com',
];

const pkgName = process.argv[2];
const cacheFile = process.argv[3];

if (!pkgName || !cacheFile) process.exit(0);

async function fetchLatestVersion(registry: string, signal: AbortSignal): Promise<string> {
  const res = await fetch(`${registry}/${pkgName}/latest`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { version?: string };
  if (!data.version) throw new Error('no version');
  return data.version;
}

async function run() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  const tmpFile = `${cacheFile}.${process.pid}.tmp`;

  try {
    const version = await Promise.any(
      REGISTRIES.map((r) => fetchLatestVersion(r, controller.signal))
    );
    clearTimeout(timer);
    controller.abort();

    // Ensure cache directory exists and write atomically via temp file + rename
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({ latestVersion: version, checkedAt: Date.now() }),
      'utf-8'
    );
    fs.renameSync(tmpFile, cacheFile);
  } catch {
    // Network error / timeout — do nothing, keep old cache
    clearTimeout(timer);
    controller.abort();
    try {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    } catch {
      // Ignore cleanup error
    }
  }
}

run().then(() => process.exit(0)).catch(() => process.exit(0));
