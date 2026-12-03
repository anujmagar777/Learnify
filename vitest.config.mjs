import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Match the "@/*" alias in jsconfig.json.
const root = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');

export default defineConfig({
  resolve: {
    alias: { '@': root },
  },
  test: {
    environment: 'node',
    include: ['**/*.{test,spec}.{js,jsx,mjs}'],
    exclude: ['node_modules/**', '.next/**', 'drizzle/**'],
  },
});
