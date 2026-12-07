import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    root: resolve(import.meta.dirname, 'src/renderer'),
    plugins: [react(), tailwindcss()],
    // Duas páginas: o painel e a mini-barra de gravação (janela própria, sempre no topo).
    build: {
      rollupOptions: {
        input: {
          index: resolve(import.meta.dirname, 'src/renderer/index.html'),
          minibarra: resolve(import.meta.dirname, 'src/renderer/minibarra.html'),
        },
      },
    },
    // Sem isso, o pré-bundle do Vite (dev) pode gerar duas cópias do React
    // (uma para react-dom/client, outra para o app) e dar "Invalid hook call".
    resolve: { dedupe: ['react', 'react-dom'] },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        '@heroui/react',
        'lucide-react',
      ],
    },
  },
});
