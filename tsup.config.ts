import { defineConfig } from 'tsup';

export default defineConfig([
  {
    // Main CLI entry — gets the #!/usr/bin/env node shebang
    entry: ['src/index.ts'],
    format: ['esm'],
    target: 'node18',
    clean: true,
    dts: false,
    sourcemap: false,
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
