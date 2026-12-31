import path from 'node:path';
import prompts from 'prompts';
import {
  bold,
  cyan,
  dim,
  green,
  red,
  yellow,
} from 'kolorist';
import {
  FRAMEWORKS,
  LANGUAGES,
  PACKAGE_MANAGERS,
} from './config.js';
import type {
  LanguageType,
  PackageManagerType,
  ProjectAnswers,
} from './types.js';
import {
  formatTargetDir,
  isEmptyDir,
  isFilePath,
  pkgFromUserAgent,
  resolvePackageName,
} from './utils.js';

export async function promptProjectSetup(): Promise<ProjectAnswers | null> {
  const defaultPm = pkgFromUserAgent(process.env.npm_config_user_agent) || 'pnpm';

  const onCancel = () => {
    console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
    process.exit(0);
  };

  try {
    // ----------------------------------------------------
    // [1/5] Select a backend framework
    // ----------------------------------------------------
    const frameworkRes = await prompts(
      {
        type: 'select',
        name: 'framework',
        message: 'Select a framework',
        choices: FRAMEWORKS.map((fw) => ({
          title: `${fw.color(bold(fw.displayName.padEnd(10)))} ${dim(fw.description)}`,
          value: fw.name,
        })),
        initial: 0,
      },
      { onCancel }
    );

    const selectedFramework = FRAMEWORKS.find(
      (f) => f.name === frameworkRes.framework
    )!;

    // ----------------------------------------------------
    // [2/5] Project name & Directory detection
    // ----------------------------------------------------
    let targetDir = '';
    let projectName = '';

    const projectNameRes = await prompts(
      {
        type: 'text',
        name: 'projectName',
        message: 'Project name',
        initial: selectedFramework.defaultProjectName,
        validate: (val) => {
          const trimmed = val.trim();
          if (trimmed.length === 0) {
            return 'Project name cannot be empty';
          }
          const formatted = formatTargetDir(trimmed) || selectedFramework.defaultProjectName;
          const resolved = path.resolve(process.cwd(), formatted);
          if (isFilePath(resolved)) {
            return `Target path "${formatted}" already exists and is a file, not a directory`;
          }
          return true;
        },
      },
      { onCancel }
    );

    projectName = projectNameRes.projectName.trim();
    targetDir = formatTargetDir(projectName) || selectedFramework.defaultProjectName;
    const fullTargetDir = path.resolve(process.cwd(), targetDir);
    const resolvedPkgName = resolvePackageName(
      targetDir,
      fullTargetDir,
      selectedFramework.defaultProjectName
    );
    let shouldEmptyDir = false;

    // Check if target directory is not empty
    if (!isEmptyDir(fullTargetDir)) {
      const overwriteRes = await prompts(
        {
          type: 'select',
          name: 'overwrite',
          message: `${yellow('⚠')} Target directory ${cyan(targetDir)} is not empty. Please choose how to proceed:`,
          choices: [
            { title: 'Cancel', value: 'cancel' },
            { title: `${red('Empty directory')} and continue`, value: 'clear' },
            { title: 'Ignore files and continue', value: 'ignore' },
          ],
          initial: 0,
        },
        { onCancel }
      );

      if (overwriteRes.overwrite === 'cancel') {
        console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
        process.exit(0);
      } else if (overwriteRes.overwrite === 'clear') {
        shouldEmptyDir = true;
      }
    }

    // ----------------------------------------------------
    // [3/5] Select language
    // ----------------------------------------------------
    const availableLangs = LANGUAGES.filter((lang) =>
      selectedFramework.supportedLanguages.includes(lang.name)
    );

    let language: LanguageType = 'ts';
    if (availableLangs.length > 1) {
      const langRes = await prompts(
        {
          type: 'select',
          name: 'language',
          message: 'Select language',
          choices: availableLangs.map((lang) => ({
            title: `${lang.color(bold(lang.displayName.padEnd(12)))} ${lang.name === 'ts' ? dim('(Recommended)') : ''}`,
            value: lang.name,
          })),
          initial: 0,
        },
        { onCancel }
      );
      language = langRes.language;
    } else {
      language = availableLangs[0].name;
    }

    // ----------------------------------------------------
    // [4/5] Select package manager / runtime
    // ----------------------------------------------------
    const pmInitialIndex = PACKAGE_MANAGERS.findIndex(
      (pm) => pm.name === defaultPm
    );

    const pmRes = await prompts(
      {
        type: 'select',
        name: 'packageManager',
        message: 'Select package manager / runtime',
        choices: PACKAGE_MANAGERS.map((pm) => ({
          title: `${pm.color(bold(pm.displayName.padEnd(8)))} ${pm.name === defaultPm ? dim('(Recommended from environment)') : ''}`,
          value: pm.name,
        })),
        initial: pmInitialIndex >= 0 ? pmInitialIndex : 0,
      },
      { onCancel }
    );

    const packageManager: PackageManagerType = pmRes.packageManager;

    // ----------------------------------------------------
    // [5/5] Confirm creation summary
    // ----------------------------------------------------
    const selectedLangObj = LANGUAGES.find((l) => l.name === language)!;
    const selectedPmObj = PACKAGE_MANAGERS.find((p) => p.name === packageManager)!;

    console.log();
    console.log(cyan(bold('Project Summary:')));
    console.log(`  • Framework:        ${selectedFramework.color(selectedFramework.displayName)}`);
    console.log(`  • Package Name:     ${green(resolvedPkgName)}`);
    console.log(`  • Language:         ${selectedLangObj.color(selectedLangObj.displayName)}`);
    console.log(`  • Package Manager:  ${selectedPmObj.color(selectedPmObj.displayName)}`);
    console.log(`  • Target Path:      ${dim(fullTargetDir)}`);
    if (shouldEmptyDir) {
      console.log(`  • Target Action:    ${red('Empty existing directory before scaffolding')}`);
    }
    console.log();

    const confirmRes = await prompts(
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Ready to scaffold project?',
        initial: true,
      },
      { onCancel }
    );

    if (!confirmRes.confirm) {
      console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
      process.exit(0);
    }

    return {
      framework: selectedFramework.name,
      projectName: resolvedPkgName,
      targetDir,
      language,
      packageManager,
      shouldEmptyDir,
      confirm: true,
    };
  } catch (error) {
    console.log(`\n${red('✖')} ${dim('Operation interrupted')}\n`);
    return null;
  }
}
