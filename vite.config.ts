import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';

// Set VITE_BASE=/<repo-name>/ when hosting on GitHub Pages (the workflow does this for you).
export default defineConfig(({mode}) => ({
  base: loadEnv(mode, '.', 'VITE_').VITE_BASE ?? '/',
  plugins: [react()],
  build: {rollupOptions: {input: {main: 'index.html', manage: 'manage.html'}}},
}));
