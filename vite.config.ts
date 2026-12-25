import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const VIRTUAL_SCORM_THEME_ID = 'virtual:scorm-theme';
const RESOLVED_VIRTUAL_SCORM_THEME_ID = '\0virtual:scorm-theme';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'scorm-local-theme-override',
        resolveId(id: string): string | null {
          if (id === VIRTUAL_SCORM_THEME_ID) {
            return RESOLVED_VIRTUAL_SCORM_THEME_ID;
          }
          return null;
        },
        load(id: string): string | null {
          if (id !== RESOLVED_VIRTUAL_SCORM_THEME_ID) {
            return null;
          }
          const isScormTarget = process.env.VITE_BUILD_TARGET === 'scorm';
          const localThemePath = path.resolve(__dirname, 'src/styles/theme.scorm.local.css');
          if (isScormTarget && fs.existsSync(localThemePath)) {
            const content = fs.readFileSync(localThemePath, 'utf8').trim();
            if (content.length > 0) {
              return "import '/src/styles/theme.scorm.local.css';";
            }
          }
          return "import '/src/styles/theme.portfolio.css';";
        },
      },
      // Copies src/assets into dist/ so root-relative URLs still resolve
      // in production builds if present.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
