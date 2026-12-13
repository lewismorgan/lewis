import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { request } = vi.hoisted(() => ({ request: vi.fn() }))

vi.mock('@octokit/core', () => ({
  Octokit: class {
    request = request
  },
}))

import {
  getLanguages,
  getReadme,
  getRepoCommit,
  getRepos,
  getUser,
} from '~/server/octokit'

const commitResponse = (message: string) => ({
  data: [
    {
      sha: 'e3c9d69aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      html_url: 'https://github.com/lewismorgan/lewis/commit/e3c9d69',
      author: {
        login: 'lewismorgan',
        html_url: 'https://github.com/lewismorgan',
      },
      commit: {
        message,
        author: {
          name: 'lewis',
          email: '1057112+lewismorgan@users.noreply.github.com',
        },
        committer: { date: '2026-10-31T12:00:00Z' },
      },
    },
  ],
})

const mockGitHub = (message: string): void => {
  request.mockImplementation(async (route: string) => {
    if (route === 'GET /repos/{owner}/{repo}/commits') {
      return commitResponse(message)
    }
    throw new Error(`Unexpected route ${route}`)
  })
}

describe('getRepoCommit co-authors', () => {
  beforeEach(() => {
    request.mockReset()
  })

  // Regression: a squash-merged Claude Code commit rendered "+ Claude Opus 5.5"
  // linked to https://github.com/Claude Opus 5.5 after a failed user lookup.
  it('shows an AI agent co-author as a bot with no profile link', async () => {
    mockGitHub(
      'chore: setup (#119)\n\n- body\n\nCo-authored-by: Claude Opus 5.5 <noreply@anthropic.com>',
    )

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors).toEqual([
      {
        username: 'lewismorgan',
        profileUrl: 'https://github.com/lewismorgan',
        isBot: false,
      },
      { username: 'Claude Opus 5.5', isBot: true },
    ])
    // Authors come from the commit itself, with no user lookups
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('never builds a profile URL for a co-author without a GitHub login', async () => {
    mockGitHub('feat: pair work\n\nCo-authored-by: Jane Doe <jane@example.com>')

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors[1]).toEqual({ username: 'Jane Doe', isBot: false })
    for (const author of commit?.authors ?? []) {
      expect(author.profileUrl ?? '').not.toMatch(/\s/)
    }
  })

  it('resolves a human co-author from their GitHub noreply email', async () => {
    mockGitHub(
      'fix: thing\n\nCo-authored-by: Alice Smith <42+alice@users.noreply.github.com>',
    )

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors[1]).toEqual({
      username: 'alice',
      profileUrl: 'https://github.com/alice',
      isBot: false,
    })
  })
})

describe('getRepoCommit primary author', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('requests the given repo and count', async () => {
    mockGitHub('fix: thing')

    const [commit] = await getRepoCommit({ repo: 'dotfiles', count: 3 })

    expect(request).toHaveBeenCalledWith('GET /repos/{owner}/{repo}/commits', {
      owner: 'lewismorgan',
      repo: 'dotfiles',
      per_page: 3,
    })
    expect(commit).toMatchObject({
      repo: 'dotfiles',
      sha: 'e3c9d69aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      date: '2026-10-31T12:00:00Z',
      message: 'fix: thing',
      url: 'https://github.com/lewismorgan/lewis/commit/e3c9d69',
    })
  })

  it('strips the [bot] tag from a bot account', async () => {
    const response = commitResponse('chore(deps): bump')
    response.data[0]!.author = {
      login: 'dependabot[bot]',
      html_url: 'https://github.com/apps/dependabot',
    }
    request.mockResolvedValue(response)

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors[0]).toEqual({
      username: 'dependabot',
      profileUrl: 'https://github.com/apps/dependabot',
      isBot: true,
    })
  })

  it('shows the git author name unlinked when no GitHub account is attached', async () => {
    const response = commitResponse('fix: thing')
    // GitHub sends null when the commit email matches no account
    ;(response.data[0] as { author: unknown }).author = null
    request.mockResolvedValue(response)

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors).toEqual([{ username: 'lewis', isBot: false }])
  })

  it('falls back to Unknown when the commit has no author at all', async () => {
    const response = commitResponse('fix: thing')
    ;(response.data[0] as { author: unknown }).author = null
    ;(response.data[0]!.commit as { author: unknown }).author = null
    request.mockResolvedValue(response)

    const [commit] = await getRepoCommit({ repo: 'lewis', count: 1 })

    expect(commit?.authors).toEqual([{ username: 'Unknown', isBot: false }])
  })
})

describe('getUser', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('returns the profile fields and drops the rest', async () => {
    const profile = {
      login: 'lewismorgan',
      id: 1057112,
      avatar_url: 'https://avatars.githubusercontent.com/u/1057112',
      url: 'https://api.github.com/users/lewismorgan',
      html_url: 'https://github.com/lewismorgan',
      repos_url: 'https://api.github.com/users/lewismorgan/repos',
      type: 'User',
      name: 'Lewis Morgan',
      blog: 'https://lewismorgan.dev',
      location: null,
      bio: 'Software engineer',
      public_repos: 20,
      created_at: '2011-09-25T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
      total_private_repos: 30,
      owned_private_repos: 28,
    }
    request.mockResolvedValue({
      data: { ...profile, followers: 5, plan: { name: 'pro' } },
    })

    const user = await getUser()

    expect(request).toHaveBeenCalledWith('GET /user', {})
    expect(user).toEqual(profile)
  })

  it('coerces the id to a number', async () => {
    request.mockResolvedValue({ data: { login: 'lewismorgan', id: '42' } })

    const user = await getUser()

    expect(user.id).toBe(42)
  })
})

describe('getRepos', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('requests public repos owned by the user, most recently pushed first', async () => {
    request.mockResolvedValue({ data: [] })

    await getRepos()

    expect(request).toHaveBeenCalledWith('GET /user/repos', {
      visibility: 'public',
      affiliation: 'owner',
      sort: 'pushed',
      per_page: 15,
    })
  })

  it('keeps only the fields the site uses', async () => {
    request.mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'lewis',
          description: 'My site',
          languages_url:
            'https://api.github.com/repos/lewismorgan/lewis/languages',
          commits_url:
            'https://api.github.com/repos/lewismorgan/lewis/commits{/sha}',
          url: 'https://api.github.com/repos/lewismorgan/lewis',
          html_url: 'https://github.com/lewismorgan/lewis',
          fork: false,
          stargazers_count: 3,
        },
      ],
    })

    const repos = await getRepos()

    expect(repos).toEqual([
      {
        id: 1,
        name: 'lewis',
        description: 'My site',
        languages_url:
          'https://api.github.com/repos/lewismorgan/lewis/languages',
        commits_url:
          'https://api.github.com/repos/lewismorgan/lewis/commits{/sha}',
        url: 'https://api.github.com/repos/lewismorgan/lewis',
        html_url: 'https://github.com/lewismorgan/lewis',
        fork: false,
      },
    ])
  })

  it('turns a missing description into an empty string', async () => {
    request.mockResolvedValue({
      data: [{ id: 2, name: 'ajour', description: null, fork: true }],
    })

    const [repo] = await getRepos()

    expect(repo?.description).toBe('')
  })
})

describe('getLanguages', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('returns the byte counts per language for the repo', async () => {
    request.mockResolvedValue({ data: { TypeScript: 9000, CSS: 120 } })

    const languages = await getLanguages('lewis')

    expect(request).toHaveBeenCalledWith(
      'GET /repos/{owner}/{repo}/languages',
      { owner: 'lewismorgan', repo: 'lewis' },
    )
    expect(languages).toEqual({ TypeScript: 9000, CSS: 120 })
  })
})

describe('getReadme', () => {
  beforeEach(() => {
    request.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('requests the raw README for the repo', async () => {
    request.mockResolvedValue({ data: '# lewis' })

    const readme = await getReadme('lewis')

    expect(request).toHaveBeenCalledWith('GET /repos/{owner}/{repo}/readme', {
      owner: 'lewismorgan',
      repo: 'lewis',
      mediaType: { format: 'raw' },
    })
    expect(readme).toBe('# lewis')
  })

  it('returns null and logs when GitHub errors', async () => {
    const error = new Error('Not Found')
    request.mockRejectedValue(error)
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    const readme = await getReadme('no-readme')

    expect(readme).toBeNull()
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to fetch README for no-readme:',
      error,
    )
  })
})
