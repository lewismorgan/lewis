import { cacheLife } from 'next/cache'
import Link from 'next/link'

// One per day, in this order
const lines = [
  <>
    These <em>are</em> the projects you&apos;re looking for.
  </>,
  <>
    <em>A holocron glows faintly in the distance, humming as you draw near…</em>{' '}
    Open it to see what I&apos;ve been building.
  </>,
  <>Built some things, I have. Look at them, you should.</>,
  <>My showcase. This is the way.</>,
  <>Hello there. Care to see my showcase?</>,
]

const DAY_MS = 24 * 60 * 60 * 1000

// Refreshed hourly, so a new line shows up soon after midnight UTC
async function getDayNumber(): Promise<number> {
  'use cache'
  cacheLife('hours')

  return Math.floor(Date.now() / DAY_MS)
}

export async function ShowcaseLink(): Promise<React.JSX.Element> {
  const today = await getDayNumber()

  return (
    <Link
      href="/showcase"
      data-testid="showcase-link"
      className="font-extralight underline underline-offset-2"
    >
      {lines[today % lines.length]}
    </Link>
  )
}
