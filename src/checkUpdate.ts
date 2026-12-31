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
import type { PackageManagerType } from './types.js';
import { pkgFromUserAgent } from './utils.js';

export interface UpdateCommandContext {
  userAgent?: string;
  npmCommand?: string;
  execPath?: string;
}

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

/** Minimum interval before spawning a background refresh worker (6 hours). */
const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;

function isEnvFlagEnabled(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized !== '' && normalized !== '0' && normalized !== 'false';
}

function isUpdateCheckDisabled(): boolean {
  return (
    isEnvFlagEnabled(process.env.CI) ||
    isEnvFlagEnabled(process.env.NO_UPDATE_NOTIFIER)
  );
}

function getCachePath(pkgName: string): string {
  const safeName = pkgName.replace(/[@/]/g, '_').replace(/^_/, '');
  const baseCacheDir =
    process.env.XDG_CACHE_HOME ||
    (process.platform === 'win32' && process.env.LOCALAPPDATA
      ? process.env.LOCALAPPDATA
      : path.join(os.homedir(), '.cache'));
  return path.join(baseCacheDir, safeName, 'update-check.json');
}

function shouldRefreshCache(cachePath: string): boolean {
  try {
    const raw = fs.readFileSync(cachePath, 'utf-8');
    const cache = JSON.parse(raw) as Partial<CacheData>;
    if (typeof cache.checkedAt !== 'number' || !Number.isFinite(cache.checkedAt)) {
      return true;
    }
    return Date.now() - cache.checkedAt >= REFRESH_INTERVAL_MS;
  } catch {
    return true;
  }
}

/**
 * Read the local cache and return update info instantly (sync, no network).
 */
export function readUpdateCache(pkgName: string, currentVersion: string): UpdateInfo {
  if (isUpdateCheckDisabled()) {
    return { hasUpdate: false, currentVersion };
  }

  const cachePath = getCachePath(pkgName);
  try {
    const raw = fs.readFileSync(cachePath, 'utf-8');
    const cache: CacheData = JSON.parse(raw);

    // Ignore stale cache
    if (
      typeof cache.checkedAt !== 'number' ||
      !Number.isFinite(cache.checkedAt) ||
      Date.now() - cache.checkedAt > CACHE_TTL_MS
    ) {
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
  if (isUpdateCheckDisabled()) return;

  const cachePath = getCachePath(pkgName);
  if (!shouldRefreshCache(cachePath)) return;

  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const workerPath = path.resolve(__dirname, 'update-worker.js');

    if (!fs.existsSync(workerPath)) return;

    const child = spawn(process.execPath, [workerPath, pkgName, cachePath], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  } catch {
    // Spawning failed — silently ignore
  }
}

interface ParsedSemVer {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

function parseSemVer(version: string): ParsedSemVer | null {
  if (typeof version !== 'string') return null;
  const cleaned = version.trim().replace(/^v/, '').split('+')[0];
  const match = cleaned.match(
    /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/
  );
  if (!match) return null;

  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  if (![major, minor, patch].every(Number.isSafeInteger)) return null;

  const prerelease = match[4] ? match[4].split('.') : [];
  return { major, minor, patch, prerelease };
}

export function isNewerVersion(latest: string, current: string): boolean {
  const l = parseSemVer(latest);
  const c = parseSemVer(current);
  if (!l || !c) return false;

  // Do not notify a stable release to upgrade to a prerelease
  if (l.prerelease.length > 0 && c.prerelease.length === 0) {
    return false;
  }

  if (l.major !== c.major) return l.major > c.major;
  if (l.minor !== c.minor) return l.minor > c.minor;
  if (l.patch !== c.patch) return l.patch > c.patch;

  // Core versions are equal: compare prerelease per SemVer 2.0.0
  if (l.prerelease.length === 0 && c.prerelease.length > 0) return true;
  if (l.prerelease.length > 0 && c.prerelease.length === 0) return false;
  if (l.prerelease.length === 0 && c.prerelease.length === 0) return false;

  const len = Math.min(l.prerelease.length, c.prerelease.length);
  for (let i = 0; i < len; i++) {
    const lId = l.prerelease[i];
    const cId = c.prerelease[i];
    if (lId === cId) continue;

    const lIsNum = /^\d+$/.test(lId);
    const cIsNum = /^\d+$/.test(cId);
    if (lIsNum && cIsNum) {
      return Number(lId) > Number(cId);
    }
    if (lIsNum !== cIsNum) {
      // Numeric identifiers have lower precedence than non-numeric identifiers
      return !lIsNum && cIsNum;
    }
    return lId > cId;
  }

  return l.prerelease.length > c.prerelease.length;
}

/**
 * Detect how the CLI was invoked and return the most helpful update command:
 * - Ephemeral create/dlx/npx runs → `<pm> create @scope@latest`
 * - Global installs → package-manager-specific global upgrade command
 */
export function getUpdateCommand(
  pkgName: string,
  context: UpdateCommandContext = {}
): string {
  const userAgent =
    context.userAgent !== undefined
      ? context.userAgent
      : process.env.npm_config_user_agent;
  const npmCommand = (
    context.npmCommand !== undefined
      ? context.npmCommand
      : process.env.npm_command
  )
    ?.trim()
    .toLowerCase();
  const rawExecPath =
    context.execPath !== undefined
      ? context.execPath
      : process.argv[1] || fileURLToPath(import.meta.url);
  const execPath = rawExecPath.replace(/\\/g, '/').toLowerCase();

  let pm: PackageManagerType | undefined = pkgFromUserAgent(userAgent);
  if (!pm) {
    if (execPath.includes('/pnpm/') || execPath.includes('/.local/share/pnpm')) {
      pm = 'pnpm';
    } else if (execPath.includes('/.bun/') || execPath.includes('/bunx-')) {
      pm = 'bun';
    } else if (execPath.includes('/.yarn/') || execPath.includes('/yarn/')) {
      pm = 'yarn';
    } else {
      pm = 'npm';
    }
  }

  const isEphemeral =
    npmCommand === 'init' ||
    npmCommand === 'exec' ||
    execPath.includes('/_npx/') ||
    execPath.includes('/dlx/') ||
    execPath.includes('/pnpm/dlx') ||
    execPath.includes('/bunx-') ||
    execPath.includes('/.bun/install/cache/') ||
    execPath.includes('/xfs-');

  if (isEphemeral) {
    const scopedCreate = pkgName.match(/^(@[^/]+)\/create$/);
    const createSpec = scopedCreate
      ? `${scopedCreate[1]}@latest`
      : `${pkgName}@latest`;
    return `${pm} create ${createSpec}`;
  }

  switch (pm) {
    case 'pnpm':
      return `pnpm add -g ${pkgName}`;
    case 'yarn':
      return `yarn global add ${pkgName}`;
    case 'bun':
      return `bun add -g ${pkgName}`;
    case 'npm':
    default:
      return `npm i -g ${pkgName}`;
  }
}
