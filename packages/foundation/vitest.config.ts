import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      // TODO: なんらか環境変数などでスイッチできるようにする
      enabled: false,
      exclude: ['dist/*'],
    },
  },
})
