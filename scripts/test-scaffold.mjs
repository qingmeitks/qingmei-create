import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const tempOutputDir = path.resolve(projectRoot, 'test_output_temp');

console.log('🧪 Starting automated scaffolding test for all 9 templates...\n');

// Clean up temp dir
if (fs.existsSync(tempOutputDir)) {
  fs.rmSync(tempOutputDir, { recursive: true, force: true });
}
fs.mkdirSync(tempOutputDir, { recursive: true });

function copyDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    const srcFile = path.resolve(srcDir, file);
    const destFile = path.resolve(
      destDir,
      file === '_gitignore' ? '.gitignore' : file
    );
    const stat = fs.statSync(srcFile);
    if (stat.isDirectory()) {
      copyDir(srcFile, destFile);
    } else {
      fs.copyFileSync(srcFile, destFile);
    }
  }
}

const templates = [
  { framework: 'nestjs', lang: 'ts', target: 'demo-nestjs-ts' },
  { framework: 'express', lang: 'ts', target: 'demo-express-ts' },
  { framework: 'express', lang: 'js', target: 'demo-express-js' },
  { framework: 'koa', lang: 'ts', target: 'demo-koa-ts' },
  { framework: 'koa', lang: 'js', target: 'demo-koa-js' },
  { framework: 'fastify', lang: 'ts', target: 'demo-fastify-ts' },
  { framework: 'fastify', lang: 'js', target: 'demo-fastify-js' },
  { framework: 'hono', lang: 'ts', target: 'demo-hono-ts' },
  { framework: 'hono', lang: 'js', target: 'demo-hono-js' },
];

for (const t of templates) {
  const templateDirName = `template-${t.framework}-${t.lang}`;
  const templateDir = path.resolve(projectRoot, 'templates', templateDirName);
  const targetDir = path.resolve(tempOutputDir, t.target);

  if (!fs.existsSync(templateDir)) {
    throw new Error(`❌ Template directory not found: ${templateDir}`);
  }

  // 1. Copy directory
  copyDir(templateDir, targetDir);

  // 2. Validate package.json
  const pkgPath = path.resolve(targetDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`❌ Missing package.json in ${targetDir}`);
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  pkg.name = t.target;
  pkg.version = '0.1.0';
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

  // 3. Verify .gitignore was renamed from _gitignore
  const gitignorePath = path.resolve(targetDir, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    throw new Error(`❌ Missing .gitignore in ${targetDir}`);
  }

  const underscoreGitignore = path.resolve(targetDir, '_gitignore');
  if (fs.existsSync(underscoreGitignore)) {
    throw new Error(`❌ _gitignore should have been renamed in ${targetDir}`);
  }

  // 4. Verify modified package.json
  const updatedPkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  if (updatedPkg.name !== t.target) {
    throw new Error(`❌ Expected pkg.name to be ${t.target}, got ${updatedPkg.name}`);
  }

  console.log(`  ✔ [${templateDirName}] -> [${t.target}] verified successfully.`);
}

// Clean up
fs.rmSync(tempOutputDir, { recursive: true, force: true });
console.log('\n🎉 All 9 templates passed scaffolding and verification tests!\n');
