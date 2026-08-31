# Contributing to @qingmeitks/create

**English** | [简体中文](./CONTRIBUTING_ZH.md)

Thank you for your interest in **@qingmeitks/create**!

---

## 📌 Project Maintenance Policy

**@qingmeitks/create is maintained as a dedicated open-source project under the Qingmei organization. We currently do NOT accept external Pull Requests (PRs) without prior discussion.**

### Why this policy?
- **Minimalist & Zero-Bloat Philosophy**: To keep the scaffolding tool ultralight, fast (< 0.05s execution), and free from unnecessary dependencies.
- **Architectural Cohesion**: To maintain consistent design guidelines across built-in templates (NestJS, Express, Koa, Fastify, Hono) and runtime adapters.
- **Reliability & Release Cadence**: To ensure high release stability across npm registry distributions.

---

## 💬 How You Can Contribute

Although we do not accept unsolicited direct code pull requests, your feedback and involvement are greatly valued:

1. 🐛 **Bug Reports**: If you encounter any bugs, crashes, or template errors, please open an issue on [GitHub Issues](https://github.com/qingmeitks/qingmei-create/issues) with reproduction steps and logs.
2. 💡 **Feature & Template Requests**: Feel free to share ideas for new frameworks, runtimes, or tooling enhancements in the [Issues](https://github.com/qingmeitks/qingmei-create/issues) section.
3. 🍴 **Fork & Personal Customization**: Under the terms of the MIT License, you are free to fork this repository at [https://github.com/qingmeitks/qingmei-create](https://github.com/qingmeitks/qingmei-create) and adapt it for your team or organization's needs.

---

## 🛠️ Local Development

If you are developing or testing locally:

```bash
# Clone the repository
git clone https://github.com/qingmeitks/qingmei-create.git
cd qingmei-create

# Install dependencies
pnpm install # or npm install

# Start watch mode
pnpm run dev

# Build the CLI
pnpm run build

# Run automated scaffolding tests for all 9 templates
pnpm test

# Automated blueprint update and full template synchronization
pnpm run sync:templates
```

Thank you for your understanding and support! ❤️
