import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
            {
              name: 'vendor-motion',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
            },
            {
              name: 'vendor-icons',
              test: /node_modules[\\/]lucide-react[\\/]/,
            },
            {
              name: 'vendor-qr',
              test: /node_modules[\\/]html5-qrcode[\\/]/,
            },
            {
              name: 'vendor-realtime',
              test: /node_modules[\\/](socket\.io-client|engine\.io-client|axios)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['node_modules/**', 'dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'src/test/**',
        'src/**/*.{test,spec}.{js,jsx,ts,tsx}',
        '**/*.d.ts',
      ],
      thresholds: {
        'src/pages/Reservation/**': { lines: 70 },
        'src/pages/Checkout/**': { lines: 70 },
        'src/pages/Payment/**': { lines: 70 },
        'src/pages/DineIn/**': { lines: 70 },
        'src/pages/Kitchen/**': { lines: 70 },
        'src/features/auth/**': { lines: 70 },
        'src/features/menu/**': { lines: 70 },
        'src/features/kitchen/**': { lines: 70 },
        'src/services/**': { lines: 70 },
      },
    },
  },
})
