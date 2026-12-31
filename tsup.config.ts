import fs from 'node:fs';
import { defineConfig } from 'tsup';

const pkg = JSON.parse(
  fs.readFileSync(new URL('./package.json', import.meta.url), 'utf-8')
) as { name: string; version: string };

export default defineConfig([
  {
    // Main CLI entry — gets the #!/usr/bin/env node shebang
    entry: ['src/index.ts'],
    format: ['esm'],
    target: 'node18',
    clean: true,
    dts: false,
    sourcemap: false,
    define: {
      __PKG_NAME__: JSON.stringify(pkg.name),
      __PKG_VERSION__: JSON.stringify(pkg.version),
    },
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
  {
    // Background worker — no shebang, spawned by Node directly
    entry: ['src/update-worker.ts'],
    format: ['esm'],
    target: 'node18',
    clean: false,
    dts: false,
    sourcemap: false,
  },
]);
