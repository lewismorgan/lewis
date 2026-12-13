import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RelativeTime } from '~/components/client/relative-time'

const COMMITTED = Date.parse('2026-10-31T12:00:00Z')

describe('RelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-11-03T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the time relative to now in the browser', () => {
    render(<RelativeTime date={COMMITTED} />)

    expect(screen.getByText('3 days ago')).toBeInTheDocument()
  })

  it('carries the exact timestamp in the dateTime attribute', () => {
    render(<RelativeTime date={COMMITTED} />)

    expect(screen.getByText('3 days ago')).toHaveAttribute(
      'dateTime',
      '2026-10-31T12:00:00.000Z',
    )
  })

  it('renders the absolute date on the server so hydration matches', () => {
    const html = renderToString(<RelativeTime date={COMMITTED} />)

    expect(html).toContain('Oct 31, 2026')
    expect(html).not.toContain('ago')
    expect(html).toContain('dateTime="2026-10-31T12:00:00.000Z"')
  })

  it('formats the server date in UTC, not the local time zone', () => {
    const lateEvening = Date.parse('2026-10-31T23:30:00Z')

    const html = renderToString(<RelativeTime date={lateEvening} />)

    expect(html).toContain('Oct 31, 2026')
  })
})
