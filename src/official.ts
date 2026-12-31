import { spawnSync } from 'node:child_process';
import { cyan, dim, yellow } from 'kolorist';
import type {
  FrameworkType,
  LanguageType,
  PackageManagerType,
} from './types.js';

export const OFFICIAL_TEMPLATES = ['nestjs-ts', 'hono-ts'] as const;

export interface OfficialScaffoldParams {
  framework: FrameworkType;
  language: LanguageType;
  targetDir: string;
  projectName: string;
  packageManager: PackageManagerType;
  noGit: boolean;
  install: boolean;
  yes: boolean;
}

export interface OfficialCommand {
  command: string;
  args: string[];
  note?: string;
  stdinInput?: string;
}

export function isOfficialSupported(
  framework: FrameworkType,
  language: LanguageType
): boolean {
  return OFFICIAL_TEMPLATES.includes(
    `${framework}-${language}` as (typeof OFFICIAL_TEMPLATES)[number]
  );
}

export function buildOfficialCommand(
  params: OfficialScaffoldParams
): OfficialCommand {
  const {
    framework,
    language,
    targetDir,
    projectName,
    packageManager,
    noGit,
    install,
    yes,
  } = params;

  if (!isOfficialSupported(framework, language)) {
    throw new Error(
      `Official CLI scaffolding is only supported for: nestjs (ts), hono (ts). Got "${framework}-${language}".`
    );
  }

  if (framework === 'nestjs') {
    const nestPm = packageManager === 'bun' ? 'npm' : packageManager;
    const note =
      packageManager === 'bun'
        ? 'Official @nestjs/cli does not support --package-manager bun; using npm for scaffolding.'
        : undefined;

    const args = [
      '--yes',
      '@nestjs/cli',
      'new',
      projectName,
      '--directory',
      targetDir,
      '--package-manager',
      nestPm,
      ...(noGit ? ['--skip-git'] : []),
      ...(install ? [] : ['--skip-install']),
      ...(yes ? ['--no-observe', '--no-interactive'] : []),
    ];

    return { command: 'npx', args, note };
  }

  // hono + ts
  const args = [
    '--yes',
    'create-hono',
    targetDir,
    '--template',
    'nodejs',
    '--pm',
    packageManager,
    ...(install ? ['--install'] : []),
  ];

  return {
    command: 'npx',
    args,
    stdinInput: yes && !install ? 'n\n' : undefined,
  };
}

export function runOfficialScaffold(params: OfficialScaffoldParams): boolean {
  const { command, args, note, stdinInput } = buildOfficialCommand(params);

  if (note) {
    console.log(`\n${yellow('⚠')} ${note}`);
  }
  console.log(
    `\n${dim('Running official CLI:')} ${cyan(`${command} ${args.join(' ')}`)}\n`
  );

  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    ...(stdinInput !== undefined
      ? { input: stdinInput, stdio: ['pipe', 'inherit', 'inherit'] as const }
      : { stdio: 'inherit' as const }),
    shell: process.platform === 'win32',
  });

  return !result.error && result.status === 0;
}
