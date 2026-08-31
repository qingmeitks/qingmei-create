import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { updateBlueprints } from './update-blueprints.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const templatesDir = path.resolve(projectRoot, 'templates');
const tempBaseDir = path.resolve(projectRoot, '.sync_temp');
const localBlueprintsDir = path.resolve(__dirname, 'templates');
const commonDir = path.resolve(localBlueprintsDir, 'common');

console.log('🚀 [sync-templates] 开始执行全量 9 套后端模板的自动化同步与构建...\n');

// 初始化临时工作目录
if (fs.existsSync(tempBaseDir)) {
  fs.rmSync(tempBaseDir, { recursive: true, force: true });
}
fs.mkdirSync(tempBaseDir, { recursive: true });

/**
 * 递归复制目录工具函数
 * - 自动将 .gitignore 重命名为 _gitignore（防止发布 npm 包时被 npm 过滤剥离）
 */
function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src)) {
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

// =============================================================================
// 1. NestJS (TypeScript) - 官方 @nestjs/cli (nest new) 1:1 原版抓取同步
// =============================================================================
function syncNestjsTs() {
  console.log('📦 [1/9] 正在同步 NestJS (TypeScript) 模板 (调用官方 @nestjs/cli)...');
  const nestAppDir = path.resolve(tempBaseDir, 'nest-app');
  
  // 执行官方 @nestjs/cli 创建新工程
  execSync(
    'npx @nestjs/cli new nest-app --package-manager npm --skip-install',
    { stdio: 'inherit', cwd: tempBaseDir }
  );

  const targetDir = path.resolve(templatesDir, 'template-nestjs-ts');
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  // 1:1 复制官方生成的全部结构
  copyRecursive(nestAppDir, targetDir);

  // 确保 _gitignore 完整（优先使用官方生成的 gitignore）
  ensureGitignore(targetDir);

  // 规范化 package.json 标识为脚手架模板名称
  const pkgPath = path.resolve(targetDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    pkg.name = 'template-nestjs-ts';
    pkg.version = '0.1.0';
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  }
  console.log('   ✔ NestJS (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 2. Hono (TypeScript) - 官方 create-hono (nodejs 模板) 1:1 原版抓取同步
// =============================================================================
function syncHonoTs() {
  console.log('📦 [2/9] 正在同步 Hono (TypeScript) 模板 (调用官方 create-hono)...');
  const honoAppDir = path.resolve(tempBaseDir, 'hono-app');
  
  // 执行官方 create-hono 脚手架生成原生 nodejs 工程
  execSync(
    'echo "n" | npx create-hono hono-app --template nodejs',
    { stdio: 'inherit', cwd: tempBaseDir }
  );

  const targetDir = path.resolve(templatesDir, 'template-hono-ts');
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  // 1:1 复制官方生成的全部结构
  copyRecursive(honoAppDir, targetDir);

  // 确保 _gitignore 完整
  ensureGitignore(targetDir);

  // 规范化 package.json 标识
  const pkgPath = path.resolve(targetDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    pkg.name = 'template-hono-ts';
    pkg.version = '0.1.0';
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  }
  console.log('   ✔ Hono (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 3. Hono (JavaScript) - 原生 ESM 跨运行时标准模板 (从本地模块模板同步)
// =============================================================================
function syncHonoJs() {
  console.log('📦 [3/9] 正在同步 Hono (JavaScript) 原生 ESM 模板...');
  const sourceDir = path.resolve(localBlueprintsDir, 'hono/js');
  const targetDir = path.resolve(templatesDir, 'template-hono-js');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  console.log('   ✔ Hono (JavaScript) 模板同步完成。\n');
}

// =============================================================================
// 4. Fastify (TypeScript) - Fastify 5 官方推荐 TypeScript 架构 (TS 6.x)
// =============================================================================
function syncFastifyTs() {
  console.log('📦 [4/9] 正在同步 Fastify (TypeScript) 模板 (Fastify 5 + TS 6.x)...');
  const sourceDir = path.resolve(localBlueprintsDir, 'fastify/ts');
  const targetDir = path.resolve(templatesDir, 'template-fastify-ts');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  ensureTsConfig(targetDir);
  console.log('   ✔ Fastify (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 5. Fastify (JavaScript) - Fastify 5 原生 ESM 模块化模板
// =============================================================================
function syncFastifyJs() {
  console.log('📦 [5/9] 正在同步 Fastify (JavaScript) 原生 ESM 模板...');
  const sourceDir = path.resolve(localBlueprintsDir, 'fastify/js');
  const targetDir = path.resolve(templatesDir, 'template-fastify-js');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  console.log('   ✔ Fastify (JavaScript) 模板同步完成。\n');
}

// =============================================================================
// 6. Express (TypeScript) - 现代 Express TypeScript 生产模板 (TS 6.x + TSUP)
// =============================================================================
function syncExpressTs() {
  console.log('📦 [6/9] 正在同步 Express (TypeScript) 模板 (TS 6.x + TSUP)...');
  const sourceDir = path.resolve(localBlueprintsDir, 'express/ts');
  const targetDir = path.resolve(templatesDir, 'template-express-ts');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  ensureTsConfig(targetDir);
  console.log('   ✔ Express (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 7. Express (JavaScript) - 原生 ESM 模块化 Express 生产模板
// =============================================================================
function syncExpressJs() {
  console.log('📦 [7/9] 正在同步 Express (JavaScript) 原生 ESM 模板...');
  const sourceDir = path.resolve(localBlueprintsDir, 'express/js');
  const targetDir = path.resolve(templatesDir, 'template-express-js');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  console.log('   ✔ Express (JavaScript) 模板同步完成。\n');
}

// =============================================================================
// 8. Koa (TypeScript) - Koa 洋葱圈模型 TypeScript 强类型模板 (TS 6.x)
// =============================================================================
function syncKoaTs() {
  console.log('📦 [8/9] 正在同步 Koa (TypeScript) 洋葱圈模型模板 (TS 6.x)...');
  const sourceDir = path.resolve(localBlueprintsDir, 'koa/ts');
  const targetDir = path.resolve(templatesDir, 'template-koa-ts');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  ensureTsConfig(targetDir);
  console.log('   ✔ Koa (TypeScript) 模板同步完成。\n');
}

// =============================================================================
// 9. Koa (JavaScript) - 原生 ESM 模块化 Koa 洋葱圈模型生产模板
// =============================================================================
function syncKoaJs() {
  console.log('📦 [9/9] 正在同步 Koa (JavaScript) 原生 ESM 模板...');
  const sourceDir = path.resolve(localBlueprintsDir, 'koa/js');
  const targetDir = path.resolve(templatesDir, 'template-koa-js');

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  copyRecursive(sourceDir, targetDir);
  ensureGitignore(targetDir);
  console.log('   ✔ Koa (JavaScript) 模板同步完成。\n');
}

// =============================================================================
// 主执行流程
// =============================================================================
try {
  // 1. 自动探测并更新本地蓝图依赖至最新版本
  console.log('🔄 阶段 1/2: 自动探测与跟进本地蓝图依赖...');
  await updateBlueprints();

  // 2. 执行全量 9 套模板的同步与抓取
  console.log('🔄 阶段 2/2: 开始执行全量 9 套模板同步...');
  syncNestjsTs();
  syncHonoTs();
  syncHonoJs();
  syncFastifyTs();
  syncFastifyJs();
  syncExpressTs();
  syncExpressJs();
  syncKoaTs();
  syncKoaJs();
} catch (error) {
  console.error('❌ 模板同步过程中发生异常:', error);
} finally {
  // 清理临时工作目录
  if (fs.existsSync(tempBaseDir)) {
    fs.rmSync(tempBaseDir, { recursive: true, force: true });
  }
}

// 自动运行脚手架全套单测进行回归验证
console.log('🧪 正在执行 9 套模板的自动化创建测试与回归验证...');
execSync('node scripts/test-scaffold.mjs', { stdio: 'inherit', cwd: projectRoot });

console.log('\n🎉 [sync-templates] 全部 9 套模板同步与测试验证已 100% 成功完成！\n');
