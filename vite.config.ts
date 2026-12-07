/** Web開発サーバーとCSSの設定。 */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

export default defineConfig(({ mode }) => {
  const { API_PORT } = loadEnv(mode, process.cwd(), 'API_PORT');
  const { APP_PORT } = loadEnv(mode, process.cwd(), 'APP_PORT');
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: Number(APP_PORT || 5173),
      watch: { useFsEvents: false, usePolling: false },
      proxy: {
        '/api': `http://127.0.0.1:${Number(API_PORT || 8787)}`,
      },
    },
    css: {
      postcss: {
        plugins: [tailwindcss({ content: ['./index.html', './src/**/*.{ts,tsx}'] }), autoprefixer()],
      },
    },
  };
});
