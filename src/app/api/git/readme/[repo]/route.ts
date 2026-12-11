import type { NextRequest } from 'next/server'

import { getReadme, getRepositories } from '~/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ repo: string }> },
) {
  const { repo } = await params

  if (!repo) {
    return Response.json(
      { error: 'Repository name is required' },
      { status: 400 },
    )
  }

  // Only listed repos reach GitHub, so made-up names can't use up the token's
  // rate limit
  const repositories = await getRepositories(false)

  if (!repositories.some(({ name }) => name === repo)) {
    return Response.json(
      { error: 'README not found' },
      { status: 404, headers: { 'Cache-Control': 'public, s-maxage=300' } },
    )
  }

  const slowMode = request.nextUrl.searchParams.get('slowmode') === 'true'
  const readme = await getReadme(repo, slowMode)

  // Lets the CDN answer repeat requests. Slow mode has to reach the function.
  const cacheControl = (value: string) => ({
    'Cache-Control': slowMode ? 'no-store' : value,
  })

  if (!readme) {
    return Response.json(
      { error: 'README not found' },
      { status: 404, headers: cacheControl('public, s-maxage=300') },
    )
  }

  return Response.json(
    { content: readme },
    {
      headers: cacheControl(
        'public, s-maxage=3600, stale-while-revalidate=86400',
      ),
    },
  )
}
