import path from 'node:path'

import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    cloudflare({
      persistState: {
        path: path.resolve(import.meta.dirname, '../database/.wrangler/state'),
      },
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      src: path.resolve(import.meta.dirname, './src'),
    },
  },
})
