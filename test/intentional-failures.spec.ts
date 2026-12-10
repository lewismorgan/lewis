import { expect, test } from '@playwright/test'

/**
 * TEMPORARY: these tests fail on purpose to try out the `e2e-prod` issue
 * created by .github/scripts/report-e2e-issue.sh.
 *
 * To fix them, delete this file. Nothing else depends on it.
 *
 * They only run against the live site, so local and preview runs stay green.
 */
const isProduction =
  process.env.PLAYWRIGHT_BASE_URL === 'https://lewismorgan.dev'

const quick = { timeout: 1000 }

test.describe('Intentional failures (delete me)', () => {
  test.skip(!isProduction, 'only fails against the live site')

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('page title should belong to a pirate', async ({ page }) => {
    await expect(page).toHaveTitle('Captain Blackbeard', quick)
  })

  test('should have a launch rocket button', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Launch rocket' }),
    ).toBeVisible(quick)
  })

  test('should greet visitors in Klingon', async ({ page }) => {
    await expect(page.getByText('nuqneH', { exact: true })).toBeVisible(quick)
  })

  test('should redirect to the moon', async ({ page }) => {
    await expect(page).toHaveURL(/\/moon$/, quick)
  })

  test('should show a cookie jar', async ({ page }) => {
    await expect(page.getByTestId('cookie-jar')).toBeVisible(quick)
  })

  test('should have exactly 9000 headings', async ({ page }) => {
    await expect(page.getByRole('heading')).toHaveCount(9000, quick)
  })

  test('should serve a teapot', async ({ request }) => {
    const response = await request.get('/')

    expect(response.status()).toBe(418)
  })

  test('footer should be hidden from everyone', async ({ page }) => {
    await expect(page.locator('footer')).toBeHidden(quick)
  })

  test('should have a MIDI soundtrack', async ({ page }) => {
    await expect(page.locator('audio')).toHaveCount(1, quick)
  })

  test('math should stop working | on Fridays', async () => {
    expect(2 + 2).toBe(5)
  })
})
