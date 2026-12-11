import matter from 'gray-matter'
import { cacheLife } from 'next/cache'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { env } from '~/env'
import { fileToSlug } from '~/lib/showcase-paths'
import { type ShowcaseDoc } from '~/lib/types'

/** The commit this build came from; `main` when unknown, as in local dev */
export function getSourceRef(): { ref: string; short: string } {
  const sha = env.VERCEL_GIT_COMMIT_SHA

  return sha
    ? { ref: sha, short: sha.substring(0, 7) }
    : { ref: 'main', short: 'main' }
}

// The files ship with the deployment, so they can only change on a new build

async function readDoc(root: string, file: string): Promise<ShowcaseDoc> {
  const { data, content } = matter(
    await readFile(path.join(root, file), 'utf8'),
  )
  const frontmatter = data as ShowcaseDoc['frontmatter']
  const heading = /^#\s+(.+)$/m.exec(content)?.[1]
  const paragraph = content
    .split(/\n\s*\n/)
    .map(block => block.trim())
    .find(block => /^[A-Za-z*_[]/.test(block))

  return {
    file,
    slug: fileToSlug(file),
    title: frontmatter.name ?? heading ?? path.basename(file, '.md'),
    description:
      frontmatter.description ??
      // Plain text: keep link labels, drop emphasis and code markers
      paragraph
        ?.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[*`]/g, '')
        .replace(/\s+/g, ' ') ??
      '',
    frontmatter,
    body: content,
  }
}

export async function listShowcaseDocs(): Promise<ShowcaseDoc[]> {
  'use cache'
  cacheLife('max')

  const root = path.join(process.cwd(), 'showcase')
  const entries = await readdir(root, { recursive: true })
  const files = entries
    .map(entry => entry.split(path.sep).join('/'))
    .filter(entry => entry.endsWith('.md'))
    .sort()

  return Promise.all(files.map(file => readDoc(root, file)))
}

/** Only matches listed files, so a slug can't reach outside `showcase/` */
export async function getShowcaseDoc(
  slug: string[],
): Promise<ShowcaseDoc | undefined> {
  const docs = await listShowcaseDocs()
  const wanted = slug.map(decodeURIComponent).join('/')

  return docs.find(doc => doc.slug.join('/') === wanted)
}
