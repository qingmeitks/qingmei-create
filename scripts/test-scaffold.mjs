import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const cliBin = path.resolve(projectRoot, 'dist/index.js');

if (!fs.existsSync(cliBin)) {
  console.error('❌ Built CLI not found at dist/index.js. Run "npm run build" first.');
  process.exit(1);
}

const rootPkg = JSON.parse(
  fs.readFileSync(path.resolve(projectRoot, 'package.json'), 'utf-8')
);
const baseEnv = { ...process.env, NO_UPDATE_NOTIFIER: '1' };

function runCli(args, cwd = projectRoot) {
  return spawnSync(process.execPath, [cliBin, ...args], {
    cwd,
    encoding: 'utf-8',
    env: baseEnv,
  });
}

function hasGit() {
  const res = spawnSync('git', ['--version'], { stdio: 'ignore' });
  return !res.error && res.status === 0;
}

const templates = [
  { framework: 'nestjs', lang: 'ts', pm: 'pnpm', install: 'pnpm install', dev: 'pnpm run start:dev' },
  { framework: 'express', lang: 'ts', pm: 'npm', install: 'npm install', dev: 'npm run dev' },
  { framework: 'express', lang: 'js', pm: 'yarn', install: 'yarn install', dev: 'yarn dev' },
  { framework: 'koa', lang: 'ts', pm: 'bun', install: 'bun install', dev: 'bun run dev' },
  { framework: 'koa', lang: 'js', pm: 'pnpm', install: 'pnpm install', dev: 'pnpm run dev' },
  { framework: 'fastify', lang: 'ts', pm: 'npm', install: 'npm install', dev: 'npm run dev' },
  { framework: 'fastify', lang: 'js', pm: 'yarn', install: 'yarn install', dev: 'yarn dev' },
  { framework: 'hono', lang: 'ts', pm: 'bun', install: 'bun install', dev: 'bun run dev' },
  { framework: 'hono', lang: 'js', pm: 'pnpm', install: 'pnpm install', dev: 'pnpm run dev' },
];

// Adjust expected dev command for bun non-NestJS ("bun dev")
for (const t of templates) {
  if (t.pm === 'bun' && t.framework !== 'nestjs') {
    t.dev = 'bun dev';
  }
}

console.log('🧪 Starting E2E CLI tests for all 9 templates and edge cases...\n');

const tempOutputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-e2e-'));

try {
  // 1. Scaffold all 9 templates via the real built CLI
  for (const t of templates) {
    const targetName = `demo-${t.framework}-${t.lang}`;
    const targetDir = path.join(tempOutputDir, targetName);
    const templateShorthand = `${t.framework}-${t.lang}`;

    const res = runCli([targetDir, '-t', templateShorthand, '-p', t.pm, '-y', '--no-git', '--offline']);
    assert.equal(res.status, 0, `[${templateShorthand}] failed:\n${res.stderr || res.stdout}`);

    const pkgPath = path.join(targetDir, 'package.json');
    assert.ok(fs.existsSync(pkgPath), `[${templateShorthand}] missing package.json`);
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    assert.equal(pkg.name, targetName, `[${templateShorthand}] unexpected pkg.name`);
    assert.equal(pkg.version, '0.1.0', `[${templateShorthand}] unexpected pkg.version`);

    assert.ok(fs.existsSync(path.join(targetDir, '.gitignore')), `[${templateShorthand}] missing .gitignore`);
    assert.ok(!fs.existsSync(path.join(targetDir, '_gitignore')), `[${templateShorthand}] _gitignore was not renamed`);
    assert.ok(!fs.existsSync(path.join(targetDir, '.git')), `[${templateShorthand}] .git should not exist with --no-git`);

    assert.ok(res.stdout.includes(t.install), `[${templateShorthand}] missing install cmd: ${t.install}`);
    assert.ok(res.stdout.includes(t.dev), `[${templateShorthand}] missing dev cmd: ${t.dev}`);

    console.log(`  ✔ [${templateShorthand}] (${t.pm}) scaffolded & verified.`);
  }

  // 2. CLI meta & validation flags
  const ver = runCli(['--version']);
  assert.equal(ver.status, 0);
  assert.equal(ver.stdout.trim(), `${rootPkg.name} v${rootPkg.version}`);

  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes('Usage:'));
  assert.ok(help.stdout.includes('--framework'));
  assert.ok(help.stdout.includes('--no-git'));
  assert.ok(help.stdout.includes('--offline'));

  const unknown = runCli(['--unknown-flag']);
  assert.equal(unknown.status, 1);
  assert.ok(unknown.stderr.includes('Unknown option'));

  const incompat = runCli(['-f', 'nestjs', '-l', 'js']);
  assert.equal(incompat.status, 1);
  assert.ok(incompat.stderr.includes('only supports: ts'));
  console.log('  ✔ CLI meta flags (--version, --help) & validation verified.');

  // 3. Non-empty directory protection & --overwrite
  const conflictDir = path.join(tempOutputDir, 'demo-express-ts');
  const sentinel = path.join(conflictDir, 'KEEP_ME.txt');
  fs.writeFileSync(sentinel, 'keep');

  const refused = runCli([conflictDir, '-t', 'express-ts', '-y', '--no-git', '--offline']);
  assert.equal(refused.status, 1);
  assert.ok(refused.stderr.includes('--overwrite'));
  assert.ok(fs.existsSync(sentinel), 'sentinel file should be preserved without --overwrite');

  const overwritten = runCli([conflictDir, '-t', 'hono-js', '-p', 'bun', '-y', '--overwrite', '--no-git', '--offline']);
  assert.equal(overwritten.status, 0, overwritten.stderr || overwritten.stdout);
  assert.ok(!fs.existsSync(sentinel), 'sentinel file should be cleared with --overwrite');
  const overwrittenPkg = JSON.parse(fs.readFileSync(path.join(conflictDir, 'package.json'), 'utf-8'));
  assert.ok(overwrittenPkg.dependencies?.hono);
  console.log('  ✔ Non-empty directory protection & --overwrite verified.');

  // 4. Target path pointing to an existing regular file
  const existingFile = path.join(tempOutputDir, 'not-a-dir.txt');
  fs.writeFileSync(existingFile, 'preserve');
  const fileRes = runCli([existingFile, '-t', 'express-js', '-y', '--no-git', '--offline']);
  assert.equal(fileRes.status, 1);
  assert.ok(fileRes.stderr.includes('not a directory'));
  assert.equal(fs.readFileSync(existingFile, 'utf-8'), 'preserve');
  console.log('  ✔ Existing file path conflict verified.');

  // 5. Target "." derives package name from cwd basename
  const dotDir = path.join(tempOutputDir, 'dot-project-name');
  fs.mkdirSync(dotDir, { recursive: true });
  const dotRes = runCli(['.', '-t', 'koa-js', '-y', '--no-git', '--offline'], dotDir);
  assert.equal(dotRes.status, 0, dotRes.stderr || dotRes.stdout);
  const dotPkg = JSON.parse(fs.readFileSync(path.join(dotDir, 'package.json'), 'utf-8'));
  assert.equal(dotPkg.name, 'dot-project-name');
  console.log('  ✔ Current directory (.) package name derivation verified.');

  // 6. Scoped package name preserved
  const scopedRes = runCli(['@my-org/my-api', '-t', 'fastify-ts', '-y', '--no-git', '--offline'], tempOutputDir);
  assert.equal(scopedRes.status, 0, scopedRes.stderr || scopedRes.stdout);
  const scopedPkg = JSON.parse(
    fs.readFileSync(path.join(tempOutputDir, '@my-org/my-api', 'package.json'), 'utf-8')
  );
  assert.equal(scopedPkg.name, '@my-org/my-api');
  console.log('  ✔ Scoped package name (@my-org/my-api) verified.');

  // 7. Git initialization when --no-git is NOT passed
  if (hasGit()) {
    const gitTarget = path.join(tempOutputDir, 'with-git');
    const gitRes = runCli([gitTarget, '-t', 'hono-js', '-y', '--offline']);
    assert.equal(gitRes.status, 0, gitRes.stderr || gitRes.stdout);
    assert.ok(fs.existsSync(path.join(gitTarget, '.git')), '.git should be initialized by default');
    console.log('  ✔ Default git initialization verified.');
  } else {
    console.log('  ↷ Skipping git init check (git not installed).');
  }

  console.log('\n🎉 All E2E CLI tests passed!\n');
} finally {
  fs.rmSync(tempOutputDir, { recursive: true, force: true });
}
