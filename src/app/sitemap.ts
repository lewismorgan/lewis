import { type MetadataRoute } from 'next'

import { slugToHref } from '~/lib/showcase-paths'
import { SITE_URL } from '~/lib/site'
import { listShowcaseDocs } from '~/server/showcase'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const docs = await listShowcaseDocs()

  // The showcase index has a page even without a README of its own
  const paths = new Set([
    slugToHref([]),
    ...docs.map(doc => slugToHref(doc.slug)),
  ])

  return [
    { url: SITE_URL },
    ...Array.from(paths, path => ({ url: `${SITE_URL}${path}` })),
  ]
}
