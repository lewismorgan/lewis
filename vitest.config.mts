import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/__tests__/setup.ts',
    exclude: [
      'node_modules',
      'dist',
      '.idea',
      '.git',
      '.cache',
      'test/**',
      'src/components/ui/__tests__/**',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'json-summary', 'html', 'clover'],
      reportOnFailure: true,
      // Count untested files as uncovered instead of leaving them out of the report
      include: ['src/**/*.{ts,tsx}'],
      // A little under current coverage, so small refactors don't fail CI.
      // Raise as proxy.ts, showcase.ts and the repos route get unit tests.
      thresholds: {
        statements: 85,
        branches: 85,
        functions: 75,
        lines: 85,
      },
      exclude: [
        'node_modules/',
        'src/__tests__/**',
        '**/*.test.{ts,tsx}',
        '**/__tests__/**',
        'src/components/ui/**', // shadcn components
        // Covered by Playwright only: Vitest can't render async server components
        'src/components/server/**',
        'src/app/**/{page,layout,not-found}.tsx',
        'src/app/{robots,sitemap}.ts',
        '*.config.*',
        'src/env.js',
      ],
    },
  },
})
