import path from 'node:path';
import prompts from 'prompts';
import {
  bold,
  cyan,
  dim,
  green,
  red,
  yellow,
} from 'kolorist';
import {
  FRAMEWORKS,
  LANGUAGES,
  PACKAGE_MANAGERS,
} from './config.js';
import type {
  FrameworkType,
  LanguageType,
  PackageManagerType,
  ProjectAnswers,
} from './types.js';
import {
  emptyDir,
  formatTargetDir,
  isEmptyDir,
  pkgFromUserAgent,
  toValidPackageName,
} from './utils.js';

export async function promptProjectSetup(): Promise<ProjectAnswers | null> {
  const defaultPm = pkgFromUserAgent(process.env.npm_config_user_agent) || 'pnpm';

  let result: prompts.Answers<'framework' | 'projectName' | 'overwrite' | 'language' | 'packageManager' | 'confirm'>;

  const onCancel = () => {
    console.log(`\n${red('✖')} ${dim('操作已取消')}\n`);
    process.exit(0);
  };

  try {
    // ----------------------------------------------------
    // 第一步：选择后端框架
    // ----------------------------------------------------
    const frameworkRes = await prompts(
      {
        type: 'select',
        name: 'framework',
        message: '第一步：选择后端框架 (Select a framework)',
        choices: FRAMEWORKS.map((fw) => ({
          title: `${fw.color(bold(fw.displayName.padEnd(10)))} ${dim(fw.description)}`,
          value: fw.name,
        })),
        initial: 0,
      },
      { onCancel }
    );

    const selectedFramework = FRAMEWORKS.find(
      (f) => f.name === frameworkRes.framework
    )!;

    // ----------------------------------------------------
    // 第二步：输入项目名称 & 目录检测
    // ----------------------------------------------------
    let targetDir = '';
    let projectName = '';

    const projectNameRes = await prompts(
      {
        type: 'text',
        name: 'projectName',
        message: '第二步：项目名称 (Project name)',
        initial: selectedFramework.defaultProjectName,
        validate: (val) => {
          const trimmed = val.trim();
          return trimmed.length > 0 ? true : '项目名称不能为空';
        },
      },
      { onCancel }
    );

    projectName = projectNameRes.projectName.trim();
    targetDir = formatTargetDir(projectName) || selectedFramework.defaultProjectName;
    const fullTargetDir = path.resolve(process.cwd(), targetDir);

    // 检测目标目录是否非空
    if (!isEmptyDir(fullTargetDir)) {
      const overwriteRes = await prompts(
        {
          type: 'select',
          name: 'overwrite',
          message: `${yellow('⚠')} 目标目录 ${cyan(targetDir)} 已存在且非空，请选择处理方式:`,
          choices: [
            { title: `${red('清空目录')}并继续创建`, value: 'clear' },
            { title: '取消创建', value: 'cancel' },
          ],
          initial: 0,
        },
        { onCancel }
      );

      if (overwriteRes.overwrite === 'cancel') {
        console.log(`\n${red('✖')} ${dim('操作已取消')}\n`);
        process.exit(0);
      } else if (overwriteRes.overwrite === 'clear') {
        emptyDir(fullTargetDir);
      }
    }

    // ----------------------------------------------------
    // 第三步：选择开发语言
    // ----------------------------------------------------
    const availableLangs = LANGUAGES.filter((lang) =>
      selectedFramework.supportedLanguages.includes(lang.name)
    );

    let language: LanguageType = 'ts';
    if (availableLangs.length > 1) {
      const langRes = await prompts(
        {
          type: 'select',
          name: 'language',
          message: '第三步：选择开发语言 (Select language)',
          choices: availableLangs.map((lang) => ({
            title: `${lang.color(bold(lang.displayName.padEnd(12)))} ${lang.name === 'ts' ? dim('(推荐)') : ''}`,
            value: lang.name,
          })),
          initial: 0,
        },
        { onCancel }
      );
      language = langRes.language;
    } else {
      language = availableLangs[0].name;
    }

    // ----------------------------------------------------
    // 第四步：选择包管理器 / 运行时
    // ----------------------------------------------------
    const pmInitialIndex = PACKAGE_MANAGERS.findIndex(
      (pm) => pm.name === defaultPm
    );

    const pmRes = await prompts(
      {
        type: 'select',
        name: 'packageManager',
        message: '第四步：选择包管理器 / 运行时 (Select package manager / runtime)',
        choices: PACKAGE_MANAGERS.map((pm) => ({
          title: `${pm.color(bold(pm.displayName.padEnd(8)))} ${pm.name === defaultPm ? dim('(当前环境检测推荐)') : ''}`,
          value: pm.name,
        })),
        initial: pmInitialIndex >= 0 ? pmInitialIndex : 0,
      },
      { onCancel }
    );

    const packageManager: PackageManagerType = pmRes.packageManager;

    // ----------------------------------------------------
    // 第五步：确认创建清单
    // ----------------------------------------------------
    const selectedLangObj = LANGUAGES.find((l) => l.name === language)!;
    const selectedPmObj = PACKAGE_MANAGERS.find((p) => p.name === packageManager)!;

    console.log('\n' + cyan('┌───────────────────────── 创建清单 ─────────────────────────┐'));
    console.log(`│  ${bold('• 目标框架:')}  ${selectedFramework.color(selectedFramework.displayName)}`);
    console.log(`│  ${bold('• 项目名称:')}  ${green(projectName)}`);
    console.log(`│  ${bold('• 开发语言:')}  ${selectedLangObj.color(selectedLangObj.displayName)}`);
    console.log(`│  ${bold('• 包管理器:')}  ${selectedPmObj.color(selectedPmObj.displayName)}`);
    console.log(`│  ${bold('• 目标路径:')}  ${dim(fullTargetDir)}`);
    console.log(cyan('└───────────────────────────────────────────────────────────┘\n'));

    const confirmRes = await prompts(
      {
        type: 'confirm',
        name: 'confirm',
        message: '第五步：确认创建项目? (Ready to scaffold project?)',
        initial: true,
      },
      { onCancel }
    );

    if (!confirmRes.confirm) {
      console.log(`\n${red('✖')} ${dim('操作已取消')}\n`);
      process.exit(0);
    }

    return {
      framework: selectedFramework.name,
      projectName: toValidPackageName(projectName),
      targetDir,
      language,
      packageManager,
      confirm: true,
    };
  } catch (error) {
    console.log(`\n${red('✖')} ${dim('操作已中断')}\n`);
    return null;
  }
}
