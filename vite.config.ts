import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const fontPreload: Plugin = {
  name: 'font-preload',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      if (!ctx.bundle) return html;
      const links = Object.keys(ctx.bundle)
        .filter((name) => /(?:inter|ibm-plex-sans)-latin-(?:400|600)-normal-.*\.woff2$/.test(name))
        .map((name) => `<link rel="preload" href="/${name}" as="font" type="font/woff2" crossorigin>`);
      return html.replace('</head>', `${links.join('')}</head>`);
    },
  },
};

export default defineConfig(({ mode }) => {
  const enableDevUi = mode !== 'production' || process.env.VITE_MOTION_GALLERY === 'true';
  return {
    define: {
      __ENABLE_DEV_UI__: JSON.stringify(enableDevUi),
    },
    plugins: [react(), tailwindcss(), fontPreload],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3001',
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/node_modules/')) {
              if (/\/node_modules\/(recharts|d3-|victory-vendor)/.test(normalized)) return 'charts';
              if (normalized.includes('/node_modules/motion/')) return 'motion';
              if (normalized.includes('/node_modules/lucide-react/')) return 'icons';
              if (/\/node_modules\/(react|react-dom|scheduler|react-router|@remix-run)\//.test(normalized)) return 'react-vendor';
              return 'vendor';
            }
            if (normalized.includes('/src/pages/platform') || normalized.includes('/src/components/platform')) return 'route-platform';
            if (normalized.includes('/src/pages/retail') || normalized.includes('/src/components/retail')) return 'route-retail';
            if (normalized.includes('/src/pages/school') || normalized.includes('/src/components/school')) return 'route-school';
            if (normalized.includes('/src/pages/accounts') || normalized.includes('/src/pages/admin') || normalized.includes('/src/components/accounts') || normalized.includes('/src/components/admin')) return 'route-accounts';
            if (normalized.includes('/src/pages/dev')) return 'route-dev';
            return undefined;
          },
        },
      },
    },
  };
});
