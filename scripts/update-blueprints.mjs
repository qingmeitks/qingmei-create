import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const blueprintsDir = path.resolve(__dirname, 'templates');

const REGISTRIES = [
  'https://registry.npmjs.org',
  'https://registry.npmmirror.com',
];
const REQUEST_TIMEOUT_MS = 10_000;
const STABLE_SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * 比较两个稳定 SemVer 版本号 (major.minor.patch)
 * 返回 >0 表示 a > b，<0 表示 a < b，0 表示相等
 */
export function compareSemVer(a, b) {
  const ma = a.match(STABLE_SEMVER_RE);
  const mb = b.match(STABLE_SEMVER_RE);
  if (!ma || !mb) return 0;

  for (let i = 1; i <= 3; i++) {
    const diff = Number(ma[i]) - Number(mb[i]);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * 解析常见依赖版本范围 (如 ^5.2.1, ~1.2.3, 6.0.3)
 */
export function extractRangeInfo(range) {
  if (typeof range !== 'string') return null;
  const trimmed = range.trim();
  const match = trimmed.match(/^([~^]?)(\d+\.\d+\.\d+)$/);
  if (!match) return null;

  const prefix = match[1];
  const version = match[2];
  const major = Number(version.split('.')[0]);
  if (!Number.isSafeInteger(major)) return null;

  return { prefix, major, version };
}

/**
 * 从可用版本列表中选出最适合升级的目标稳定版本
 * - 默认仅在当前 major 版本内升级，避免跨大版本引入破坏性变更
 * - 显式传入 allowMajor: true 时，可升级至最新稳定大版本
 * - 自动忽略预发布版本（如 -alpha / -beta / -rc）
 */
export function pickBestVersion(
  versions,
  currentRange,
  { allowMajor = false, distLatest } = {}
) {
  const current = extractRangeInfo(currentRange);
  if (!current || !Array.isArray(versions)) return null;

  const stableVersions = versions.filter((v) => STABLE_SEMVER_RE.test(v));
  let candidate = null;

  if (allowMajor) {
    if (distLatest && STABLE_SEMVER_RE.test(distLatest)) {
      candidate = distLatest;
    } else if (stableVersions.length > 0) {
      candidate = stableVersions.sort(compareSemVer).at(-1);
    }
  } else {
    const sameMajor = stableVersions.filter(
      (v) => Number(v.split('.')[0]) === current.major
    );
    if (sameMajor.length > 0) {
      candidate = sameMajor.sort(compareSemVer).at(-1);
    }
  }

  if (!candidate || compareSemVer(candidate, current.version) <= 0) {
    return null;
  }

  return candidate;
}

/**
 * 并发拉取单个 npm 包的版本元数据（支持主备源与超时）
 */
async function fetchPackageMetadata(pkgName) {
  const encoded = pkgName.startsWith('@')
    ? `@${encodeURIComponent(pkgName.slice(1))}`
    : encodeURIComponent(pkgName);

  for (const registry of REGISTRIES) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(`${registry}/${encoded}`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.npm.install-v1+json',
        },
      });
      if (!res.ok) continue;
      const data = await res.json();
      const versions = data && data.versions ? Object.keys(data.versions) : [];
      const distLatest = data?.['dist-tags']?.latest;
      return { versions, distLatest };
    } catch {
      // Try next registry
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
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
export async function updateBlueprints({ allowMajor = false } = {}) {
  console.log(
    `🔍 [update-blueprints] 正在并发探测本地蓝图依赖版本${allowMajor ? '（允许跨大版本）' : '（锁定当前大版本）'}...\n`
  );

  const pkgFiles = findBlueprintPackages(blueprintsDir);
  const manifests = pkgFiles.map((pkgPath) => ({
    pkgPath,
    relativePath: path.relative(blueprintsDir, pkgPath),
    pkg: JSON.parse(fs.readFileSync(pkgPath, 'utf-8')),
  }));

  // 汇总去重依赖名，并发查询 registry
  const uniqueDeps = new Set();
  for (const { pkg } of manifests) {
    for (const section of ['dependencies', 'devDependencies']) {
      if (!pkg[section]) continue;
      for (const dep of Object.keys(pkg[section])) {
        uniqueDeps.add(dep);
      }
    }
  }

  const metadataMap = new Map();
  const depList = Array.from(uniqueDeps);
  const BATCH_SIZE = 8;
  for (let i = 0; i < depList.length; i += BATCH_SIZE) {
    const batch = depList.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (dep) => [dep, await fetchPackageMetadata(dep)])
    );
    for (const [dep, meta] of results) {
      if (meta) {
        metadataMap.set(dep, meta);
      }
    }
  }

  let updatedCount = 0;

  for (const { pkgPath, relativePath, pkg } of manifests) {
    let changed = false;
    console.log(`📁 正在检查蓝图: scripts/templates/${relativePath}`);

    for (const section of ['dependencies', 'devDependencies']) {
      if (!pkg[section]) continue;
      for (const [dep, currentRange] of Object.entries(pkg[section])) {
        const meta = metadataMap.get(dep);
        if (!meta) {
          console.warn(`   ⚠ [${section}] 无法获取 ${dep} 版本信息，已跳过`);
          continue;
        }

        const rangeInfo = extractRangeInfo(currentRange);
        const nextVersion = pickBestVersion(meta.versions, currentRange, {
          allowMajor,
          distLatest: meta.distLatest,
        });

        if (nextVersion) {
          const prefix = rangeInfo?.prefix || '^';
          const newRange = `${prefix}${nextVersion}`;
          console.log(`   💡 [${section}] ${dep}: ${currentRange} -> ${newRange}`);
          pkg[section][dep] = newRange;
          changed = true;
          updatedCount++;
        }
      }
    }

    if (changed) {
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
      console.log(`   ✔ 已更新写回: scripts/templates/${relativePath}\n`);
    } else {
      console.log(`   ✔ 依赖均已处于目标范围内最新状态。\n`);
    }
  }

  console.log(`✨ [update-blueprints] 检查完毕，共更新 ${updatedCount} 处本地蓝图依赖！\n`);
  return updatedCount;
}

// 支持直接运行脚本: `node scripts/update-blueprints.mjs [--major]`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const allowMajor = process.argv.includes('--major');
  updateBlueprints({ allowMajor }).catch((err) => {
    console.error('❌ 更新本地蓝图失败:', err);
    process.exit(1);
  });
}
