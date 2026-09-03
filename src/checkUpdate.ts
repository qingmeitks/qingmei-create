/**
 * checkUpdate.ts
 *
 * Implements the "update-notifier" pattern used by pnpm, vite, create-react-app, etc.:
 *
 *  1. On startup: synchronously read a local cache file (instant, no network).
 *     If the cache says a newer version exists → return it immediately.
 *
 *  2. After reading the cache: spawn a detached background worker that silently
 *     refreshes the cache in the background. The worker exits on its own and
 *     is .unref()'d so it never blocks the parent process from exiting.
 *
 * This means:
 *  - First run ever: no notification (cache is empty).
 *  - Every subsequent run: notification shown instantly from cache, cache refreshed silently.
 *  - User cancels (Ctrl+C): notification still shows because it's at the top.
 *  - Network issues: stale cache is kept, nothing breaks.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface UpdateInfo {
  hasUpdate: boolean;
  latestVersion?: string;
  currentVersion: string;
}

interface CacheData {
  latestVersion: string;
  checkedAt: number;
}

/** How long a cached result is considered fresh (24 hours). */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function getCachePath(pkgName: string): string {
  // e.g. ~/.cache/qingmei-create/update-check.json  (macOS/Linux)
  const safeName = pkgName.replace(/[@/]/g, '_').replace(/^_/, '');
  return path.join(os.homedir(), '.cache', safeName, 'update-check.json');
}

/**
 * Read the local cache and return update info instantly (sync, no network).
 */
export function readUpdateCache(pkgName: string, currentVersion: string): UpdateInfo {
  const cachePath = getCachePath(pkgName);
  try {
    const raw = fs.readFileSync(cachePath, 'utf-8');
    const cache: CacheData = JSON.parse(raw);

    // Ignore stale cache
    if (Date.now() - cache.checkedAt > CACHE_TTL_MS) {
      return { hasUpdate: false, currentVersion };
    }

    const hasUpdate = isNewerVersion(cache.latestVersion, currentVersion);
    return {
      hasUpdate,
      latestVersion: hasUpdate ? cache.latestVersion : undefined,
      currentVersion,
    };
  } catch {
    return { hasUpdate: false, currentVersion };
  }
}

/**
 * Spawn a detached background process to refresh the update cache.
 * The worker writes its result to the cache file and exits silently.
 * .unref() ensures it doesn't block the parent from exiting.
 */
export function spawnUpdateWorker(pkgName: string): void {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const workerPath = path.resolve(__dirname, 'update-worker.js');

    if (!fs.existsSync(workerPath)) return;

    const child = spawn(process.execPath, [workerPath, pkgName, getCachePath(pkgName)], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  } catch {
    // Spawning failed — silently ignore
  }
}

function isNewerVersion(latest: string, current: string): boolean {
  const parse = (v: string) => v.replace(/^v/, '').split('.').map(Number);
  const [lMaj = 0, lMin = 0, lPatch = 0] = parse(latest);
  const [cMaj = 0, cMin = 0, cPatch = 0] = parse(current);

  if (lMaj > cMaj) return true;
  if (lMaj === cMaj && lMin > cMin) return true;
  if (lMaj === cMaj && lMin === cMin && lPatch > cPatch) return true;
  return false;
}
