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
  FrameworkType,
  LanguageType,
  PackageManagerType,
  ProjectAnswers,
} from './types.js';
import {
  emptyDir,
  formatTargetDir,
  isEmptyDir,
  pkgFromUserAgent,
  toValidPackageName,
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
          return trimmed.length > 0 ? true : 'Project name cannot be empty';
        },
      },
      { onCancel }
    );

    projectName = projectNameRes.projectName.trim();
    targetDir = formatTargetDir(projectName) || selectedFramework.defaultProjectName;
    const fullTargetDir = path.resolve(process.cwd(), targetDir);

    // Check if target directory is not empty
    if (!isEmptyDir(fullTargetDir)) {
      const overwriteRes = await prompts(
        {
          type: 'select',
          name: 'overwrite',
          message: `${yellow('⚠')} Target directory ${cyan(targetDir)} is not empty. Please choose how to proceed:`,
          choices: [
            { title: `${red('Empty directory')} and continue`, value: 'clear' },
            { title: 'Cancel', value: 'cancel' },
          ],
          initial: 0,
        },
        { onCancel }
      );

      if (overwriteRes.overwrite === 'cancel') {
        console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
        process.exit(0);
      } else if (overwriteRes.overwrite === 'clear') {
        emptyDir(fullTargetDir);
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
    console.log(`  • Project Name:     ${green(projectName)}`);
    console.log(`  • Language:         ${selectedLangObj.color(selectedLangObj.displayName)}`);
    console.log(`  • Package Manager:  ${selectedPmObj.color(selectedPmObj.displayName)}`);
    console.log(`  • Target Path:      ${dim(fullTargetDir)}`);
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
      projectName: toValidPackageName(projectName),
      targetDir,
      language,
      packageManager,
      confirm: true,
    };
  } catch (error) {
    console.log(`\n${red('✖')} ${dim('Operation interrupted')}\n`);
    return null;
  }
}
