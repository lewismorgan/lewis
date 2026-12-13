import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getReadme, getRepos, cacheLife } = vi.hoisted(() => ({
  getReadme: vi.fn(),
  getRepos: vi.fn(),
  cacheLife: vi.fn(),
}))

vi.mock('~/server/octokit', () => ({ getReadme, getRepos }))
vi.mock('next/cache', () => ({ cacheLife }))

import { GET } from '~/app/api/git/readme/[repo]/route'

const callRoute = (repo: string, query = ''): Promise<Response> =>
  GET(new NextRequest(`http://localhost/api/git/readme/${repo}${query}`), {
    params: Promise.resolve({ repo }),
  })

describe('GET /api/git/readme/[repo]', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    getReadme.mockResolvedValue('# Hello')
    getRepos.mockResolvedValue([
      { name: 'lewis' },
      { name: 'no-readme' },
      { name: 'dotfiles-old' },
    ])
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.resetAllMocks()
  })

  it('returns the README without delay by default', async () => {
    const response = await callRoute('lewis')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ content: '# Hello' })
    expect(getReadme).toHaveBeenCalledWith('lewis')
    expect(response.headers.get('Cache-Control')).toBe(
      'public, s-maxage=3600, stale-while-revalidate=86400',
    )
  })

  it('delays the README in slow mode', async () => {
    let settled = false
    const pending = callRoute('lewis', '?slowmode=true').then(response => {
      settled = true
      return response
    })

    await vi.advanceTimersByTimeAsync(1999)
    expect(settled).toBe(false)
    expect(getReadme).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    const response = await pending
    expect(settled).toBe(true)
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(getReadme).toHaveBeenCalledWith('lewis')
  })

  it.each(['not-a-repo', 'dotfiles-old'])(
    'returns a cacheable 404 for unlisted repo %s without fetching it',
    async repo => {
      const response = await callRoute(repo, '?slowmode=true')

      expect(response.status).toBe(404)
      expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=300')
      expect(getReadme).not.toHaveBeenCalled()
    },
  )

  it('returns 404 when the repository has no README', async () => {
    getReadme.mockResolvedValue(null)

    const response = await callRoute('no-readme')

    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=300')
    expect(await response.json()).toEqual({ error: 'README not found' })
    expect(cacheLife).toHaveBeenCalledWith('minutes')
  })

  it('returns 400 when no repository name is given', async () => {
    const response = await callRoute('')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: 'Repository name is required',
    })
    expect(getRepos).not.toHaveBeenCalled()
    expect(getReadme).not.toHaveBeenCalled()
  })
})
