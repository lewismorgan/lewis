import { type Components, MarkdownAsync } from 'react-markdown'

import rehypeShiki, { type RehypeShikiOptions } from '@shikijs/rehype'
import { cacheLife } from 'next/cache'
import Link from 'next/link'
import remarkGfm from 'remark-gfm'

import { ExternalLink } from '~/components/links'
import { resolveShowcaseLink } from '~/lib/showcase-paths'

const shikiOptions: RehypeShikiOptions = {
  // The dark colors are applied by CSS in globals.css
  themes: { light: 'github-light', dark: 'github-dark' },
  fallbackLanguage: 'text',
  addLanguageClass: true,
}

type MarkdownProps = {
  source: string
  /** The rendered file, relative to `showcase/`, for resolving its links */
  file: string
  /** Commit or branch that links to GitHub point at */
  gitRef?: string
}

export async function Markdown({
  source,
  file,
  gitRef,
}: MarkdownProps): Promise<React.JSX.Element> {
  // Shiki reads the clock while highlighting, which prerendering only allows
  // inside a cache
  'use cache'
  cacheLife('max')

  const components: Components = {
    a: ({ href = '', children }) => {
      const target = resolveShowcaseLink(href, file, gitRef)

      if (target === null) return <span>{children}</span>
      if (target.startsWith('#')) return <a href={target}>{children}</a>
      if (target.startsWith('/')) {
        return (
          <Link href={target} prefetch={true}>
            {children}
          </Link>
        )
      }
      return (
        <ExternalLink href={target} rel="noopener noreferrer">
          {children}
        </ExternalLink>
      )
    },
    // Wide tables scroll on their own instead of stretching the page
    table: ({ node: _node, ...props }) => (
      <div className="overflow-x-auto">
        <table {...props} />
      </div>
    ),
  }

  return (
    <div className="prose dark:prose-invert prose-code:before:content-none prose-code:after:content-none prose-pre:border max-w-none wrap-break-word">
      {await MarkdownAsync({
        children: source,
        components,
        remarkPlugins: [remarkGfm],
        rehypePlugins: [[rehypeShiki, shikiOptions]],
      })}
    </div>
  )
}
