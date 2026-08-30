import {
  blue,
  cyan,
  green,
  magenta,
  red,
  yellow,
  lightGreen,
  lightBlue,
} from 'kolorist';
import type {
  FrameworkOption,
  LanguageOption,
  PackageManagerOption,
} from './types.js';

export const FRAMEWORKS: FrameworkOption[] = [
  {
    name: 'nestjs',
    displayName: 'NestJS',
    color: red,
    description: '企业级渐进式 Node.js 架构 (TypeScript 优先)',
    defaultProjectName: 'nestjs-project',
    supportedLanguages: ['ts'],
  },
  {
    name: 'express',
    displayName: 'Express',
    color: yellow,
    description: '极简、灵活、生态最繁荣的经典框架',
    defaultProjectName: 'express-project',
    supportedLanguages: ['ts', 'js'],
  },
  {
    name: 'koa',
    displayName: 'Koa',
    color: lightBlue,
    description: '基于 async/await 的洋葱圈模型框架',
    defaultProjectName: 'koa-project',
    supportedLanguages: ['ts', 'js'],
  },
  {
    name: 'fastify',
    displayName: 'Fastify',
    color: cyan,
    description: '高性能、低开销的现代化 Web 框架',
    defaultProjectName: 'fastify-project',
    supportedLanguages: ['ts', 'js'],
  },
  {
    name: 'hono',
    displayName: 'Hono',
    color: magenta,
    description: '超快、跨运行时支持 (Node.js / Bun / Deno)',
    defaultProjectName: 'hono-project',
    supportedLanguages: ['ts', 'js'],
  },
];

export const LANGUAGES: LanguageOption[] = [
  {
    name: 'ts',
    displayName: 'TypeScript',
    color: blue,
  },
  {
    name: 'js',
    displayName: 'JavaScript',
    color: yellow,
  },
];

export const PACKAGE_MANAGERS: PackageManagerOption[] = [
  {
    name: 'pnpm',
    displayName: 'pnpm',
    color: yellow,
    commands: {
      install: 'pnpm install',
      dev: (isNest) => (isNest ? 'pnpm run start:dev' : 'pnpm run dev'),
      build: 'pnpm run build',
      start: 'pnpm run start',
    },
  },
  {
    name: 'npm',
    displayName: 'npm',
    color: red,
    commands: {
      install: 'npm install',
      dev: (isNest) => (isNest ? 'npm run start:dev' : 'npm run dev'),
      build: 'npm run build',
      start: 'npm run start',
    },
  },
  {
    name: 'yarn',
    displayName: 'yarn',
    color: blue,
    commands: {
      install: 'yarn install',
      dev: (isNest) => (isNest ? 'yarn start:dev' : 'yarn dev'),
      build: 'yarn build',
      start: 'yarn start',
    },
  },
  {
    name: 'bun',
    displayName: 'bun',
    color: lightGreen,
    commands: {
      install: 'bun install',
      dev: () => 'bun dev',
      build: 'bun run build',
      start: 'bun run start',
    },
  },
  {
    name: 'deno',
    displayName: 'deno',
    color: green,
    commands: {
      install: 'deno install',
      dev: () => 'deno task dev',
      build: 'deno task build',
      start: 'deno task start',
    },
  },
];
