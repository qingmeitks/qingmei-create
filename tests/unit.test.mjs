import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import prompts from 'prompts';
import {
  compareSemVer,
  extractRangeInfo,
  pickBestVersion,
} from '../scripts/update-blueprints.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const testDistDir = path.resolve(projectRoot, '.test-dist');
const tscBin = path.resolve(projectRoot, 'node_modules/typescript/bin/tsc');

fs.rmSync(testDistDir, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [tscBin, '--outDir', testDistDir, '--declaration', 'false'],
  { cwd: projectRoot, stdio: 'inherit' }
);
process.on('exit', () => {
  fs.rmSync(testDistDir, { recursive: true, force: true });
});

const utils = await import(pathToFileURL(path.join(testDistDir, 'utils.js')).href);
const cli = await import(pathToFileURL(path.join(testDistDir, 'cli.js')).href);
const checkUpdate = await import(
  pathToFileURL(path.join(testDistDir, 'checkUpdate.js')).href
);
const config = await import(pathToFileURL(path.join(testDistDir, 'config.js')).href);
const official = await import(
  pathToFileURL(path.join(testDistDir, 'official.js')).href
);
const promptsModule = await import(
  pathToFileURL(path.join(testDistDir, 'prompts.js')).href
);

describe('utils', () => {
  it('formatTargetDir trims whitespace and trailing slashes', () => {
    assert.equal(utils.formatTargetDir('  my-app///  '), 'my-app');
    assert.equal(utils.formatTargetDir('my-app\\\\'), 'my-app');
    assert.equal(utils.formatTargetDir('apps/api/'), 'apps/api');
    assert.equal(utils.formatTargetDir(undefined), undefined);
  });

  it('isValidPackageName validates npm package names', () => {
    assert.equal(utils.isValidPackageName('my-app'), true);
    assert.equal(utils.isValidPackageName('@scope/my-app'), true);
    assert.equal(utils.isValidPackageName('My App'), false);
    assert.equal(utils.isValidPackageName('.hidden'), false);
    assert.equal(utils.isValidPackageName(''), false);
  });

  it('toValidPackageName normalizes invalid characters', () => {
    assert.equal(utils.toValidPackageName('My App'), 'my-app');
    assert.equal(utils.toValidPackageName('..foo'), 'foo');
    assert.equal(utils.toValidPackageName('___'), '');
    assert.equal(utils.toValidPackageName('  Hello_World!!  '), 'hello-world');
    assert.equal(utils.toValidPackageName('foo--bar-'), 'foo--bar');
  });

  it('resolvePackageName handles current dir, nested paths, scoped names, and fallbacks', () => {
    const cwd = process.cwd();
    assert.equal(
      utils.resolvePackageName('.', '/tmp/my-current-dir', 'fallback'),
      'my-current-dir'
    );
    assert.equal(
      utils.resolvePackageName('./', '/tmp/my-current-dir', 'fallback'),
      'my-current-dir'
    );
    assert.equal(
      utils.resolvePackageName('apps/my-api', '/tmp/apps/my-api', 'fallback'),
      'my-api'
    );
    assert.equal(
      utils.resolvePackageName('@scope/pkg', path.resolve(cwd, '@scope/pkg'), 'fallback'),
      '@scope/pkg'
    );
    assert.equal(
      utils.resolvePackageName(
        '@My Scope/My App',
        path.resolve(cwd, '@My Scope/My App'),
        'fallback'
      ),
      '@my-scope/my-app'
    );
    assert.equal(
      utils.resolvePackageName('My App', path.resolve(cwd, 'My App'), 'fallback'),
      'my-app'
    );
    assert.equal(
      utils.resolvePackageName('___', path.resolve(cwd, '___'), 'fallback'),
      'fallback'
    );
    assert.equal(
      utils.resolvePackageName('foo///', path.resolve(cwd, 'foo'), 'fallback'),
      'foo'
    );
  });

  it('isFilePath and isEmptyDir handle dirs, .git-only dirs, and regular files', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-utils-'));
    try {
      const regularFile = path.join(tmp, 'file.txt');
      fs.writeFileSync(regularFile, 'content');

      assert.equal(utils.isFilePath(regularFile), true);
      assert.equal(utils.isFilePath(tmp), false);
      assert.equal(utils.isFilePath(path.join(tmp, 'missing')), false);

      assert.equal(utils.isEmptyDir(path.join(tmp, 'missing')), true);
      assert.equal(utils.isEmptyDir(regularFile), false);

      const emptyDir = path.join(tmp, 'empty');
      fs.mkdirSync(emptyDir);
      assert.equal(utils.isEmptyDir(emptyDir), true);

      const gitOnly = path.join(tmp, 'git-only');
      fs.mkdirSync(path.join(gitOnly, '.git'), { recursive: true });
      assert.equal(utils.isEmptyDir(gitOnly), true);

      const nonEmpty = path.join(tmp, 'non-empty');
      fs.mkdirSync(nonEmpty);
      fs.writeFileSync(path.join(nonEmpty, 'a.txt'), 'a');
      assert.equal(utils.isEmptyDir(nonEmpty), false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('emptyDir clears files and subdirectories while preserving .git', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-empty-'));
    try {
      fs.mkdirSync(path.join(tmp, '.git'), { recursive: true });
      fs.writeFileSync(path.join(tmp, '.git', 'HEAD'), 'ref: refs/heads/main\n');
      fs.mkdirSync(path.join(tmp, 'sub'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'sub', 'nested.txt'), 'x');
      fs.writeFileSync(path.join(tmp, 'root.txt'), 'y');

      utils.emptyDir(tmp);
      assert.equal(fs.existsSync(path.join(tmp, '.git', 'HEAD')), true);
      assert.equal(fs.existsSync(path.join(tmp, 'sub')), false);
      assert.equal(fs.existsSync(path.join(tmp, 'root.txt')), false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('copyDir copies nested files, skips .git, and renames _gitignore to .gitignore', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-copy-'));
    try {
      const src = path.join(tmp, 'src');
      const dest = path.join(tmp, 'dest');
      fs.mkdirSync(path.join(src, '.git'), { recursive: true });
      fs.writeFileSync(path.join(src, '.git', 'HEAD'), 'ref: refs/heads/main\n');
      fs.mkdirSync(path.join(src, 'nested'), { recursive: true });
      fs.writeFileSync(path.join(src, '_gitignore'), 'node_modules\n');
      fs.writeFileSync(path.join(src, 'nested', 'index.js'), 'export {};\n');

      utils.copyDir(src, dest);
      assert.equal(fs.existsSync(path.join(dest, '.git')), false);
      assert.equal(fs.existsSync(path.join(dest, '.gitignore')), true);
      assert.equal(fs.existsSync(path.join(dest, '_gitignore')), false);
      assert.equal(
        fs.readFileSync(path.join(dest, 'nested', 'index.js'), 'utf-8'),
        'export {};\n'
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('pkgFromUserAgent recognizes supported package managers and rejects deno', () => {
    assert.equal(utils.pkgFromUserAgent('pnpm/9.0.0 node/v22.0.0'), 'pnpm');
    assert.equal(utils.pkgFromUserAgent('npm/10.0.0 node/v22.0.0'), 'npm');
    assert.equal(utils.pkgFromUserAgent('yarn/4.0.0 node/v22.0.0'), 'yarn');
    assert.equal(utils.pkgFromUserAgent('bun/1.1.0'), 'bun');
    assert.equal(utils.pkgFromUserAgent('deno/2.0.0'), undefined);
    assert.equal(utils.pkgFromUserAgent('unknown/1.0.0'), undefined);
    assert.equal(utils.pkgFromUserAgent(undefined), undefined);
  });
});

describe('cli', () => {
  it('parseCliArgs parses flags, inline values, template shorthand, and terminator', () => {
    assert.deepEqual(
      cli.parseCliArgs([
        'my-app',
        '--framework=express',
        '--language',
        'typescript',
        '--package-manager=bun',
        '-y',
      ]),
      {
        targetDir: 'my-app',
        framework: 'express',
        language: 'ts',
        packageManager: 'bun',
        yes: true,
        overwrite: false,
        noGit: false,
        install: false,
        offline: false,
        help: false,
        version: false,
      }
    );

    assert.deepEqual(
      cli.parseCliArgs([
        '-t',
        'template-koa-js',
        '--no-git',
        '--install',
        '--overwrite',
        '--',
        '-my-dir',
      ]),
      {
        targetDir: '-my-dir',
        framework: 'koa',
        language: 'js',
        yes: false,
        overwrite: true,
        noGit: true,
        install: true,
        offline: false,
        help: false,
        version: false,
      }
    );

    assert.equal(cli.parseCliArgs(['-f', 'nestjs', '--offline']).offline, true);
    assert.equal(cli.parseCliArgs(['-t', 'express-ts', '--builtin']).offline, true);

    assert.equal(cli.parseCliArgs(['-h']).help, true);
    assert.equal(cli.parseCliArgs(['--help', '--invalid']).help, true);
    assert.equal(cli.parseCliArgs(['-v']).version, true);
    assert.equal(cli.parseCliArgs(['--version', '-f', 'nope']).version, true);
  });

  it('parseCliArgs throws CliArgError for invalid or conflicting arguments', () => {
    const cases = [
      ['--unknown'],
      ['one', 'two'],
      ['-f'],
      ['--pm='],
      ['-f', 'django'],
      ['-l', 'python'],
      ['-p', 'deno'],
      ['-t', 'invalid'],
      ['-t', 'nestjs-js'],
      ['-f', 'nestjs', '-l', 'js'],
      ['-f', 'nestjs', '-t', 'express-ts'],
      ['-l', 'js', '-t', 'express-ts'],
    ];

    for (const argv of cases) {
      assert.throws(
        () => cli.parseCliArgs(argv),
        cli.CliArgError,
        `expected CliArgError for ${JSON.stringify(argv)}`
      );
    }
  });

  it('formatHelp includes package name, version, and documented flags', () => {
    const text = cli.formatHelp('@qingmeitks/create', '0.1.1');
    assert.ok(text.includes('@qingmeitks/create'));
    assert.ok(text.includes('v0.1.1'));
    for (const flag of [
      '--framework',
      '--lang',
      '--template',
      '--pm',
      '--yes',
      '--overwrite',
      '--no-git',
      '--install',
      '--offline',
      '--builtin',
      '--help',
      '--version',
    ]) {
      assert.ok(text.includes(flag), `missing ${flag} in help text`);
    }
  });
});

describe('checkUpdate', () => {
  it('isNewerVersion follows SemVer 2.0.0 rules', () => {
    assert.equal(checkUpdate.isNewerVersion('1.0.0', '0.9.9'), true);
    assert.equal(checkUpdate.isNewerVersion('0.2.0', '0.1.9'), true);
    assert.equal(checkUpdate.isNewerVersion('0.1.2', '0.1.1'), true);
    assert.equal(checkUpdate.isNewerVersion('v0.1.2', '0.1.1'), true);
    assert.equal(checkUpdate.isNewerVersion('0.1.2+build.42', '0.1.1'), true);
    assert.equal(checkUpdate.isNewerVersion('0.1.1', '0.1.1'), false);
    assert.equal(checkUpdate.isNewerVersion('0.1.0', '0.1.1'), false);
    assert.equal(checkUpdate.isNewerVersion('0.2.0', '0.2.0-beta.1'), true);
    assert.equal(checkUpdate.isNewerVersion('0.2.0-beta.1', '0.1.1'), false);
    assert.equal(checkUpdate.isNewerVersion('0.2.0-beta.1', '0.2.0'), false);
    assert.equal(checkUpdate.isNewerVersion('0.2.0-beta.10', '0.2.0-beta.2'), true);
    assert.equal(checkUpdate.isNewerVersion('0.2.0-beta.2', '0.2.0-beta.10'), false);
    assert.equal(checkUpdate.isNewerVersion('0.2.0-alpha', '0.2.0-1'), true);
    assert.equal(checkUpdate.isNewerVersion('not-a-version', '0.1.1'), false);
    assert.equal(checkUpdate.isNewerVersion('0.2', '0.1.1'), false);
  });

  it('readUpdateCache respects TTL, corrupt data, CI, and NO_UPDATE_NOTIFIER', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-cache-'));
    const prevXdg = process.env.XDG_CACHE_HOME;
    const prevCi = process.env.CI;
    const prevNoUpdate = process.env.NO_UPDATE_NOTIFIER;

    try {
      const pkgName = '@qingmeitks/create';
      const cacheFile = path.join(tmp, 'qingmeitks_create', 'update-check.json');
      process.env.XDG_CACHE_HOME = tmp;
      delete process.env.CI;
      delete process.env.NO_UPDATE_NOTIFIER;

      // Missing cache
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);

      // Corrupt JSON
      fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
      fs.writeFileSync(cacheFile, '{broken');
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);

      // Fresh cache with newer version
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({ latestVersion: '9.9.9', checkedAt: Date.now() })
      );
      assert.deepEqual(checkUpdate.readUpdateCache(pkgName, '0.1.1'), {
        hasUpdate: true,
        latestVersion: '9.9.9',
        currentVersion: '0.1.1',
      });

      // Fresh cache up-to-date
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({ latestVersion: '0.1.1', checkedAt: Date.now() })
      );
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);

      // Stale cache (> 24h)
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({
          latestVersion: '9.9.9',
          checkedAt: Date.now() - 25 * 60 * 60 * 1000,
        })
      );
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);

      // Env opt-out flags
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({ latestVersion: '9.9.9', checkedAt: Date.now() })
      );
      process.env.CI = 'true';
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);
      process.env.CI = 'false';
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, true);
      delete process.env.CI;

      process.env.NO_UPDATE_NOTIFIER = '1';
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, false);
      process.env.NO_UPDATE_NOTIFIER = '0';
      assert.equal(checkUpdate.readUpdateCache(pkgName, '0.1.1').hasUpdate, true);
    } finally {
      if (prevXdg === undefined) delete process.env.XDG_CACHE_HOME;
      else process.env.XDG_CACHE_HOME = prevXdg;
      if (prevCi === undefined) delete process.env.CI;
      else process.env.CI = prevCi;
      if (prevNoUpdate === undefined) delete process.env.NO_UPDATE_NOTIFIER;
      else process.env.NO_UPDATE_NOTIFIER = prevNoUpdate;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('spawnUpdateWorker skips fresh cache and opt-out env, spawns when stale', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-worker-'));
    const cacheHome = path.join(tmp, 'cache');
    const workerTestDir = path.join(tmp, 'mod');
    const marker = path.join(tmp, 'spawned.txt');
    const prevXdg = process.env.XDG_CACHE_HOME;
    const prevCi = process.env.CI;
    const prevNoUpdate = process.env.NO_UPDATE_NOTIFIER;

    try {
      fs.mkdirSync(workerTestDir, { recursive: true });
      fs.writeFileSync(
        path.join(workerTestDir, 'package.json'),
        JSON.stringify({ type: 'module' })
      );
      fs.copyFileSync(
        path.join(testDistDir, 'checkUpdate.js'),
        path.join(workerTestDir, 'checkUpdate.js')
      );
      fs.copyFileSync(
        path.join(testDistDir, 'utils.js'),
        path.join(workerTestDir, 'utils.js')
      );
      fs.writeFileSync(
        path.join(workerTestDir, 'update-worker.js'),
        `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(marker)}, 'ok');\n`
      );
      const isolated = await import(
        pathToFileURL(path.join(workerTestDir, 'checkUpdate.js')).href
      );

      const pkgName = '@qingmeitks/create';
      const cacheFile = path.join(cacheHome, 'qingmeitks_create', 'update-check.json');
      fs.mkdirSync(path.dirname(cacheFile), { recursive: true });

      process.env.XDG_CACHE_HOME = cacheHome;
      delete process.env.CI;
      delete process.env.NO_UPDATE_NOTIFIER;

      // Fresh (< 6h) -> skip
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({ latestVersion: '9.9.9', checkedAt: Date.now() })
      );
      isolated.spawnUpdateWorker(pkgName);
      await new Promise((r) => setTimeout(r, 150));
      assert.equal(fs.existsSync(marker), false);

      // Stale (>= 6h) but opted out -> skip
      fs.writeFileSync(
        cacheFile,
        JSON.stringify({
          latestVersion: '9.9.9',
          checkedAt: Date.now() - 7 * 60 * 60 * 1000,
        })
      );
      process.env.NO_UPDATE_NOTIFIER = '1';
      isolated.spawnUpdateWorker(pkgName);
      await new Promise((r) => setTimeout(r, 150));
      assert.equal(fs.existsSync(marker), false);
      delete process.env.NO_UPDATE_NOTIFIER;

      // Stale (>= 6h) and enabled -> spawn
      isolated.spawnUpdateWorker(pkgName);
      await new Promise((r) => setTimeout(r, 250));
      assert.equal(fs.existsSync(marker), true);
    } finally {
      if (prevXdg === undefined) delete process.env.XDG_CACHE_HOME;
      else process.env.XDG_CACHE_HOME = prevXdg;
      if (prevCi === undefined) delete process.env.CI;
      else process.env.CI = prevCi;
      if (prevNoUpdate === undefined) delete process.env.NO_UPDATE_NOTIFIER;
      else process.env.NO_UPDATE_NOTIFIER = prevNoUpdate;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('getUpdateCommand adapts to package manager and global vs ephemeral runs', () => {
    const pkg = '@qingmeitks/create';

    // Ephemeral runs
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: 'npm/11.0.0 node/v24.0.0',
        npmCommand: 'init',
        execPath: '/usr/local/bin/create-qingmei',
      }),
      'npm create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: 'npm/11.0.0 node/v24.0.0',
        npmCommand: 'exec',
        execPath: '/tmp/foo',
      }),
      'npm create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: 'C:\\Users\\dev\\AppData\\Local\\npm-cache\\_npx\\abc\\node_modules\\.bin\\create-qingmei',
      }),
      'npm create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: 'pnpm/10.0.0 node/v24.0.0',
        npmCommand: '',
        execPath: '/Users/dev/.cache/pnpm/dlx/123/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'pnpm create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: 'yarn/4.0.0 node/v24.0.0',
        npmCommand: '',
        execPath: '/tmp/xfs-abc123/dlx-123/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'yarn create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: 'bun/1.2.0',
        npmCommand: '',
        execPath: '/tmp/bunx-501-@qingmeitks/create@latest/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'bun create @qingmeitks@latest'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: '/Users/dev/.bun/install/cache/@qingmeitks/create/dist/index.js',
      }),
      'bun create @qingmeitks@latest'
    );

    // Global installs
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: '/Users/dev/.local/share/pnpm/global/5/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'pnpm add -g @qingmeitks/create'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: 'C:\\Users\\dev\\AppData\\Local\\Yarn\\Data\\global\\node_modules\\@qingmeitks\\create\\dist\\index.js',
      }),
      'yarn global add @qingmeitks/create'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: '/Users/dev/.bun/install/global/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'bun add -g @qingmeitks/create'
    );
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: '/opt/homebrew/lib/node_modules/@qingmeitks/create/dist/index.js',
      }),
      'npm i -g @qingmeitks/create'
    );

    // Fallback default with empty context
    assert.equal(
      checkUpdate.getUpdateCommand(pkg, {
        userAgent: '',
        npmCommand: '',
        execPath: '',
      }),
      'npm i -g @qingmeitks/create'
    );

    // Non-scoped package fallback
    assert.equal(
      checkUpdate.getUpdateCommand('my-cli', {
        userAgent: 'pnpm/10.0.0',
        npmCommand: 'init',
        execPath: '',
      }),
      'pnpm create my-cli@latest'
    );
  });
});

describe('config', () => {
  it('PACKAGE_MANAGERS contains pnpm/npm/yarn/bun (no deno) with NestJS dev commands', () => {
    const names = config.PACKAGE_MANAGERS.map((p) => p.name);
    assert.deepEqual(names, ['pnpm', 'npm', 'yarn', 'bun']);

    for (const pm of config.PACKAGE_MANAGERS) {
      assert.ok(pm.commands.dev(true).includes('start:dev'), pm.name);
      assert.ok(!pm.commands.dev(false).includes('start:dev'), pm.name);
      assert.ok(pm.commands.dev(false).includes('dev'), pm.name);
    }
  });

  it('FRAMEWORKS declares all 5 frameworks with accurate language support', () => {
    const names = config.FRAMEWORKS.map((f) => f.name);
    assert.deepEqual(names, ['nestjs', 'express', 'koa', 'fastify', 'hono']);

    for (const fw of config.FRAMEWORKS) {
      if (fw.name === 'nestjs') {
        assert.deepEqual(fw.supportedLanguages, ['ts']);
      } else {
        assert.deepEqual(fw.supportedLanguages, ['ts', 'js']);
      }
    }
  });
});

describe('update-blueprints', () => {
  it('extractRangeInfo parses supported ranges and rejects invalid ones', () => {
    assert.deepEqual(extractRangeInfo('^5.2.1'), {
      prefix: '^',
      major: 5,
      version: '5.2.1',
    });
    assert.deepEqual(extractRangeInfo('~1.2.3'), {
      prefix: '~',
      major: 1,
      version: '1.2.3',
    });
    assert.deepEqual(extractRangeInfo('6.0.0'), {
      prefix: '',
      major: 6,
      version: '6.0.0',
    });
    assert.equal(extractRangeInfo('workspace:*'), null);
    assert.equal(extractRangeInfo('latest'), null);
  });

  it('compareSemVer compares major, minor, and patch numerically', () => {
    assert.ok(compareSemVer('5.2.10', '5.2.1') > 0);
    assert.ok(compareSemVer('5.2.1', '5.2.10') < 0);
    assert.equal(compareSemVer('5.2.1', '5.2.1'), 0);
    assert.ok(compareSemVer('6.0.0', '5.99.99') > 0);
  });

  it('pickBestVersion respects major lock, avoids substring bugs, and skips prereleases', () => {
    assert.equal(
      pickBestVersion(['5.2.1', '5.2.10', '6.0.0'], '^5.2.1'),
      '5.2.10'
    );
    assert.equal(
      pickBestVersion(['5.2.1', '5.2.10'], '^5.2.10'),
      null
    );
    assert.equal(
      pickBestVersion(['5.2.1', '5.3.0-beta.1'], '^5.2.1'),
      null
    );
    assert.equal(
      pickBestVersion(
        ['5.2.1', '5.2.10', '6.0.0', '7.0.0-alpha.1'],
        '^5.2.1',
        { allowMajor: true }
      ),
      '6.0.0'
    );
  });
});

describe('official', () => {
  it('isOfficialSupported returns true only for nestjs-ts and hono-ts', () => {
    assert.equal(official.isOfficialSupported('nestjs', 'ts'), true);
    assert.equal(official.isOfficialSupported('hono', 'ts'), true);
    assert.equal(official.isOfficialSupported('hono', 'js'), false);
    assert.equal(official.isOfficialSupported('express', 'ts'), false);
    assert.equal(official.isOfficialSupported('koa', 'ts'), false);
    assert.equal(official.isOfficialSupported('fastify', 'ts'), false);
  });

  it('buildOfficialCommand builds NestJS and Hono CLI invocations cleanly', () => {
    const nestPnpm = official.buildOfficialCommand({
      framework: 'nestjs',
      language: 'ts',
      targetDir: 'apps/my-nest',
      projectName: 'my-nest',
      packageManager: 'pnpm',
      noGit: true,
      install: false,
      yes: true,
    });
    assert.equal(nestPnpm.command, 'npx');
    assert.deepEqual(nestPnpm.args, [
      '--yes',
      '@nestjs/cli',
      'new',
      'my-nest',
      '--directory',
      'apps/my-nest',
      '--package-manager',
      'pnpm',
      '--skip-git',
      '--skip-install',
      '--no-observe',
      '--no-interactive',
    ]);
    assert.equal(nestPnpm.note, undefined);

    const nestBun = official.buildOfficialCommand({
      framework: 'nestjs',
      language: 'ts',
      targetDir: 'my-nest',
      projectName: 'my-nest',
      packageManager: 'bun',
      noGit: false,
      install: true,
      yes: false,
    });
    assert.ok(nestBun.args.includes('npm'));
    assert.ok(!nestBun.args.includes('--skip-git'));
    assert.ok(!nestBun.args.includes('--skip-install'));
    assert.ok(!nestBun.args.includes('--no-interactive'));
    assert.ok(nestBun.note && nestBun.note.includes('bun'));

    const honoNonInteractive = official.buildOfficialCommand({
      framework: 'hono',
      language: 'ts',
      targetDir: 'my-hono',
      projectName: 'my-hono',
      packageManager: 'yarn',
      noGit: false,
      install: false,
      yes: true,
    });
    assert.equal(honoNonInteractive.command, 'npx');
    assert.deepEqual(honoNonInteractive.args, [
      '--yes',
      'create-hono',
      'my-hono',
      '--template',
      'nodejs',
      '--pm',
      'yarn',
    ]);
    assert.equal(honoNonInteractive.stdinInput, 'n\n');

    const honoInstall = official.buildOfficialCommand({
      framework: 'hono',
      language: 'ts',
      targetDir: 'my-hono',
      projectName: 'my-hono',
      packageManager: 'pnpm',
      noGit: false,
      install: true,
      yes: true,
    });
    assert.ok(honoInstall.args.includes('--install'));
    assert.equal(honoInstall.stdinInput, undefined);

    assert.throws(() =>
      official.buildOfficialCommand({
        framework: 'express',
        language: 'ts',
        targetDir: 'my-express',
        projectName: 'my-express',
        packageManager: 'npm',
        noGit: true,
        install: false,
        yes: true,
      })
    );
  });
});

describe('prompts', () => {
  const runConfirmWithInput = async (question, input) => {
    const stdin = new PassThrough();
    const stdout = new PassThrough();
    stdout.columns = 80;

    let output = '';
    stdout.on('data', (chunk) => {
      output += chunk.toString('utf-8');
    });

    const promise = prompts({ ...question, stdin, stdout });
    await new Promise((resolve) => setTimeout(resolve, 10));
    const renderedBeforeSubmit = output;
    stdin.write(input);
    const result = await promise;
    stdin.end();
    stdout.end();

    return { result, renderedBeforeSubmit, output };
  };

  it('createConfirmPrompt attaches default-action hints', () => {
    assert.deepEqual(
      promptsModule.createConfirmPrompt('confirm', 'Ready to scaffold project?', true),
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Ready to scaffold project?',
        initial: true,
        yesOption: '(Y/n) - Default: Yes (Enter)',
        noOption: '(y/N) - Default: No (Enter)',
      }
    );

    assert.deepEqual(
      promptsModule.createConfirmPrompt('install', 'Install dependencies now?', false),
      {
        type: 'confirm',
        name: 'install',
        message: 'Install dependencies now?',
        initial: false,
        yesOption: '(Y/n) - Default: Yes (Enter)',
        noOption: '(y/N) - Default: No (Enter)',
      }
    );
  });

  it('renders default Yes/No hints and resolves Enter/explicit keys accurately', async () => {
    const defaultYes = await runConfirmWithInput(
      promptsModule.createConfirmPrompt('confirm', 'Ready to scaffold project?', true),
      '\r'
    );
    assert.ok(defaultYes.renderedBeforeSubmit.includes('(Y/n) - Default: Yes (Enter)'));
    assert.deepEqual(defaultYes.result, { confirm: true });
    assert.ok(defaultYes.output.includes('yes'));

    const defaultNo = await runConfirmWithInput(
      promptsModule.createConfirmPrompt('install', 'Install dependencies now?', false),
      '\r'
    );
    assert.ok(defaultNo.renderedBeforeSubmit.includes('(y/N) - Default: No (Enter)'));
    assert.deepEqual(defaultNo.result, { install: false });
    assert.ok(defaultNo.output.includes('no'));

    const overrideNo = await runConfirmWithInput(
      promptsModule.createConfirmPrompt('confirm', 'Ready to scaffold project?', true),
      'n'
    );
    assert.deepEqual(overrideNo.result, { confirm: false });
    assert.ok(overrideNo.output.includes('no'));

    const overrideYes = await runConfirmWithInput(
      promptsModule.createConfirmPrompt('install', 'Install dependencies now?', false),
      'y'
    );
    assert.deepEqual(overrideYes.result, { install: true });
    assert.ok(overrideYes.output.includes('yes'));
  });
});
