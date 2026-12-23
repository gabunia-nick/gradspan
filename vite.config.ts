import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep the deployed source link tied to the revision built on GitHub Actions.
const { GITHUB_REPOSITORY, GITHUB_SHA } = process.env;
const githubSource = GITHUB_REPOSITORY && GITHUB_SHA
  ? `https://github.com/${GITHUB_REPOSITORY}/tree/${GITHUB_SHA}`
  : '';

// Render with the same Vite aliases, asset URLs and environment as the client.
function prerender(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'gradspan-prerender',
    apply: (_, env) => env.command === 'build' && !env.isSsrBuild,
    configResolved(resolved) { config = resolved; },
    async transformIndexHtml(html) {
      const marker = '<div id="root"></div>';
      if (!html.includes(marker)) throw new Error('Missing Gradspan root in index.html');

      const outDir = await mkdtemp(path.join(config.root, 'node_modules/.gradspan-'));
      try {
        await build({
          base: config.base,
          mode: config.mode,
          logLevel: config.logLevel,
          build: { ssr: 'src/entry-server.tsx', outDir, copyPublicDir: false },
        });
        const { render } = await import(pathToFileURL(path.join(outDir, 'entry-server.js')).href);
        return html.replace(marker, () => `<div id="root">${render()}</div>`);
      } finally {
        await rm(outDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), prerender()],
  define: { 'import.meta.env.GITHUB_SOURCE_URL': JSON.stringify(githubSource) },
  build: {
    rollupOptions: {
      output: {
        assetFileNames: asset => {
          if (asset.names.includes('LICENSE')) return 'LICENSE.txt';
          if (asset.names.includes('EXPORTED_CSS_LICENSE.txt')) return 'EXPORTED_CSS_LICENSE.txt';
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
  resolve: {
    alias: {
      "types": path.resolve(__dirname, './src/types'),
      "components": path.resolve(__dirname, './src/components'),
      "contexts": path.resolve(__dirname, './src/contexts')
    }
  }
})
