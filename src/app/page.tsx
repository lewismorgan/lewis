import { type Metadata } from 'next'

import { Home, homeMetadata } from '~/components/server/home'

// Fails the build if request-time work creeps back into the home page.
// `?slowmode=true` is rewritten to /slow-mode in next.config.js.
export const ensureStatic = 'navigation'

export const metadata: Metadata = homeMetadata

export default function HomePage(): React.JSX.Element {
  return <Home slowMode={Promise.resolve(false)} />
}
