'use client'

import { useSyncExternalStore } from 'react'

import { formatTimeRelativeToNow } from '~/lib/utils'

// The text is only computed on render; there is nothing to subscribe to
const subscribe = () => () => undefined

const formatDate = (date: number) =>
  new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

/**
 * The HTML can be up to an hour old, so it carries the absolute date, which
 * hydration can match. The browser then swaps in the relative time.
 */
export const RelativeTime = ({ date }: { date: number }) => {
  const text = useSyncExternalStore(
    subscribe,
    () => formatTimeRelativeToNow(date),
    () => formatDate(date),
  )

  return <time dateTime={new Date(date).toISOString()}>{text}</time>
}
