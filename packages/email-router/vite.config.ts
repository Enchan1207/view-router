import path from 'node:path'

import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    cloudflare({
      persistState: {
        path: path.resolve(import.meta.dirname, '../database/.wrangler/state'),
      },
    }),
  ],
  resolve: {
    alias: {
      src: path.resolve(import.meta.dirname, './src'),
    },
  },
})
