import { type MetadataRoute } from 'next'

import { slugToHref } from '~/lib/showcase-paths'
import { SITE_URL } from '~/lib/site'
import { listShowcaseDocs } from '~/server/showcase'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const docs = await listShowcaseDocs()

  return [
    { url: SITE_URL },
    ...docs.map(doc => ({ url: `${SITE_URL}${slugToHref(doc.slug)}` })),
  ]
}
