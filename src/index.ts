import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bold,
  cyan,
  dim,
  green,
  yellow,
} from 'kolorist';
import { checkUpdate } from './checkUpdate.js';
import { PACKAGE_MANAGERS } from './config.js';
import { promptProjectSetup } from './prompts.js';
import { copyDir } from './utils.js';

const PKG_NAME = '@qingmeitks/create';
const CURRENT_VERSION = '0.1.0';

async function main() {
  console.log();
  console.log(cyan('┌────────────────────────────────────────────────────────┐'));
  console.log(cyan(`│   🌱 青袂后端项目脚手架 ${bold(PKG_NAME)} ${dim(`v${CURRENT_VERSION}`)}        │`));
  console.log(cyan('│   轻量、极速的 Node.js / Runtime 后端脚手架生成器        │'));
  console.log(cyan('└────────────────────────────────────────────────────────┘'));

  // 启动即时版本检测
  const updateInfo = await checkUpdate(PKG_NAME, CURRENT_VERSION, 1200);
  if (updateInfo.hasUpdate && updateInfo.latestVersion) {
    console.log(
      yellow(`⚠️  发现新版本 ${PKG_NAME} v${updateInfo.latestVersion} (当前版本: v${CURRENT_VERSION})`)
    );
    console.log(
      yellow(`👉  全局更新命令: npm i -g ${PKG_NAME} 或使用 npm create @qingmeitks@latest`)
    );
    console.log(dim('──────────────────────────────────────────────────────────'));
  }
  console.log();

  // 5 步交互问答
  const answers = await promptProjectSetup();
  if (!answers) {
    return;
  }

  const { framework, projectName, targetDir, language, packageManager } = answers;
  const fullTargetDir = path.resolve(process.cwd(), targetDir);

  // 定位模板目录
  const templateName = `template-${framework}-${language}`;
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  let templateDir = path.resolve(__dirname, '../templates', templateName);

  if (!fs.existsSync(templateDir)) {
    // 兼容开发调试路径
    templateDir = path.resolve(__dirname, 'templates', templateName);
  }

  if (!fs.existsSync(templateDir)) {
    console.error(`\n❌ 未找到模板: ${templateName}\n`);
    process.exit(1);
  }

  // 拷贝模板文件
  copyDir(templateDir, fullTargetDir);

  // 动态更新 package.json
  const targetPkgPath = path.resolve(fullTargetDir, 'package.json');
  if (fs.existsSync(targetPkgPath)) {
    try {
      const pkgContent = JSON.parse(fs.readFileSync(targetPkgPath, 'utf-8'));
      pkgContent.name = projectName;
      pkgContent.version = '0.1.0';
      fs.writeFileSync(
        targetPkgPath,
        JSON.stringify(pkgContent, null, 2) + '\n',
        'utf-8'
      );
    } catch {
      // ignore json parse error
    }
  }

  // 启动命令指引
  const pmConfig = PACKAGE_MANAGERS.find((p) => p.name === packageManager)!;
  const isNest = framework === 'nestjs';
  const installCmd = pmConfig.commands.install;
  const devCmd = pmConfig.commands.dev(isNest);

  const relativeDir = path.relative(process.cwd(), fullTargetDir);

  console.log(`\n${green('✔')} ${bold('项目创建成功！')}\n`);
  console.log('接下来请执行以下命令启动项目：\n');

  if (relativeDir !== '') {
    console.log(`  ${cyan(`cd ${targetDir}`)}`);
  }
  console.log(`  ${cyan(installCmd)}`);
  console.log(`  ${cyan(devCmd)}`);

  console.log(`\n${dim('祝编码愉快！🚀')}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
