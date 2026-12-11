/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import('./src/env.js')

// Report-only until it has run clean in production. Inline scripts and styles
// come from Next and next-themes; nonces would make `/` render per request.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  // READMEs embed images from arbitrary hosts
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  // Browsers ignore frame-ancestors in a report-only policy, so it's enforced
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  {
    key: 'Content-Security-Policy-Report-Only',
    value: contentSecurityPolicy,
  },
]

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
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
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
