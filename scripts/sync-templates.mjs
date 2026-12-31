import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { updateBlueprints } from './update-blueprints.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const templatesDir = path.resolve(projectRoot, 'templates');
const tempBaseDir = path.resolve(projectRoot, '.sync_temp');
const localBlueprintsDir = path.resolve(__dirname, 'templates');
const commonDir = path.resolve(localBlueprintsDir, 'common');

/**
 * 跨平台安全执行子进程命令，失败时抛出异常
 */
function runCommand(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    ...options,
  });

  if (result.error) {
    throw new Error(`执行命令失败 (${cmd} ${args.join(' ')}): ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`命令异常退出 (${cmd} ${args.join(' ')}): exit code ${result.status}`);
  }
}

/**
 * 递归复制目录工具函数
 * - 跳过 .git 与 node_modules，防止误将嵌套仓库或依赖打入模板
 * - 自动将 .gitignore 重命名为 _gitignore（防止发布 npm 包时被 npm 过滤剥离）
 */
function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src)) {
    if (item === '.git' || item === 'node_modules') {
      continue;
    }
    const srcPath = path.resolve(src, item);
    const destName = item === '.gitignore' ? '_gitignore' : item;
    const destPath = path.resolve(dest, destName);
    const stat = fs.statSync(srcPath);
    if (stat.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * 确保模板目录中包含 _gitignore 文件
 * - 优先使用官方 CLI 生成的原生 .gitignore 文件（已转为 _gitignore）
 * - 若官方 CLI 未生成，则从本地通用模板 `scripts/templates/common/_gitignore` 复制补充
 */
function ensureGitignore(targetDir) {
  const targetGitignore = path.resolve(targetDir, '_gitignore');
  if (!fs.existsSync(targetGitignore)) {
    const fallbackGitignore = path.resolve(commonDir, '_gitignore');
    if (fs.existsSync(fallbackGitignore)) {
      fs.copyFileSync(fallbackGitignore, targetGitignore);
    }
  }
}

/**
 * 确保模板目录中包含 tsconfig.json 文件
 * - 若缺失，从本地通用模板 `scripts/templates/common/tsconfig.json` 复制补充
 */
function ensureTsConfig(targetDir) {
  const targetTsConfig = path.resolve(targetDir, 'tsconfig.json');
  if (!fs.existsSync(targetTsConfig)) {
    const fallbackTsConfig = path.resolve(commonDir, 'tsconfig.json');
    if (fs.existsSync(fallbackTsConfig)) {
      fs.copyFileSync(fallbackTsConfig, targetTsConfig);
    }
  }
}

/**
 * 规范化官方模板的 package.json 元数据
 */
function normalizeTemplatePackage(targetDir, templateName) {
  const pkgPath = path.resolve(targetDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return;

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  pkg.name = templateName;
  pkg.version = '0.1.0';
  pkg.private = true;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}

// =============================================================================
// 1. NestJS (TypeScript) - 官方 @nestjs/cli (nest new --skip-git) 1:1 同步
// =============================================================================
function syncNestjsTs() {
  console.log('📦 [1/9] 正在同步 NestJS (TypeScript) 模板 (调用官方 @nestjs/cli)...');
  const nestAppDir = path.resolve(tempBaseDir, 'nest-app');

  runCommand(
    'npx',
    [
      '--yes',
      '@nestjs/cli',
      'new',
      'nest-app',
      '--package-manager',
      'npm',
      '--skip-install',
      '--skip-git',
      '--no-observe',
      '--skip-skills',
      '--no-interactive',
    ],
    { cwd: tempBaseDir }
  );

  const targetDir = path.resolve(templatesDir, 'template-nestjs-ts');
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(nestAppDir, targetDir);
  ensureGitignore(targetDir);
  normalizeTemplatePackage(targetDir, 'template-nestjs-ts');
  console.log('   ✔ NestJS (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 2. Hono (TypeScript) - 官方 create-hono (nodejs 模板) 1:1 同步
// =============================================================================
function syncHonoTs() {
  console.log('📦 [2/9] 正在同步 Hono (TypeScript) 模板 (调用官方 create-hono)...');
  const honoAppDir = path.resolve(tempBaseDir, 'hono-app');

  runCommand(
    'npx',
    ['--yes', 'create-hono', 'hono-app', '--template', 'nodejs', '--pm', 'npm'],
    {
      cwd: tempBaseDir,
      input: 'n\n',
      stdio: ['pipe', 'inherit', 'inherit'],
    }
  );

  const targetDir = path.resolve(templatesDir, 'template-hono-ts');
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(honoAppDir, targetDir);

  // 移除 create-hono 可能生成的 pnpm-workspace.yaml，避免影响非 pnpm 或 monorepo 用户
  const pnpmWorkspaceFile = path.resolve(targetDir, 'pnpm-workspace.yaml');
  if (fs.existsSync(pnpmWorkspaceFile)) {
    fs.rmSync(pnpmWorkspaceFile, { force: true });
  }

  ensureGitignore(targetDir);
  normalizeTemplatePackage(targetDir, 'template-hono-ts');
  console.log('   ✔ Hono (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 3-9. 本地蓝图模板统一同步 helper
// =============================================================================
const LOCAL_BLUEPRINTS = [
  { step: 3, label: 'Hono (JavaScript) 原生 ESM', blueprint: 'hono/js', target: 'template-hono-js', needsTsConfig: false },
  { step: 4, label: 'Fastify (TypeScript)', blueprint: 'fastify/ts', target: 'template-fastify-ts', needsTsConfig: true },
  { step: 5, label: 'Fastify (JavaScript) 原生 ESM', blueprint: 'fastify/js', target: 'template-fastify-js', needsTsConfig: false },
  { step: 6, label: 'Express (TypeScript)', blueprint: 'express/ts', target: 'template-express-ts', needsTsConfig: true },
  { step: 7, label: 'Express (JavaScript) 原生 ESM', blueprint: 'express/js', target: 'template-express-js', needsTsConfig: false },
  { step: 8, label: 'Koa (TypeScript) 洋葱圈模型', blueprint: 'koa/ts', target: 'template-koa-ts', needsTsConfig: true },
  { step: 9, label: 'Koa (JavaScript) 原生 ESM', blueprint: 'koa/js', target: 'template-koa-js', needsTsConfig: false },
];

function syncLocalBlueprint({ step, label, blueprint, target, needsTsConfig }) {
  console.log(`📦 [${step}/9] 正在同步 ${label} 模板...`);
  const sourceDir = path.resolve(localBlueprintsDir, blueprint);
  const targetDir = path.resolve(templatesDir, target);

  if (!fs.existsSync(sourceDir)) {
    throw new Error(`本地蓝图目录不存在: ${sourceDir}`);
  }

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  if (needsTsConfig) {
    ensureTsConfig(targetDir);
  }
  console.log(`   ✔ ${label} 模板同步完成。\n`);
}

// =============================================================================
// 主执行流程
// =============================================================================
async function main() {
  const allowMajor = process.argv.includes('--major');
  console.log('🚀 [sync-templates] 开始执行全量 9 套后端模板的自动化同步与构建...\n');

  if (fs.existsSync(tempBaseDir)) {
    fs.rmSync(tempBaseDir, { recursive: true, force: true });
  }
  fs.mkdirSync(tempBaseDir, { recursive: true });

  try {
    // 1. 自动探测并更新本地蓝图依赖
    console.log('🔄 阶段 1/3: 自动探测与跟进本地蓝图依赖...');
    await updateBlueprints({ allowMajor });

    // 2. 执行全量 9 套模板同步
    console.log('🔄 阶段 2/3: 开始执行全量 9 套模板同步...');
    syncNestjsTs();
    syncHonoTs();
    for (const bp of LOCAL_BLUEPRINTS) {
      syncLocalBlueprint(bp);
    }

    // 3. 执行完整构建 + 单元测试 + E2E 回归验证
    console.log('🔄 阶段 3/3: 正在执行完整回归测试 (build + unit + e2e)...');
    runCommand('npm', ['test'], { cwd: projectRoot });

    console.log('\n🎉 [sync-templates] 全部 9 套模板同步与测试验证已 100% 成功完成！\n');
  } finally {
    if (fs.existsSync(tempBaseDir)) {
      fs.rmSync(tempBaseDir, { recursive: true, force: true });
    }
  }
}

main().catch((error) => {
  console.error('\n❌ [sync-templates] 模板同步失败:', error);
  process.exit(1);
});
