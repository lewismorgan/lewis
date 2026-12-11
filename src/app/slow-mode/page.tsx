import { type Metadata } from 'next'
import { connection } from 'next/server'

import { Home, homeMetadata } from '~/components/server/home'

export const metadata: Metadata = {
  ...homeMetadata,
  robots: { index: false },
}

// Served at /?slowmode=true. Waiting for the connection keeps the artificial
// delays at request time, so the loading states stream in.
export default function SlowModePage(): React.JSX.Element {
  return <Home slowMode={connection().then(() => true)} />
}
