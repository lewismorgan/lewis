import { Suspense } from 'react'

import { GitCard, GitCardSkeleton } from '../server/git-card'

import 'server-only'
import { getRepoLanguages, getRepositories } from '~/server'

const RepositoryCards = async ({
  count,
  slowMode: slowModePromise,
}: {
  count: number
  slowMode: Promise<boolean>
}) => {
  const slowMode = await slowModePromise
  const repositoryData = await getRepositories(slowMode)

  const repositories = repositoryData.filter(repo => !repo.fork).slice(0, count)

  // Fetch all languages upfront in parallel to reduce API calls
  const languagesPromises = repositories.map(async repo => {
    return await getRepoLanguages(repo.name, slowMode)
  })
  const allLanguages = await Promise.all(languagesPromises)

  return repositories.map((repo, index) => (
    <Suspense key={index} fallback={<GitCardSkeleton />}>
      <GitCard
        key={index}
        {...repo}
        languages={allLanguages[index] ?? []}
        slowMode={slowMode}
      />
    </Suspense>
  ))
}

export const RepositoryOverview = ({
  count,
  slowMode,
}: {
  count: number
  slowMode: Promise<boolean>
}) => {
  const repoLoadText = (
    <div
      className="col-span-full! my-auto flex w-full animate-pulse justify-center text-center align-middle font-mono font-light"
      data-testid="repos-loading-text"
    >
      Summoning my repositories from the GitHub universe...
    </div>
  )

  // Each card is wrapped in a suspense because each card fetches its own data
  return (
    <div
      // Positions count only cards and skeletons: React can leave a <template>
      // in the grid while cards stream in
      className="grid w-full grid-cols-1 gap-4 md:grid-cols-4 md:gap-5 xl:grid-cols-6 md:[&>*]:col-span-2 xl:[&>*:nth-child(3n+1_of_[data-repo-card]):nth-last-child(1_of_[data-repo-card])]:col-start-3 xl:[&>*:nth-child(3n+1_of_[data-repo-card]):nth-last-child(2_of_[data-repo-card])]:col-start-2 md:max-xl:[&>*:nth-child(odd_of_[data-repo-card]):nth-last-child(1_of_[data-repo-card])]:col-start-2"
      data-testid="repo-grid"
    >
      <Suspense fallback={repoLoadText}>
        <RepositoryCards count={count} slowMode={slowMode} />
      </Suspense>
    </div>
  )
}
