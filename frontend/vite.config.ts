import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const rootDir = import.meta.dirname;

export default defineConfig(({mode}) => {
  // Lee frontend/.env. Solo las variables con prefijo VITE_ llegan al navegador;
  // las demás (como API_PROXY_TARGET) se quedan en este archivo de configuración.
  const env = loadEnv(mode, rootDir, '');
  const host = env.FRONTEND_HOST || '127.0.0.1';
  const port = Number(env.FRONTEND_PORT || 3000);
  const apiTarget = env.API_PROXY_TARGET || 'http://127.0.0.1:4000';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    // Nunca publicar en el bundle variables que no empiecen por VITE_.
    envPrefix: 'VITE_',
    server: {
      host,
      port,
      strictPort: true,
      // Las llamadas a /api se reenvían al backend: el navegador nunca
      // conoce la dirección interna del servidor ni sus credenciales.
      proxy: {
        '/api': {target: apiTarget, changeOrigin: true, xfwd: true},
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: env.DISABLE_HMR !== 'true',
      watch: env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host,
      port,
      proxy: {
        '/api': {target: apiTarget, changeOrigin: true, xfwd: true},
      },
    },
    build: {
      // Sin source maps en producción para no publicar el código fuente.
      sourcemap: false,
    },
  };
});
