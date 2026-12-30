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
  environments: {
    client: {
      build: {
        rolldownOptions: {
          input: path.resolve(import.meta.dirname, './src/client/index.tsx'),
          preserveEntrySignatures: 'strict',
          output: {
            entryFileNames: 'assets/admin-client.js',
          },
        },
      },
    },
  },
  resolve: {
    alias: {
      src: path.resolve(import.meta.dirname, './src'),
    },
  },
})
