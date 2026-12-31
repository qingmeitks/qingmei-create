export type FrameworkType = 'nestjs' | 'express' | 'koa' | 'fastify' | 'hono';

export type LanguageType = 'ts' | 'js';

export type PackageManagerType = 'pnpm' | 'npm' | 'yarn' | 'bun';

export interface FrameworkOption {
  name: FrameworkType;
  displayName: string;
  color: (str: string | number) => string;
  description: string;
  defaultProjectName: string;
  supportedLanguages: LanguageType[];
}

export interface LanguageOption {
  name: LanguageType;
  displayName: string;
  color: (str: string | number) => string;
}

export interface PackageManagerOption {
  name: PackageManagerType;
  displayName: string;
  color: (str: string | number) => string;
  commands: {
    install: string;
    dev: (isNest?: boolean) => string;
    build: string;
    start: string;
  };
}

export interface ProjectAnswers {
  framework: FrameworkType;
  projectName: string;
  targetDir: string;
  language: LanguageType;
  packageManager: PackageManagerType;
  shouldEmptyDir: boolean;
  confirm: boolean;
}
