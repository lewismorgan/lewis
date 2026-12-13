import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const {
  getUser,
  getRepos,
  getRepoCommit,
  getLanguages,
  fetchReadme,
  cacheLife,
} = vi.hoisted(() => ({
  getUser: vi.fn(),
  getRepos: vi.fn(),
  getRepoCommit: vi.fn(),
  getLanguages: vi.fn(),
  fetchReadme: vi.fn(),
  cacheLife: vi.fn(),
}))

vi.mock('~/server/octokit', () => ({
  getUser,
  getRepos,
  getRepoCommit,
  getLanguages,
  getReadme: fetchReadme,
}))
vi.mock('next/cache', () => ({ cacheLife }))

import { type GitCommit, type RepositoryData } from '~/lib/types'
import {
  getLatestCommit,
  getMyGit,
  getReadme,
  getRepoLanguages,
  getRepositories,
} from '~/server'

const repo = (name: string, extra: Partial<RepositoryData> = {}) => ({
  id: 1,
  name,
  fork: false,
  url: `https://api.github.com/repos/lewismorgan/${name}`,
  description: `About ${name}`,
  languages_url: `https://api.github.com/repos/lewismorgan/${name}/languages`,
  commits_url: `https://api.github.com/repos/lewismorgan/${name}/commits{/sha}`,
  html_url: `https://github.com/lewismorgan/${name}`,
  ...extra,
})

const commit: GitCommit = {
  repo: 'lewis',
  sha: 'e3c9d69aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  date: '2026-10-31T12:00:00Z',
  authors: [
    {
      username: 'lewismorgan',
      profileUrl: 'https://github.com/lewismorgan',
      isBot: false,
    },
  ],
  message: 'fix: thing',
  url: 'https://github.com/lewismorgan/lewis/commit/e3c9d69',
}

/** Asserts the promise is still pending until exactly `ms` have passed */
const expectDelay = async <T>(promise: Promise<T>, ms: number): Promise<T> => {
  let settled = false
  void promise.then(() => {
    settled = true
  })

  await vi.advanceTimersByTimeAsync(ms - 1)
  expect(settled).toBe(false)

  await vi.advanceTimersByTimeAsync(1)
  expect(settled).toBe(true)

  return promise
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  vi.restoreAllMocks()
})

describe('getRepositories', () => {
  it('shapes each repo into the fields the page uses', async () => {
    getRepos.mockResolvedValue([repo('lewis')])

    const repositories = await getRepositories(false)

    expect(repositories).toEqual([
      {
        name: 'lewis',
        fork: false,
        url: 'https://github.com/lewismorgan/lewis',
        description: 'About lewis',
        languages_url:
          'https://api.github.com/repos/lewismorgan/lewis/languages',
        html_url: 'https://github.com/lewismorgan/lewis',
      },
    ])
  })

  it('hides blacklisted repos regardless of case', async () => {
    getRepos.mockResolvedValue([
      repo('lewis'),
      repo('dotfiles-old'),
      repo('html-basics'),
      repo('LEWIS-WEBAPP'),
      repo('ISM4300_HelloWorld'),
      repo('dotfiles'),
    ])

    const repositories = await getRepositories(false)

    expect(repositories.map(({ name }) => name)).toEqual(['lewis', 'dotfiles'])
  })

  it('keeps the fork flag', async () => {
    getRepos.mockResolvedValue([repo('ajour', { fork: true })])

    const [repository] = await getRepositories(false)

    expect(repository?.fork).toBe(true)
  })

  it('turns a missing description into an empty string', async () => {
    getRepos.mockResolvedValue([
      repo('lewis', { description: undefined as unknown as string }),
    ])

    const [repository] = await getRepositories(false)

    expect(repository?.description).toBe('')
  })

  it('caches the repo list for hours', async () => {
    getRepos.mockResolvedValue([])

    await getRepositories(false)

    expect(cacheLife).toHaveBeenCalledWith('hours')
  })

  it('waits a second before fetching in slow mode', async () => {
    getRepos.mockResolvedValue([repo('lewis')])

    const pending = getRepositories(true)
    await vi.advanceTimersByTimeAsync(999)
    expect(getRepos).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(await pending).toHaveLength(1)
    expect(getRepos).toHaveBeenCalledTimes(1)
  })
})

describe('getLatestCommit', () => {
  it('fetches one commit for the repo and returns it', async () => {
    getRepoCommit.mockResolvedValue([commit])

    const latest = await getLatestCommit('lewis', false)

    expect(getRepoCommit).toHaveBeenCalledWith({ repo: 'lewis', count: 1 })
    expect(latest).toEqual(commit)
  })

  it('returns undefined and logs when the repo has no commits', async () => {
    getRepoCommit.mockResolvedValue([])
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    const latest = await getLatestCommit('empty', false)

    expect(latest).toBeUndefined()
    expect(consoleError).toHaveBeenCalledWith('No commits found for', 'empty')
  })

  it('delays the commit by two seconds in slow mode', async () => {
    getRepoCommit.mockResolvedValue([commit])

    const latest = await expectDelay(getLatestCommit('lewis', true), 2000)

    expect(latest).toEqual(commit)
  })
})

describe('getRepoLanguages', () => {
  it('orders languages from most to least used', async () => {
    getLanguages.mockResolvedValue({ TypeScript: 100, CSS: 5000, HTML: 300 })

    const languages = await getRepoLanguages('lewis', false)

    expect(getLanguages).toHaveBeenCalledWith('lewis')
    expect(languages).toEqual(['CSS', 'HTML', 'TypeScript'])
  })

  it('returns no languages for an empty repo', async () => {
    getLanguages.mockResolvedValue({})

    expect(await getRepoLanguages('empty', false)).toEqual([])
  })

  it('delays the languages by two seconds in slow mode', async () => {
    getLanguages.mockResolvedValue({ Rust: 10 })

    const languages = await expectDelay(getRepoLanguages('lewis', true), 2000)

    expect(languages).toEqual(['Rust'])
    expect(getLanguages).toHaveBeenCalledTimes(1)
  })
})

describe('getReadme', () => {
  it('returns the README and caches it for hours', async () => {
    fetchReadme.mockResolvedValue('# lewis')

    const readme = await getReadme('lewis', false)

    expect(fetchReadme).toHaveBeenCalledWith('lewis')
    expect(readme).toBe('# lewis')
    expect(cacheLife).toHaveBeenCalledWith('hours')
  })

  it('caches a missing README for minutes so it is retried sooner', async () => {
    fetchReadme.mockResolvedValue(null)

    const readme = await getReadme('no-readme', false)

    expect(readme).toBeNull()
    expect(cacheLife).toHaveBeenCalledWith('minutes')
    expect(cacheLife).not.toHaveBeenCalledWith('hours')
  })

  it('waits two seconds before fetching in slow mode', async () => {
    fetchReadme.mockResolvedValue('# lewis')

    const pending = getReadme('lewis', true)
    await vi.advanceTimersByTimeAsync(1999)
    expect(fetchReadme).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(await pending).toBe('# lewis')
  })
})

describe('getMyGit', () => {
  it('maps the GitHub profile to the hero fields', async () => {
    getUser.mockResolvedValue({
      login: 'lewismorgan',
      avatar_url: 'https://avatars.githubusercontent.com/u/1057112',
      html_url: 'https://github.com/lewismorgan',
      name: 'Lewis Morgan',
      bio: 'Software engineer',
      public_repos: 20,
      total_private_repos: 30,
    })

    const user = await getMyGit()

    expect(user).toEqual({
      avatarUrl: 'https://avatars.githubusercontent.com/u/1057112',
      name: 'Lewis Morgan',
      url: 'https://github.com/lewismorgan',
      username: 'lewismorgan',
      bio: 'Software engineer',
      repositories: 20,
      privateRepositories: 30,
    })
    expect(cacheLife).toHaveBeenCalledWith('hours')
  })

  it('falls back to empty values when profile fields are missing', async () => {
    getUser.mockResolvedValue({
      login: 'lewismorgan',
      avatar_url: 'https://avatars.githubusercontent.com/u/1057112',
      html_url: null,
      name: null,
      bio: null,
      public_repos: 0,
      total_private_repos: undefined,
    })

    const user = await getMyGit()

    expect(user).toEqual({
      avatarUrl: 'https://avatars.githubusercontent.com/u/1057112',
      name: '',
      url: '',
      username: 'lewismorgan',
      bio: '',
      repositories: 0,
      privateRepositories: 0,
    })
  })
})
