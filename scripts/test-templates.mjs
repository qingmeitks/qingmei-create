import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const cliBin = path.resolve(projectRoot, 'dist/index.js');

if (!fs.existsSync(cliBin)) {
  console.error('❌ Built CLI not found at dist/index.js. Run "npm run build" first.');
  process.exit(1);
}

const ALL_TEMPLATES = [
  { name: 'nestjs-ts', entry: 'dist/main.js', hasHealth: false, fixedPort: null },
  { name: 'express-ts', entry: 'dist/index.js', hasHealth: true, fixedPort: null },
  { name: 'express-js', entry: 'src/index.js', hasHealth: true, fixedPort: null },
  { name: 'koa-ts', entry: 'dist/index.js', hasHealth: true, fixedPort: null },
  { name: 'koa-js', entry: 'src/index.js', hasHealth: true, fixedPort: null },
  { name: 'fastify-ts', entry: 'dist/index.js', hasHealth: true, fixedPort: null },
  { name: 'fastify-js', entry: 'src/index.js', hasHealth: true, fixedPort: null },
  { name: 'hono-ts', entry: 'dist/index.js', hasHealth: false, fixedPort: 3000 },
  { name: 'hono-js', entry: 'src/index.js', hasHealth: true, fixedPort: null },
];

function parseSelectedTemplates(argv) {
  const onlyIdx = argv.indexOf('--only');
  let raw = [];
  if (onlyIdx >= 0 && argv[onlyIdx + 1]) {
    raw = argv[onlyIdx + 1].split(',').map((s) => s.trim()).filter(Boolean);
  } else {
    raw = argv.filter((a) => !a.startsWith('-'));
  }

  if (raw.length === 0) return ALL_TEMPLATES;

  const selected = [];
  for (const name of raw) {
    const match = ALL_TEMPLATES.find((t) => t.name === name);
    if (!match) {
      throw new Error(
        `Unknown template "${name}". Available: ${ALL_TEMPLATES.map((t) => t.name).join(', ')}`
      );
    }
    selected.push(match);
  }
  return selected;
}

function runCmd(cmd, args, cwd, env = process.env) {
  const res = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.error) {
    throw new Error(`Command failed (${cmd} ${args.join(' ')}): ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`Command exited with ${res.status}: ${cmd} ${args.join(' ')}`);
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : null;
      server.close(() => {
        if (port) resolve(port);
        else reject(new Error('Failed to allocate a free port'));
      });
    });
    server.on('error', reject);
  });
}

async function waitForHttpOk(url, timeoutMs = 15_000, getLogs) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        return res;
      }
      lastError = new Error(`Unexpected HTTP status ${res.status} from ${url}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  const logs = getLogs ? getLogs() : '';
  throw new Error(
    `Timed out waiting for ${url} (${lastError?.message || 'no response'})${logs ? `\nServer logs:\n${logs}` : ''}`
  );
}

async function stopServer(child) {
  if (child.exitCode !== null) return;

  await new Promise((resolve) => {
    const killTimer = setTimeout(() => {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
    }, 5_000);

    child.once('exit', () => {
      clearTimeout(killTimer);
      resolve();
    });

    child.kill('SIGTERM');
  });
}

async function testTemplate(template, tempRoot) {
  console.log(`\n▶ [${template.name}] Scaffolding...`);
  const targetDir = path.join(tempRoot, `smoke-${template.name}`);
  const env = { ...process.env, NO_UPDATE_NOTIFIER: '1' };

  // 1. Scaffold via real built CLI (force built-in template)
  runCmd(
    process.execPath,
    [cliBin, targetDir, '-t', template.name, '-p', 'npm', '-y', '--no-git', '--offline'],
    projectRoot,
    env
  );

  // 2. Install dependencies
  console.log(`  • [${template.name}] Installing dependencies...`);
  runCmd('npm', ['install', '--no-audit', '--no-fund'], targetDir, env);

  const pkg = JSON.parse(
    fs.readFileSync(path.join(targetDir, 'package.json'), 'utf-8')
  );

  // 3. Typecheck if script exists
  if (pkg.scripts?.typecheck) {
    console.log(`  • [${template.name}] Running typecheck...`);
    runCmd('npm', ['run', 'typecheck'], targetDir, env);
  }

  // 4. Build if script exists
  if (pkg.scripts?.build) {
    console.log(`  • [${template.name}] Building...`);
    runCmd('npm', ['run', 'build'], targetDir, env);
  }

  // 5. Boot server and probe HTTP endpoints
  const entryPath = path.join(targetDir, template.entry);
  assert.ok(fs.existsSync(entryPath), `[${template.name}] missing entry: ${template.entry}`);

  const port = template.fixedPort ?? (await getFreePort());
  console.log(`  • [${template.name}] Booting on port ${port}...`);

  let output = '';
  const child = spawn(process.execPath, [entryPath], {
    cwd: targetDir,
    env: { ...env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout?.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr?.on('data', (chunk) => {
    output += chunk.toString();
  });

  try {
    const rootRes = await waitForHttpOk(
      `http://127.0.0.1:${port}/`,
      15_000,
      () => output
    );
    assert.equal(rootRes.status, 200);

    if (template.hasHealth) {
      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      assert.equal(healthRes.status, 200, `[${template.name}] GET /health failed`);
      const body = await healthRes.json();
      assert.equal(body.status, 'ok', `[${template.name}] unexpected /health payload`);
    }
  } finally {
    await stopServer(child);
  }

  console.log(`  ✔ [${template.name}] install / typecheck / build / HTTP smoke test passed.`);
}

async function main() {
  const selected = parseSelectedTemplates(process.argv.slice(2));
  console.log(
    `🔥 Starting real template smoke tests for: ${selected.map((t) => t.name).join(', ')}`
  );

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'qingmei-template-smoke-'));
  try {
    for (const template of selected) {
      await testTemplate(template, tempRoot);
    }
    console.log(`\n🎉 All ${selected.length} template smoke tests passed!\n`);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('\n❌ Template smoke test failed:', err);
  process.exit(1);
});
