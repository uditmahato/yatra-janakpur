import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the built game works from any folder on any host.
  base: './',
  build: {
    target: 'es2022',
    // Three.js alone is larger than Vite's default 500 kB warning.
    chunkSizeWarningLimit: 900,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
