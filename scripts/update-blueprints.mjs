import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const blueprintsDir = path.resolve(__dirname, 'templates');

console.log('🔍 [update-blueprints] 正在联网探测本地蓝图依赖的最新版本...\n');

// 缓存已查询过的 npm 包版本，避免重复网络请求
const versionCache = new Map();

/**
 * 联网获取某个 npm 包的最新版本号
 */
function getLatestVersion(pkgName, versionPrefix = '') {
  const cacheKey = `${pkgName}@${versionPrefix}`;
  if (versionCache.has(cacheKey)) {
    return versionCache.get(cacheKey);
  }

  try {
    const query = versionPrefix ? `"${pkgName}@${versionPrefix}"` : `"${pkgName}"`;
    const output = execSync(`npm view ${query} version --json`, {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore'],
    }).trim();

    let version = '';
    try {
      const parsed = JSON.parse(output);
      version = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
    } catch {
      version = output.replace(/['"\n]/g, '').trim();
    }

    versionCache.set(cacheKey, version);
    return version;
  } catch (err) {
    return null;
  }
}

/**
 * 递归查找所有蓝图目录下的 package.json
 */
function findBlueprintPackages(dir) {
  const results = [];
  for (const item of fs.readdirSync(dir)) {
    const fullPath = path.resolve(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...findBlueprintPackages(fullPath));
    } else if (item === 'package.json') {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * 更新本地蓝图目录下的全部 package.json 依赖
 */
export async function updateBlueprints() {
  const pkgFiles = findBlueprintPackages(blueprintsDir);
  let updatedCount = 0;

  for (const pkgPath of pkgFiles) {
    const relativePath = path.relative(blueprintsDir, pkgPath);
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    let changed = false;

    console.log(`📁 正在检查蓝图: scripts/templates/${relativePath}`);

    // 检查 dependencies
    if (pkg.dependencies) {
      for (const [dep, currentVer] of Object.entries(pkg.dependencies)) {
        const latest = getLatestVersion(dep);
        if (latest && !currentVer.includes(latest)) {
          const newVer = `^${latest}`;
          console.log(`   💡 [dependencies] ${dep}: ${currentVer} -> ${newVer}`);
          pkg.dependencies[dep] = newVer;
          changed = true;
          updatedCount++;
        }
      }
    }

    // 检查 devDependencies
    if (pkg.devDependencies) {
      for (const [dep, currentVer] of Object.entries(pkg.devDependencies)) {
        // 对于 TypeScript，如果当前是 6.x 系列，则锁定检查 6.x 最新版
        let queryPrefix = '';
        if (dep === 'typescript' && currentVer.startsWith('^6')) {
          queryPrefix = '^6';
        }

        const latest = getLatestVersion(dep, queryPrefix);
        if (latest && !currentVer.includes(latest)) {
          const newVer = `^${latest}`;
          console.log(`   💡 [devDependencies] ${dep}: ${currentVer} -> ${newVer}`);
          pkg.devDependencies[dep] = newVer;
          changed = true;
          updatedCount++;
        }
      }
    }

    if (changed) {
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
      console.log(`   ✔ 已更新写回: scripts/templates/${relativePath}\n`);
    } else {
      console.log(`   ✔ 依赖均已处于最新状态。\n`);
    }
  }

  console.log(`✨ [update-blueprints] 检查完毕，共更新 ${updatedCount} 处本地蓝图依赖！\n`);
  return updatedCount;
}

// 支持直接运行脚本: `node scripts/update-blueprints.mjs`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  updateBlueprints().catch((err) => {
    console.error('❌ 更新本地蓝图失败:', err);
    process.exit(1);
  });
}
