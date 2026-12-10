import { cacheLife } from 'next/cache'

import {
  type GitCommit,
  type ProgrammingLanguage,
  type RepositoryData,
  type SimpleGitUser,
} from '../lib/types'
import {
  getLanguages,
  getReadme as fetchReadme,
  getRepoCommit,
  getRepos,
  getUser,
} from './octokit'

import { sleep } from '~/lib/utils'

// Data read at request time uses `use cache: remote`: the default in-memory
// cache isn't reliably shared between serverless invocations. Slow-mode delays
// stay outside these functions so they apply on cache hits too.

async function getCachedRepos(): Promise<RepositoryData[]> {
  'use cache: remote'
  cacheLife('hours')

  return getRepos()
}

async function getCachedLatestCommits(repo: string): Promise<GitCommit[]> {
  'use cache: remote'
  cacheLife('hours')

  return getRepoCommit({ repo, count: 1 })
}

async function getCachedRepoLanguages(
  repo: string,
): Promise<ProgrammingLanguage[]> {
  'use cache: remote'
  cacheLife('hours')

  const languagesData = await getLanguages(repo)

  // sort the languages by the most used
  const sorted = Object.entries(languagesData).sort((a, b) => b[1] - a[1])

  return sorted.map(([language]) => {
    const lang = (language as ProgrammingLanguage) ?? 'Unhandled'
    if (lang === 'Unhandled') {
      console.warn(`Unhandled language: ${language}`)
    }
    return lang
  })
}

async function getCachedReadme(repo: string): Promise<string | null> {
  'use cache: remote'
  const readme = await fetchReadme(repo)

  // null can be a transient GitHub error, so retry it sooner
  if (readme === null) cacheLife('minutes')
  else cacheLife('hours')

  return readme
}

const repoBlacklist = [
  'dotfiles',
  'dotfiles-old',
  'HTML-Basics',
  'ISM4300_TechProj3B',
  'ISM4300_TechProj3A',
  'ISM4300_TechProj2b',
  'ISM4300_TechProj2',
  'ISM4300_HelloWorld',
  'lewismorgan',
  'lewis-webapp',
].map(repo => repo.toLowerCase())

export async function getRepositories(
  slow: boolean,
): Promise<RepositoryData[]> {
  if (slow) await sleep(1000)

  const repositoryData = await getCachedRepos()

  const repositories = repositoryData.filter(
    repo => !repoBlacklist.includes(repo.name.toLowerCase()),
  )
  return repositories.map(repo => {
    return {
      name: repo.name,
      fork: repo.fork,
      url: repo.html_url,
      description: repo.description ?? '',
      languages_url: repo.languages_url,
      html_url: repo.html_url,
    }
  })
}

export async function getLatestCommit(
  repository: string,
  slow: boolean,
): Promise<GitCommit | undefined> {
  const data = await getCachedLatestCommits(repository)

  // The slow mode allows simulating a slow connection
  if (slow) await sleep(2000)

  if (data.length === 0 || !data[0]) {
    console.error('No commits found for', repository)
    return undefined
  }

  return data[0]
}

export async function getRepoLanguages(
  repo: string,
  slow: boolean,
): Promise<ProgrammingLanguage[]> {
  if (slow) await sleep(2000)

  return getCachedRepoLanguages(repo)
}

export async function getReadme(
  repo: string,
  slow: boolean,
): Promise<string | null> {
  // The slow mode allows simulating a slow connection
  if (slow) await sleep(2000)

  return getCachedReadme(repo)
}

export async function getMyGit(): Promise<SimpleGitUser> {
  // Part of the prerendered shell, so the default cache is enough
  'use cache'
  cacheLife('hours')

  const data = await getUser()

  return {
    avatarUrl: data.avatar_url,
    name: data.name ?? '',
    url: data.html_url ?? '',
    username: data.login,
    bio: data.bio ?? '',
    repositories: data.public_repos,
    privateRepositories: data.total_private_repos ?? 0,
  }
}
