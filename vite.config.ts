import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'url';

// https://vitejs.dev/config/

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg'],
    include: ['react', 'react-dom', 'lucide-react']
  },
  build: {
    target: 'es2020',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'ui-components', test: /node_modules\/(radix-ui|@radix-ui|@floating-ui)\// },
            { name: 'audio-processing', test: /node_modules\/(wavesurfer\.js|meyda)\// },
            { name: 'ffmpeg-core', test: /node_modules\/@ffmpeg\// },
            {
              name: 'utils',
              test: /node_modules\/(clsx|tailwind-merge|class-variance-authority)\//
            },
            { name: 'icons', test: /node_modules\/lucide-react\// }
          ]
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }
});
