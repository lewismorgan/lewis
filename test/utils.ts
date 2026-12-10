import { type Locator, type Page } from '@playwright/test'

/**
 * Visible elements with a test id. While the page streams in, React briefly
 * keeps hidden copies of server-rendered content in the DOM, so a plain
 * `getByTestId` can match everything twice.
 */
export const getVisibleByTestId = (page: Page, testId: string): Locator =>
  page.getByTestId(testId).filter({ visible: true })
