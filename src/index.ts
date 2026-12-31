import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bold,
  cyan,
  dim,
  green,
  red,
  yellow,
} from 'kolorist';
import {
  getUpdateCommand,
  readUpdateCache,
  spawnUpdateWorker,
} from './checkUpdate.js';
import { CliArgError, formatHelp, parseCliArgs } from './cli.js';
import { PACKAGE_MANAGERS } from './config.js';
import { isOfficialSupported, runOfficialScaffold } from './official.js';
import {
  promptFallbackToBuiltin,
  promptInstallDependencies,
  promptProjectSetup,
} from './prompts.js';
import { copyDir, emptyDir, runInstall, tryGitInit } from './utils.js';

declare const __PKG_NAME__: string | undefined;
declare const __PKG_VERSION__: string | undefined;

function getPkgMeta(): { name: string; version: string } {
  if (
    typeof __PKG_NAME__ !== 'undefined' &&
    typeof __PKG_VERSION__ !== 'undefined'
  ) {
    return { name: __PKG_NAME__, version: __PKG_VERSION__ };
  }

  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.resolve(__dirname, '../package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      name?: string;
      version?: string;
    };
    return {
      name: pkg.name || '@qingmeitks/create',
      version: pkg.version || '0.0.0',
    };
  } catch {
    return { name: '@qingmeitks/create', version: '0.0.0' };
  }
}

const { name: PKG_NAME, version: CURRENT_VERSION } = getPkgMeta();

/** Render a pnpm/vite-style bordered update notification box. */
function printUpdateBox(latestVersion: string, currentVersion: string): void {
  const updateCmd = getUpdateCommand(PKG_NAME);
  const line1 = `  Update available! ${dim(currentVersion)} → ${green(bold(latestVersion))}  `;
  const line2 = `  Run: ${cyan(updateCmd)}  `;
  const width = Math.max(line1.replace(/\x1b\[[0-9;]*m/g, '').length, line2.replace(/\x1b\[[0-9;]*m/g, '').length);
  const pad = (s: string) => {
    const visible = s.replace(/\x1b\[[0-9;]*m/g, '').length;
    return s + ' '.repeat(width - visible);
  };

  const top    = `╭${'─'.repeat(width)}╮`;
  const bottom = `╰${'─'.repeat(width)}╯`;

  console.log();
  console.log(yellow(top));
  console.log(yellow('│') + pad(line1) + yellow('│'));
  console.log(yellow('│') + pad(line2) + yellow('│'));
  console.log(yellow(bottom));
  console.log();
}

async function main() {
  let cliOptions;
  try {
    cliOptions = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof CliArgError) {
      console.error(`\n${red('✖')} ${err.message}\n`);
      process.exit(1);
    }
    throw err;
  }

  if (cliOptions.version) {
    console.log(`${PKG_NAME} v${CURRENT_VERSION}`);
    return;
  }

  if (cliOptions.help) {
    console.log(formatHelp(PKG_NAME, CURRENT_VERSION));
    return;
  }

  console.log();
  console.log(`${cyan(bold(PKG_NAME))} ${dim(`v${CURRENT_VERSION}`)}`);

  // ── Step 1: Instant cache read (no network, no blocking) ──────────────────
  // Show the notification right at the top, before any prompts.
  // Even if the user presses Ctrl+C immediately, they will still see it.
  const updateInfo = readUpdateCache(PKG_NAME, CURRENT_VERSION);
  if (updateInfo.hasUpdate && updateInfo.latestVersion) {
    printUpdateBox(updateInfo.latestVersion, CURRENT_VERSION);
  } else {
    console.log();
  }

  // ── Step 2: Spawn background worker to refresh cache for next run ─────────
  spawnUpdateWorker(PKG_NAME);

  // ── Step 3: Interactive or flag-driven project setup ──────────────────────
  const answers = await promptProjectSetup(cliOptions);
  if (!answers) {
    return;
  }

  const { framework, projectName, targetDir, language, packageManager, shouldEmptyDir } = answers;
  const fullTargetDir = path.resolve(process.cwd(), targetDir);
  const useOfficial = !cliOptions.offline && isOfficialSupported(framework, language);
  const existedBefore = fs.existsSync(fullTargetDir);
  let dirEmptied = false;

  if (useOfficial) {
    if (shouldEmptyDir) {
      emptyDir(fullTargetDir);
      dirEmptied = true;
    }

    const ok = runOfficialScaffold({
      framework,
      language,
      targetDir,
      projectName,
      packageManager,
      noGit: cliOptions.noGit,
      install: cliOptions.install,
      yes: cliOptions.yes,
    });
    if (ok) {
      return;
    }

    console.warn(
      `\n${yellow('⚠')} Official CLI failed (network/registry issue or interrupted).`
    );
    const shouldFallback =
      cliOptions.yes || !process.stdin.isTTY
        ? true
        : await promptFallbackToBuiltin();

    if (!shouldFallback) {
      console.error(`\n${red('✖')} Operation aborted.\n`);
      process.exit(1);
    }

    if (cliOptions.yes || !process.stdin.isTTY) {
      console.log(`${dim('Falling back to built-in template...')}`);
    }

    // Clear any partial output left by the failed official CLI
    if ((shouldEmptyDir || !existedBefore) && fs.existsSync(fullTargetDir)) {
      emptyDir(fullTargetDir);
      dirEmptied = true;
    }
  }

  // Locate template directory
  const templateName = `template-${framework}-${language}`;
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  let templateDir = path.resolve(__dirname, '../templates', templateName);

  if (!fs.existsSync(templateDir)) {
    // Fallback for dev / ts-node runtime
    templateDir = path.resolve(__dirname, 'templates', templateName);
  }

  if (!fs.existsSync(templateDir)) {
    console.error(`\n❌ Template not found: ${templateName}\n`);
    process.exit(1);
  }

  // Empty target directory only after final confirmation & template verification
  if (shouldEmptyDir && !dirEmptied) {
    emptyDir(fullTargetDir);
  }

  // Copy template files
  copyDir(templateDir, fullTargetDir);

  // Dynamically rewrite package.json
  const targetPkgPath = path.resolve(fullTargetDir, 'package.json');
  if (fs.existsSync(targetPkgPath)) {
    try {
      const pkgContent = JSON.parse(fs.readFileSync(targetPkgPath, 'utf-8'));
      pkgContent.name = projectName;
      pkgContent.version = '0.1.0';
      fs.writeFileSync(
        targetPkgPath,
        JSON.stringify(pkgContent, null, 2) + '\n',
        'utf-8'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`${yellow('⚠')} Failed to update package.json: ${message}`);
    }
  }

  // Initialize git repository unless disabled via --no-git
  const gitInitialized = cliOptions.noGit ? false : tryGitInit(fullTargetDir);

  // Startup guidance instructions
  const pmConfig = PACKAGE_MANAGERS.find((p) => p.name === packageManager)!;
  const isNest = framework === 'nestjs';
  const installCmd = pmConfig.commands.install;
  const devCmd = pmConfig.commands.dev(isNest);

  const relativeDir = path.relative(process.cwd(), fullTargetDir);

  console.log(`\n${green('✔')} ${bold('Project created successfully!')}`);
  if (gitInitialized) {
    console.log(`${green('✔')} ${bold('Initialized a git repository.')}`);
  }

  let installed = false;
  const shouldInstall = cliOptions.install
    ? true
    : !cliOptions.yes && Boolean(process.stdin.isTTY)
      ? await promptInstallDependencies(installCmd)
      : false;

  if (shouldInstall) {
    console.log(`\n${dim(`Running ${installCmd}...`)}\n`);
    installed = runInstall(packageManager, fullTargetDir);
    if (!installed) {
      console.warn(
        `\n${yellow('⚠')} Failed to install dependencies automatically. You can run it manually below.`
      );
    }
  }

  console.log('\nNext steps:\n');

  if (relativeDir !== '') {
    const cdTarget = /\s/.test(targetDir) ? `"${targetDir}"` : targetDir;
    console.log(`  ${cyan(`cd ${cdTarget}`)}`);
  }
  if (!installed) {
    console.log(`  ${cyan(installCmd)}`);
  }
  console.log(`  ${cyan(devCmd)}`);

  console.log(`\n${dim('Happy coding! 🚀')}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
