// Maps files under `showcase/` to site routes. File paths here are relative to
// that folder and use forward slashes, e.g. `ai/skills/battlenet-api/SKILL.md`.

const REPO_URL = 'https://github.com/lewismorgan/lewis'
const RAW_URL = 'https://raw.githubusercontent.com/lewismorgan/lewis'
const ROOT = 'showcase'

/** `ai/README.md` → `['ai']`, `ai/agents/x.agent.md` → `['ai', 'agents', 'x.agent']` */
export function fileToSlug(file: string): string[] {
  const segments = file.replace(/\.md$/i, '').split('/')
  if (segments.at(-1)?.toLowerCase() === 'readme') segments.pop()
  return segments
}

export function slugToHref(slug: string[]): string {
  return ['', ROOT, ...slug.map(encodeURIComponent)].join('/')
}

/** GitHub views of a showcase file as of `ref`, a commit SHA or branch */
export function sourceLinks(
  file: string,
  ref: string,
): { blob: string; raw: string; history: string } {
  const path = [ROOT, ...file.split('/')].map(encodeURIComponent).join('/')

  return {
    blob: `${REPO_URL}/blob/${ref}/${path}`,
    raw: `${RAW_URL}/${ref}/${path}`,
    history: `${REPO_URL}/commits/${ref}/${path}`,
  }
}

/**
 * Resolves a link found in a showcase file. Markdown inside `showcase/` has a
 * page on the site; every other repo file or folder points to GitHub at `ref`.
 * Returns null for a link that climbs out of the repository.
 */
export function resolveShowcaseLink(
  href: string,
  fromFile: string,
  ref = 'main',
): string | null {
  // In-page anchors, root-relative paths and anything with a scheme
  if (/^([a-z][a-z\d+.-]*:|\/|#)/i.test(href)) return href

  const [path = '', hash] = href.split('#')
  const segments = [ROOT, ...fromFile.split('/').slice(0, -1)]

  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue
    if (part !== '..') segments.push(part)
    else if (segments.pop() === undefined) return null
  }

  const anchor = hash ? `#${hash}` : ''
  const target = segments.join('/')

  if (segments[0] === ROOT && /\.md$/i.test(target)) {
    return slugToHref(fileToSlug(segments.slice(1).join('/'))) + anchor
  }

  const isFile = !path.endsWith('/') && /\.[^/]+$/.test(segments.at(-1) ?? '')
  return `${REPO_URL}/${isFile ? 'blob' : 'tree'}/${ref}/${target}${anchor}`
}
