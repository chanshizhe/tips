import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      pages: 'build',
      assets: 'build',
      fallback: 'index.html',
      precompress: false,
      strict: false
    }),
    prerender: {
      handleHttpError: ({ path, message }) => {
        // Ignore favicon and other asset errors during prerender
        if (path.includes('favicon') || path.includes('.png') || path.includes('.jpg')) {
          return;
        }
        console.warn(`Prerender error: ${message}`);
      }
    },
    alias: {
      '$lib': './src/lib',
      '$components': './src/lib/components',
      '$stores': './src/lib/stores',
      '$styles': './src/lib/styles',
      '$utils': './src/lib/utils',
      '$types': './src/lib/types'
    }
  }
};

export default config;
