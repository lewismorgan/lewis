import { type Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Markdown } from '~/components/server/markdown'
import { ShowcaseSource } from '~/components/server/showcase-source'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '~/components/ui/card'
import { slugToHref } from '~/lib/showcase-paths'
import { type ShowcaseDoc } from '~/lib/types'
import {
  getShowcaseDoc,
  getSourceRef,
  listShowcaseDocs,
} from '~/server/showcase'

type Props = {
  params: Promise<{ slug?: string[] }>
}

export async function generateStaticParams(): Promise<{ slug: string[] }[]> {
  const docs = await listShowcaseDocs()
  // The empty slug is the /showcase index
  return [{ slug: [] }, ...docs.map(doc => ({ slug: doc.slug }))]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params

  if (slug.length === 0) {
    return {
      title: 'Showcase',
      description: "Things I've built that are worth showing off.",
      alternates: { canonical: slugToHref(slug) },
    }
  }

  const doc = await getShowcaseDoc(slug)
  if (!doc) return {}

  return {
    title: doc.title,
    description: doc.description,
    alternates: { canonical: slugToHref(doc.slug) },
  }
}

export default async function ShowcasePage({ params }: Props) {
  const { slug = [] } = await params
  const docs = await listShowcaseDocs()

  if (slug.length === 0) return <ShowcaseIndex docs={docs} />

  const doc = await getShowcaseDoc(slug)
  if (!doc) notFound()

  const { ref, short } = getSourceRef()

  return (
    <>
      <Breadcrumbs slug={doc.slug} docs={docs} />
      <ShowcaseSource file={doc.file} gitRef={ref} short={short} />
      <Frontmatter doc={doc} />
      <article>
        <Markdown source={doc.body} file={doc.file} gitRef={ref} />
      </article>
    </>
  )
}

/** One card per top-level folder, described by its README */
function ShowcaseIndex({ docs }: { docs: ShowcaseDoc[] }) {
  return (
    <>
      <Breadcrumbs slug={[]} docs={docs} />
      <h1 className="text-3xl font-bold tracking-tight">Showcase</h1>
      {docs
        .filter(doc => doc.slug.length === 1)
        // The pages are static, so fetch them in full before the click. The
        // default only prefetches what every showcase page has in common.
        .map(doc => (
          <Link key={doc.file} href={slugToHref(doc.slug)} prefetch={true}>
            <Card className="hover:bg-accent transition-colors">
              <CardHeader>
                <CardTitle>{doc.title}</CardTitle>
                <CardDescription>{doc.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
    </>
  )
}

function Breadcrumbs({ slug, docs }: { slug: string[]; docs: ShowcaseDoc[] }) {
  const pages = new Set(docs.map(doc => doc.slug.join('/')))
  const crumbs = [
    { label: 'home', href: '/' },
    { label: 'showcase', href: slugToHref([]) },
    ...slug.map((label, index) => {
      const path = slug.slice(0, index + 1)
      // Folders without a README have no page to link to
      return {
        label,
        href: pages.has(path.join('/')) ? slugToHref(path) : undefined,
      }
    }),
  ]

  return (
    <nav aria-label="Breadcrumb">
      <ol className="text-muted-foreground flex flex-wrap gap-2 font-mono text-sm">
        {crumbs.map((crumb, index) => (
          <li key={index} className="flex gap-2">
            {index > 0 && <span aria-hidden>/</span>}
            {index === crumbs.length - 1 ? (
              <span aria-current="page">{crumb.label}</span>
            ) : crumb.href ? (
              <Link
                href={crumb.href}
                prefetch={true}
                className="hover:underline"
              >
                {crumb.label}
              </Link>
            ) : (
              <span>{crumb.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

function Frontmatter({ doc }: { doc: ShowcaseDoc }) {
  const { name, description, tools, model } = doc.frontmatter
  const rows = [
    ['Name', name],
    ['Description', description],
    ['Argument hint', doc.frontmatter['argument-hint']],
    ['Tools', tools?.join(', ')],
    ['Model', model],
  ].filter((row): row is [string, string] => Boolean(row[1]))

  if (rows.length === 0) return null

  return (
    <Card data-testid="showcase-frontmatter">
      <dl className="grid gap-x-4 gap-y-2 p-4 text-sm md:grid-cols-[max-content_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground font-mono">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
