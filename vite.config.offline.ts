import { defineConfig, Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const INLINE_FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Crect x='6' y='6' width='116' height='116' rx='28' fill='%23F6EFE2' stroke='%232B241E' stroke-width='6'/%3E%3Ccircle cx='64' cy='58' r='28' fill='%23EB7A63' stroke='%232B241E' stroke-width='5'/%3E%3C/svg%3E";

function standaloneOfflineHtmlPlugin(): Plugin {
  return {
    name: 'standalone-offline-html',
    transformIndexHtml(html) {
      return html
        .replace(/<link rel="manifest"[^>]*>\s*/g, '')
        .replace(
          /<link rel="icon"[^>]*>/g,
          `<link rel="icon" type="image/svg+xml" href="${INLINE_FAVICON}" />`
        );
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [standaloneOfflineHtmlPlugin(), viteSingleFile()],
  build: {
    outDir: 'dist-offline',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    sourcemap: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
