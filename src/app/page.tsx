import { Suspense } from 'react'

import { type Metadata } from 'next'
import Link from 'next/link'

import { Hero } from '~/components/client/hero'
import { SlowModeToggle } from '~/components/client/repo-container'
import { ThemeToggle } from '~/components/client/theme-toggle'
import { LewisHovercard } from '~/components/git-hovercard'
import { RepositoryOverview } from '~/components/server/repo-overview'
import { HoverCard, HoverCardTrigger } from '~/components/ui/hover-card'
import { Separator } from '~/components/ui/separator'
import { AcademicCap, RocketLaunch } from '~/components/utils/icons'
import { getMyGit } from '~/server'

const REPOSITORY_DISPLAY_COUNT = 6

export const metadata: Metadata = {
  title: 'Lewis Morgan - Software Engineer & Space Enthusiast',
  description:
    'Software Engineer building the future of space exploration. Alumni of the University of South Florida. Explore my open-source projects and contributions on GitHub.',
  keywords: [
    'Lewis Morgan',
    'Software Engineer',
    'Space Enthusiast',
    'USF Alumni',
    'University of South Florida',
    'Next.js',
    'React',
    'TypeScript',
    'GitHub',
    'Open Source',
    'Web Development',
    'Full Stack Developer',
  ],
  authors: [{ name: 'Lewis Morgan', url: 'https://lewismorgan.dev' }],
  creator: 'Lewis Morgan',
  publisher: 'Lewis Morgan',
  metadataBase: new URL('https://lewismorgan.dev'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://lewismorgan.dev',
    siteName: 'Lewis Morgan',
    title: 'Lewis Morgan - Software Engineer & Space Enthusiast',
    description:
      'Software Engineer building the future of space exploration. Alumni of USF. Check out my projects on GitHub.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Lewis Morgan - Software Engineer',
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

const Bullets = () => {
  return (
    <div className="flex flex-col gap-3 leading-relaxed tracking-tight md:text-lg">
      <div className="group flex w-full flex-row place-content-center items-center text-center align-middle hover:animate-pulse hover:cursor-default">
        <span className="mx-1 inline-flex items-baseline self-center align-bottom">
          <AcademicCap />
        </span>
        <span className="">Alumni of the University of South Florida</span>
      </div>
      <div className="group flex w-full flex-row place-content-center items-center text-center align-middle hover:animate-pulse hover:cursor-default">
        <span className="">
          Sending Humanity back to the{' '}
          <span className="tracking-wide">Moon</span>,{' '}
          <span className="tracking-wider">Mars</span>, and{' '}
          <span className="tracking-widest text-nowrap">
            Beyond{' '}
            <span className="inline-flex items-baseline self-center align-bottom">
              <RocketLaunch />
            </span>
          </span>
        </span>
      </div>
    </div>
  )
}

const ContentSeperator = () => (
  <Separator className="mx-auto my-8 w-[95%] md:my-12" />
)

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const git = await getMyGit()
  // Only known at request time. Passed down unawaited so that everything outside
  // the Suspense boundaries, including the loading text, is prerendered.
  const slowMode = searchParams.then(params => params.slowmode === 'true')

  return (
    <main className="flex w-full flex-col gap-4 px-4 pt-6 md:gap-6 md:px-6 md:pt-0">
      <div className="absolute top-3 right-3 h-fit w-fit md:fixed md:top-10 md:right-10">
        <ThemeToggle />
      </div>
      <Hero profileImage={git.avatarUrl} name={git.username} />
      <div className="flex w-full flex-col items-center gap-6 pt-2 align-middle md:gap-8 md:pt-3">
        <div className="hover:cursor-default">
          <HoverCard openDelay={100} closeDelay={300}>
            <HoverCardTrigger asChild>
              <a href="https://github.com/lewismorgan" target="_blank">
                <span className="text-2xl leading-relaxed tracking-wide underline decoration-dashed underline-offset-8 md:text-3xl">
                  Software Engineer
                </span>
              </a>
            </HoverCardTrigger>
            <LewisHovercard
              avatarUrl={git.avatarUrl}
              bio={git.bio}
              privateRepositories={git.privateRepositories}
              url={git.url}
              username={git.username}
              repositories={git.repositories}
            />
          </HoverCard>
        </div>
        <Bullets />
      </div>
      <ContentSeperator />
      <section className="mb-8 flex min-h-40 w-full flex-row flex-wrap justify-center gap-5 align-middle md:mb-12">
        <span className="flex w-full justify-center px-2 text-center align-middle font-sans leading-relaxed font-light">
          You can find most of the projects that I have launched into the
          digital universe on GitHub. These are some of my favorites! <br />
          <br />
          Use the Slow Mode toggle to see what happens on a slower network
          connection.
          <br />
          Repository data provided by the GitHub API.
        </span>
        <div className="flex w-full max-w-6xl flex-col space-y-4">
          {/* useSearchParams needs its own boundary; the fallback holds its height */}
          <Suspense fallback={<div className="h-6" />}>
            <SlowModeToggle />
          </Suspense>
          <RepositoryOverview
            count={REPOSITORY_DISPLAY_COUNT}
            slowMode={slowMode}
          />
          <div className="flex w-full justify-center px-2 text-center align-middle font-sans leading-relaxed font-light">
            <span className="mb-4">
              Visit my GitHub profile{' '}
              <a
                href="https://github.com/lewismorgan"
                className="font-extralight underline underline-offset-2 hover:cursor-pointer"
              >
                @lewismorgan
              </a>{' '}
              to check out the source code for all these projects and more.
            </span>
          </div>
          <div className="flex w-full justify-center px-2 text-center align-middle font-sans leading-relaxed font-light">
            {/* Placeholder copy */}
            <Link
              href="/showcase"
              className="font-extralight underline underline-offset-2"
            >
              Check out my showcase
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
