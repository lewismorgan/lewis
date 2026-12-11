/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import('./src/env.js')

/** @type {import("next").NextConfig} */
const config = {
  // CLAUDE.md already carries these instructions; don't regenerate AGENTS.md on `next dev`
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  // The showcase markdown is read from disk, including for unknown slugs at
  // request time
  outputFileTracingIncludes: {
    '/showcase/[[...slug]]': ['./showcase/**/*.md'],
  },
  experimental: {
    agentUpgrade: false,
  },
  // The slow mode toggle reads the query string, so direct visits need it
  async redirects() {
    return [
      {
        source: '/slow-mode',
        destination: '/?slowmode=true',
        permanent: false,
      },
    ]
  },
  // Keeps `/` fully static: only slow mode needs a render per request
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          has: [{ type: 'query', key: 'slowmode', value: 'true' }],
          destination: '/slow-mode',
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/u/1057112',
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
}

export default config
