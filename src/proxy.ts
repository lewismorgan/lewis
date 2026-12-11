import { type NextRequest, NextResponse } from 'next/server'
import { readdirSync } from 'node:fs'
import path from 'node:path'

import { fileToSlug, slugToHref } from '~/lib/showcase-paths'

// With Cache Components the page's own notFound() runs after a 200 has been
// sent in production, so unknown showcase URLs have to be caught here

const pages = new Set(
  readdirSync(path.join(process.cwd(), 'showcase'), { recursive: true })
    .map(entry => String(entry).split(path.sep).join('/'))
    .filter(file => file.endsWith('.md'))
    .map(file => slugToHref(fileToSlug(file))),
)

export function proxy(request: NextRequest): NextResponse {
  if (pages.has(request.nextUrl.pathname)) return NextResponse.next()

  return NextResponse.rewrite(new URL('/_not-found', request.url))
}

export const config = {
  matcher: '/showcase/:path+',
}
