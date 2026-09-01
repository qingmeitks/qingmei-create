import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bold,
  cyan,
  dim,
  green,
  yellow,
} from 'kolorist';
import { checkUpdate } from './checkUpdate.js';
import { PACKAGE_MANAGERS } from './config.js';
import { promptProjectSetup } from './prompts.js';
import { copyDir, tryGitInit } from './utils.js';

const PKG_NAME = '@qingmeitks/create';
const CURRENT_VERSION = '0.1.0';

async function main() {
  console.log();
  console.log(`${cyan(bold(PKG_NAME))} ${dim(`v${CURRENT_VERSION}`)}`);
  console.log();

  // Instant version check on startup
  const updateInfo = await checkUpdate(PKG_NAME, CURRENT_VERSION, 1200);
  if (updateInfo.hasUpdate && updateInfo.latestVersion) {
    console.log(
      yellow(`⚠️  A newer version of ${PKG_NAME} is available: v${updateInfo.latestVersion} (current: v${CURRENT_VERSION})`)
    );
    console.log(
      yellow(`👉  Run 'npm i -g ${PKG_NAME}' or 'npm create @qingmeitks@latest' to update`)
    );
    console.log(dim('──────────────────────────────────────────────────────────'));
  }
  console.log();

  // 5-step interactive setup
  const answers = await promptProjectSetup();
  if (!answers) {
    return;
  }

  const { framework, projectName, targetDir, language, packageManager } = answers;
  const fullTargetDir = path.resolve(process.cwd(), targetDir);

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
    } catch {
      // ignore json parse error
    }
  }

  // Initialize git repository if not already in a git work tree
  const gitInitialized = tryGitInit(fullTargetDir);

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
  console.log('\nNext steps:\n');

  if (relativeDir !== '') {
    console.log(`  ${cyan(`cd ${targetDir}`)}`);
  }
  console.log(`  ${cyan(installCmd)}`);
  console.log(`  ${cyan(devCmd)}`);

  console.log(`\n${dim('Happy coding! 🚀')}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
