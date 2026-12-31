import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import type { PackageManagerType } from './types.js';

export function formatTargetDir(targetDir: string | undefined): string | undefined {
  return targetDir?.trim().replace(/[/\\]+$/g, '');
}

export function isValidPackageName(projectName: string): boolean {
  return /^(?:@[a-z0-9-*~][a-z0-9-*._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(
    projectName
  );
}

export function toValidPackageName(projectName: string): string {
  return projectName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^[._]+/, '')
    .replace(/[^a-z0-9-~]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolvePackageName(
  targetDir: string,
  fullTargetDir: string,
  fallbackName: string
): string {
  let candidate = '';

  if (targetDir === '.') {
    candidate = toValidPackageName(path.basename(fullTargetDir));
  } else if (isValidPackageName(targetDir)) {
    candidate = targetDir;
  } else if (targetDir.startsWith('@')) {
    const parts = targetDir.split('/');
    if (parts.length === 2 && parts[0].length > 1 && parts[1].length > 0) {
      const scope = toValidPackageName(parts[0].slice(1));
      const name = toValidPackageName(parts[1]);
      if (scope && name) {
        candidate = `@${scope}/${name}`;
      }
    }
  }

  if (!candidate) {
    candidate = toValidPackageName(path.basename(fullTargetDir));
  }

  return candidate && isValidPackageName(candidate) ? candidate : fallbackName;
}

export function isFilePath(targetPath: string): boolean {
  return fs.existsSync(targetPath) && !fs.statSync(targetPath).isDirectory();
}

export function isEmptyDir(dirPath: string): boolean {
  if (!fs.existsSync(dirPath)) {
    return true;
  }
  if (!fs.statSync(dirPath).isDirectory()) {
    return false;
  }
  const files = fs.readdirSync(dirPath);
  return files.length === 0 || (files.length === 1 && files[0] === '.git');
}

export function emptyDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    return;
  }
  for (const file of fs.readdirSync(dir)) {
    if (file === '.git') {
      continue;
    }
    fs.rmSync(path.resolve(dir, file), { recursive: true, force: true });
  }
}

export function copyDir(srcDir: string, destDir: string): void {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    if (file === '.git') {
      continue;
    }
    const srcFile = path.resolve(srcDir, file);
    const destFile = path.resolve(
      destDir,
      file === '_gitignore' ? '.gitignore' : file
    );
    const stat = fs.statSync(srcFile);
    if (stat.isDirectory()) {
      copyDir(srcFile, destFile);
    } else {
      fs.copyFileSync(srcFile, destFile);
    }
  }
}

export function pkgFromUserAgent(
  userAgent: string | undefined
): PackageManagerType | undefined {
  if (!userAgent) return undefined;
  const pkgSpec = userAgent.split(' ')[0];
  const pkgName = pkgSpec.split('/')[0];
  if (['pnpm', 'npm', 'yarn', 'bun'].includes(pkgName)) {
    return pkgName as PackageManagerType;
  }
  return undefined;
}

export function runInstall(
  packageManager: PackageManagerType,
  targetDir: string
): boolean {
  const result = spawnSync(packageManager, ['install'], {
    cwd: targetDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return !result.error && result.status === 0;
}

/**
 * Safely initializes a git repository if the target directory is not
 * already inside an existing git work tree.
 * Returns true if git was initialized, false otherwise.
 */
export function tryGitInit(targetDir: string): boolean {
  try {
    // 1. Check if already inside an existing git work tree
    execSync('git rev-parse --is-inside-work-tree', {
      cwd: targetDir,
      stdio: 'ignore',
    });
    return false; // Already inside a git repository, skip to avoid nested repos
  } catch {
    // Not inside a git repository, proceed to initialize
    try {
      execSync('git init -b main', {
        cwd: targetDir,
        stdio: 'ignore',
      });
      return true;
    } catch {
      try {
        // Fallback for older git versions that don't support -b flag
        execSync('git init', {
          cwd: targetDir,
          stdio: 'ignore',
        });
        return true;
      } catch {
        return false;
      }
    }
  }
}
