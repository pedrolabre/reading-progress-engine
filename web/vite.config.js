import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const GITHUB_PAGES_BASE_PATH = '/reading-progress-engine/';

function spaFallback404Plugin() {
  let outDir = 'dist';

  return {
    name: 'spa-fallback-404',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      const fallbackPath = path.join(outDir, '404.html');

      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, fallbackPath);
      }
    },
  };
}

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? GITHUB_PAGES_BASE_PATH : '/',
  plugins: [spaFallback404Plugin()],
});
