import path from 'node:path'

import 'server-only'
import { ExternalLink } from '~/components/links'
import { sourceLinks } from '~/lib/showcase-paths'

type ShowcaseSourceProps = {
  /** Relative to `showcase/` */
  file: string
  gitRef: string
  short: string
}

/** Telemetry line pointing at the markdown a page was rendered from */
export function ShowcaseSource({
  file,
  gitRef,
  short,
}: ShowcaseSourceProps): React.JSX.Element {
  const links = sourceLinks(file, gitRef)
  const version = gitRef === 'main' ? 'on main' : `at commit ${short}`
  const label = `View source of ${path.posix.basename(file)} ${version} on GitHub`

  return (
    <div
      data-testid="showcase-source"
      className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-xs"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span aria-hidden className="lang-pill-dot signal-dot" />
        <ExternalLink
          href={links.blob}
          rel="noopener noreferrer"
          title={label}
          aria-label={label}
          className="min-w-0 break-all hover:underline hover:underline-offset-4"
        >
          showcase/{file} ·{' '}
          <span className="whitespace-nowrap">@{short} ↗</span>
        </ExternalLink>
      </div>
      <div className="flex gap-2">
        <ExternalLink href={links.raw} rel="noopener noreferrer">
          raw
        </ExternalLink>
        <span aria-hidden>·</span>
        <ExternalLink href={links.history} rel="noopener noreferrer">
          history
        </ExternalLink>
      </div>
    </div>
  )
}
