import { bold, cyan, dim } from 'kolorist';
import { FRAMEWORKS, LANGUAGES, PACKAGE_MANAGERS } from './config.js';
import type {
  FrameworkType,
  LanguageType,
  PackageManagerType,
} from './types.js';

export interface CliOptions {
  targetDir?: string;
  framework?: FrameworkType;
  language?: LanguageType;
  packageManager?: PackageManagerType;
  yes: boolean;
  overwrite: boolean;
  noGit: boolean;
  install: boolean;
  offline: boolean;
  help: boolean;
  version: boolean;
}

export class CliArgError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliArgError';
  }
}

const VALID_FRAMEWORKS = FRAMEWORKS.map((f) => f.name);
const VALID_LANGUAGES = LANGUAGES.map((l) => l.name);
const VALID_PMS = PACKAGE_MANAGERS.map((p) => p.name);

function parseFramework(raw: string): FrameworkType {
  const normalized = raw.trim().toLowerCase();
  if (VALID_FRAMEWORKS.includes(normalized as FrameworkType)) {
    return normalized as FrameworkType;
  }
  throw new CliArgError(
    `Invalid framework "${raw}". Available: ${VALID_FRAMEWORKS.join(', ')}. Run with --help to see available options.`
  );
}

function parseLanguage(raw: string): LanguageType {
  const normalized = raw.trim().toLowerCase();
  const mapped =
    normalized === 'typescript'
      ? 'ts'
      : normalized === 'javascript'
        ? 'js'
        : normalized;
  if (VALID_LANGUAGES.includes(mapped as LanguageType)) {
    return mapped as LanguageType;
  }
  throw new CliArgError(
    `Invalid language "${raw}". Available: ${VALID_LANGUAGES.join(', ')}. Run with --help to see available options.`
  );
}

function parsePackageManager(raw: string): PackageManagerType {
  const normalized = raw.trim().toLowerCase();
  if (VALID_PMS.includes(normalized as PackageManagerType)) {
    return normalized as PackageManagerType;
  }
  throw new CliArgError(
    `Invalid package manager "${raw}". Available: ${VALID_PMS.join(', ')}. Run with --help to see available options.`
  );
}

function parseTemplate(raw: string): {
  framework: FrameworkType;
  language: LanguageType;
} {
  const stripped = raw.trim().toLowerCase().replace(/^template-/, '');
  const parts = stripped.split('-');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new CliArgError(
      `Invalid template "${raw}". Expected format <framework>-<lang> (e.g. express-ts, nestjs-ts, hono-js). Run with --help to see available options.`
    );
  }
  const framework = parseFramework(parts[0]);
  const language = parseLanguage(parts[1]);
  const fw = FRAMEWORKS.find((f) => f.name === framework)!;
  if (!fw.supportedLanguages.includes(language)) {
    throw new CliArgError(
      `Template "${raw}" is not available: framework "${framework}" only supports: ${fw.supportedLanguages.join(', ')}.`
    );
  }
  return { framework, language };
}

export function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    yes: false,
    overwrite: false,
    noGit: false,
    install: false,
    offline: false,
    help: false,
    version: false,
  };

  let explicitFramework: FrameworkType | undefined;
  let explicitLanguage: LanguageType | undefined;
  let templateFramework: FrameworkType | undefined;
  let templateLanguage: LanguageType | undefined;
  let positionalOnly = false;

  const readValue = (
    flag: string,
    inlineValue: string | undefined,
    index: number
  ): { value: string; nextIndex: number } => {
    if (inlineValue !== undefined) {
      if (inlineValue.length === 0) {
        throw new CliArgError(
          `Missing value for option "${flag}". Run with --help to see available options.`
        );
      }
      return { value: inlineValue, nextIndex: index };
    }
    const next = argv[index + 1];
    if (next === undefined) {
      throw new CliArgError(
        `Missing value for option "${flag}". Run with --help to see available options.`
      );
    }
    return { value: next, nextIndex: index + 1 };
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];

    if (positionalOnly) {
      if (options.targetDir !== undefined) {
        throw new CliArgError(
          `Unexpected argument "${token}". Only one project directory can be specified. Run with --help to see available options.`
        );
      }
      options.targetDir = token;
      continue;
    }

    if (token === '--') {
      positionalOnly = true;
      continue;
    }

    if (token === '-h' || token === '--help') {
      options.help = true;
      return options;
    }

    if (token === '-v' || token === '--version') {
      options.version = true;
      return options;
    }

    if (token === '-y' || token === '--yes') {
      options.yes = true;
      continue;
    }

    if (token === '--overwrite') {
      options.overwrite = true;
      continue;
    }

    if (token === '--no-git') {
      options.noGit = true;
      continue;
    }

    if (token === '--install') {
      options.install = true;
      continue;
    }

    if (token === '--offline' || token === '--builtin') {
      options.offline = true;
      continue;
    }

    if (token.startsWith('-')) {
      const eqIndex = token.indexOf('=');
      const flag = eqIndex >= 0 ? token.slice(0, eqIndex) : token;
      const inlineValue = eqIndex >= 0 ? token.slice(eqIndex + 1) : undefined;

      switch (flag) {
        case '-f':
        case '--framework': {
          const res = readValue(flag, inlineValue, i);
          explicitFramework = parseFramework(res.value);
          i = res.nextIndex;
          break;
        }
        case '-l':
        case '--lang':
        case '--language': {
          const res = readValue(flag, inlineValue, i);
          explicitLanguage = parseLanguage(res.value);
          i = res.nextIndex;
          break;
        }
        case '-t':
        case '--template': {
          const res = readValue(flag, inlineValue, i);
          const parsed = parseTemplate(res.value);
          templateFramework = parsed.framework;
          templateLanguage = parsed.language;
          i = res.nextIndex;
          break;
        }
        case '-p':
        case '--pm':
        case '--package-manager': {
          const res = readValue(flag, inlineValue, i);
          options.packageManager = parsePackageManager(res.value);
          i = res.nextIndex;
          break;
        }
        default:
          throw new CliArgError(
            `Unknown option "${flag}". Run with --help to see available options.`
          );
      }
      continue;
    }

    if (options.targetDir !== undefined) {
      throw new CliArgError(
        `Unexpected argument "${token}". Only one project directory can be specified. Run with --help to see available options.`
      );
    }
    options.targetDir = token;
  }

  if (
    templateFramework &&
    explicitFramework &&
    templateFramework !== explicitFramework
  ) {
    throw new CliArgError(
      `Conflicting options: --template specifies framework "${templateFramework}", while --framework is "${explicitFramework}".`
    );
  }
  if (
    templateLanguage &&
    explicitLanguage &&
    templateLanguage !== explicitLanguage
  ) {
    throw new CliArgError(
      `Conflicting options: --template specifies language "${templateLanguage}", while --lang is "${explicitLanguage}".`
    );
  }

  options.framework = explicitFramework ?? templateFramework;
  options.language = explicitLanguage ?? templateLanguage;

  if (options.framework && options.language) {
    const fw = FRAMEWORKS.find((f) => f.name === options.framework)!;
    if (!fw.supportedLanguages.includes(options.language)) {
      throw new CliArgError(
        `Framework "${options.framework}" only supports: ${fw.supportedLanguages.join(', ')}.`
      );
    }
  }

  return options;
}

export function formatHelp(pkgName: string, version: string): string {
  const lines = [
    '',
    `${cyan(bold(pkgName))} ${dim(`v${version}`)}`,
    '',
    `${bold('Usage:')}`,
    `  create-qingmei ${dim('[project-name] [options]')}`,
    '',
    `${bold('Options:')}`,
    `  ${cyan('-f, --framework <name>')}   Framework (${VALID_FRAMEWORKS.join(', ')})`,
    `  ${cyan('-l, --lang <lang>')}        Language (${VALID_LANGUAGES.join(', ')})`,
    `  ${cyan('-t, --template <name>')}    Template shorthand (<framework>-<lang>, e.g. express-ts)`,
    `  ${cyan('-p, --pm <name>')}          Package manager (${VALID_PMS.join(', ')})`,
    `  ${cyan('-y, --yes')}                Skip confirmation prompts using defaults`,
    `  ${cyan('--overwrite')}              Empty target directory if it is not empty`,
    `  ${cyan('--no-git')}                 Skip git repository initialization`,
    `  ${cyan('--install')}                Install dependencies after scaffolding`,
    `  ${cyan('--offline, --builtin')}     Always use built-in templates (skip official CLI)`,
    `  ${cyan('-h, --help')}               Show this help message`,
    `  ${cyan('-v, --version')}            Show CLI version`,
    '',
    `${bold('Examples:')}`,
    `  ${dim('# Interactive mode')}`,
    `  npm create @qingmeitks`,
    '',
    `  ${dim('# Non-interactive mode')}`,
    `  create-qingmei my-app -t express-ts -p pnpm -y`,
    `  create-qingmei my-api -f nestjs -p npm -y --no-git --install`,
    '',
  ];

  return lines.join('\n');
}
