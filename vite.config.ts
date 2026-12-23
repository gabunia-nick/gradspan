import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep the deployed source link tied to the revision built on GitHub Actions.
const { GITHUB_REPOSITORY, GITHUB_SHA } = process.env;
const githubSource = GITHUB_REPOSITORY && GITHUB_SHA
  ? `https://github.com/${GITHUB_REPOSITORY}/tree/${GITHUB_SHA}`
  : '';

export default defineConfig({
  plugins: [react()],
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
