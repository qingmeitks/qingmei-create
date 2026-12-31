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
import type { CliOptions } from './cli.js';
import {
  FRAMEWORKS,
  LANGUAGES,
  PACKAGE_MANAGERS,
} from './config.js';
import { isOfficialSupported } from './official.js';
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

const DEFAULT_CLI_OPTIONS: CliOptions = {
  yes: false,
  overwrite: false,
  noGit: false,
  install: false,
  offline: false,
  help: false,
  version: false,
};

type ConfirmPromptQuestion<T extends string> = prompts.PromptObject<T> & {
  type: 'confirm';
  initial: boolean;
  yesOption: string;
  noOption: string;
};

export const CONFIRM_HINT_OPTIONS = {
  yesOption: '(Y/n) - Default: Yes (Enter)',
  noOption: '(y/N) - Default: No (Enter)',
} as const;

export function createConfirmPrompt<T extends string>(
  name: T,
  message: string,
  initial: boolean
): ConfirmPromptQuestion<T> {
  return {
    type: 'confirm',
    name,
    message,
    initial,
    ...CONFIRM_HINT_OPTIONS,
  };
}

export async function promptProjectSetup(
  cliOptions?: CliOptions
): Promise<ProjectAnswers | null> {
  const options = cliOptions ?? DEFAULT_CLI_OPTIONS;
  const defaultPm = pkgFromUserAgent(process.env.npm_config_user_agent) || 'pnpm';

  const onCancel = () => {
    console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
    process.exit(0);
  };

  try {
    // ----------------------------------------------------
    // [1/5] Select a backend framework
    // ----------------------------------------------------
    let selectedFramework = options.framework
      ? FRAMEWORKS.find((f) => f.name === options.framework)!
      : options.yes
        ? FRAMEWORKS[0]
        : undefined;

    if (!selectedFramework) {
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

      selectedFramework = FRAMEWORKS.find(
        (f) => f.name === frameworkRes.framework
      )!;
    }

    // ----------------------------------------------------
    // [2/5] Project name & Directory detection
    // ----------------------------------------------------
    let projectName = '';

    if (options.targetDir !== undefined) {
      projectName = options.targetDir.trim();
      if (projectName.length === 0) {
        console.error(`\n${red('✖')} Project name cannot be empty\n`);
        process.exit(1);
      }
    } else if (options.yes) {
      projectName = selectedFramework.defaultProjectName;
    } else {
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
    }

    const targetDir = formatTargetDir(projectName) || selectedFramework.defaultProjectName;
    const fullTargetDir = path.resolve(process.cwd(), targetDir);

    if (isFilePath(fullTargetDir)) {
      console.error(
        `\n${red('✖')} Target path "${targetDir}" already exists and is a file, not a directory\n`
      );
      process.exit(1);
    }

    const resolvedPkgName = resolvePackageName(
      targetDir,
      fullTargetDir,
      selectedFramework.defaultProjectName
    );
    let shouldEmptyDir = false;

    // Check if target directory is not empty
    if (!isEmptyDir(fullTargetDir)) {
      if (options.overwrite) {
        shouldEmptyDir = true;
      } else if (options.yes) {
        console.error(
          `\n${red('✖')} Target directory "${targetDir}" is not empty. Pass --overwrite to empty it and continue.\n`
        );
        process.exit(1);
      } else {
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
    }

    // ----------------------------------------------------
    // [3/5] Select language
    // ----------------------------------------------------
    const availableLangs = LANGUAGES.filter((lang) =>
      selectedFramework.supportedLanguages.includes(lang.name)
    );

    let language: LanguageType = 'ts';
    if (options.language) {
      if (!selectedFramework.supportedLanguages.includes(options.language)) {
        console.error(
          `\n${red('✖')} Framework "${selectedFramework.name}" only supports: ${selectedFramework.supportedLanguages.join(', ')}.\n`
        );
        process.exit(1);
      }
      language = options.language;
    } else if (availableLangs.length === 1 || options.yes) {
      language = availableLangs[0].name;
    } else {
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
    }

    // ----------------------------------------------------
    // [4/5] Select package manager / runtime
    // ----------------------------------------------------
    let packageManager: PackageManagerType;
    if (options.packageManager) {
      packageManager = options.packageManager;
    } else if (options.yes) {
      packageManager = defaultPm;
    } else {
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

      packageManager = pmRes.packageManager;
    }

    // ----------------------------------------------------
    // [5/5] Confirm creation summary
    // ----------------------------------------------------
    if (!options.yes) {
      const selectedLangObj = LANGUAGES.find((l) => l.name === language)!;
      const selectedPmObj = PACKAGE_MANAGERS.find((p) => p.name === packageManager)!;

      console.log();
      console.log(cyan(bold('Project Summary:')));
      console.log(`  • Framework:        ${selectedFramework.color(selectedFramework.displayName)}`);
      console.log(`  • Package Name:     ${green(resolvedPkgName)}`);
      console.log(`  • Language:         ${selectedLangObj.color(selectedLangObj.displayName)}`);
      console.log(`  • Package Manager:  ${selectedPmObj.color(selectedPmObj.displayName)}`);
      console.log(`  • Target Path:      ${dim(fullTargetDir)}`);
      if (!options.offline && isOfficialSupported(selectedFramework.name, language)) {
        console.log(`  • Source:           ${cyan('Official CLI (auto-fallback to built-in if unavailable)')}`);
      } else if (options.offline && isOfficialSupported(selectedFramework.name, language)) {
        console.log(`  • Source:           ${dim('Built-in template (--offline)')}`);
      }
      if (shouldEmptyDir) {
        console.log(`  • Target Action:    ${red('Empty existing directory before scaffolding')}`);
      }
      if (options.noGit) {
        console.log(`  • Git Init:         ${dim('Skipped (--no-git)')}`);
      }
      if (options.install) {
        console.log(`  • Auto Install:     ${green('Yes (--install)')}`);
      }
      console.log();

      const confirmRes = await prompts(
        createConfirmPrompt('confirm', 'Ready to scaffold project?', true),
        { onCancel }
      );

      if (!confirmRes.confirm) {
        console.log(`\n${red('✖')} ${dim('Operation cancelled')}\n`);
        process.exit(0);
      }
    }

    return {
      framework: selectedFramework.name,
      projectName: resolvedPkgName,
      targetDir,
      language,
      packageManager,
      shouldEmptyDir,
    };
  } catch {
    console.log(`\n${red('✖')} ${dim('Operation interrupted')}\n`);
    return null;
  }
}

export async function promptInstallDependencies(
  installCmd: string
): Promise<boolean> {
  let cancelled = false;
  const res = await prompts(
    createConfirmPrompt(
      'install',
      `Install dependencies now (${cyan(installCmd)})?`,
      false
    ),
    {
      onCancel: () => {
        cancelled = true;
      },
    }
  );
  if (cancelled) return false;
  return Boolean(res.install);
}

export async function promptFallbackToBuiltin(): Promise<boolean> {
  let cancelled = false;
  const res = await prompts(
    createConfirmPrompt(
      'fallback',
      'Official CLI failed or unreachable. Fall back to the built-in template?',
      true
    ),
    {
      onCancel: () => {
        cancelled = true;
      },
    }
  );
  if (cancelled) return false;
  return Boolean(res.fallback);
}
