# @qingmeitks/create 贡献指南与维护政策

[English](./CONTRIBUTING.md) | **简体中文**

感谢您对 **@qingmeitks/create** 的关注与支持！

---

## 📌 项目维护政策声明

**@qingmeitks/create 由青袂团队独立维护与演进。本项目当前暂不接收未经提前讨论的外部 Pull Request (PR)。**

### 为什么采用此政策？
- **极简与轻量理念**：严格控制代码体积与依赖包引入，确保脚手架秒级启动与极致精炼。
- **模板一致性与稳定性**：确保内置的各后端框架（NestJS、Express、Koa、Fastify、Hono）及运行时适配方案遵循统一、稳定的工程标准。
- **发版质量把控**：保证 npm registry 发布的每一个版本均具备强确定性与高可靠性。

---

## 💬 您可以通过以下方式参与互动

虽然我们暂不直接接受无预告的代码合并请求，但非常欢迎您通过以下方式参与：

1. 🐛 **提交 Bug 报告**：如果您在运行或使用中遇到任何异常、模板报错或兼容性问题，欢迎在 [GitHub Issues](https://github.com/qingmeitks/qingmei-create/issues) 中详细反馈复现步骤与错误日志。
2. 💡 **提出框架与特性建议**：欢迎在 [Issues](https://github.com/qingmeitks/qingmei-create/issues) 中交流新的后端框架、运行时（如 Deno/Bun）支持需求与改进建议。
3. 🍴 **Fork 与定制开发**：根据 MIT 开源许可证，您可以自由 Fork 仓库 [https://github.com/qingmeitks/qingmei-create](https://github.com/qingmeitks/qingmei-create) 并针对您团队的特定需求做个性化定制或内部发布。

---

## 🛠️ 本地开发与调试

```bash
# 克隆仓库
git clone https://github.com/qingmeitks/qingmei-create.git
cd qingmei-create

# 安装开发依赖
pnpm install # 或 npm install

# 启动监听构建
pnpm run dev

# 生产编译
pnpm run build

# 运行全量 9 套模板自动化测试
pnpm test

# 自动探测升级与全量模板同步
pnpm run sync:templates
```

感谢您的理解与支持！❤️
