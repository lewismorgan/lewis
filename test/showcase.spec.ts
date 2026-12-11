import { expect, test } from '@playwright/test'

test.describe('Showcase', () => {
  test('is reachable from the home page', async ({ page }) => {
    await page.goto('/')
    // The link's wording changes daily
    const link = page.getByTestId('showcase-link')
    await expect(link).toHaveAttribute('href', '/showcase')
    await link.click()

    await expect(page).toHaveURL(/\/showcase$/)
    await expect(page.getByRole('heading', { name: 'Showcase' })).toBeVisible()
  })

  test('renders markdown and links between documents', async ({ page }) => {
    await page.goto('/showcase/ai')
    const article = page.getByRole('article')

    const heading = article.getByRole('heading', { name: /battlenet-api/ })
    await expect(heading).toBeVisible()
    await expect(article).not.toContainText('## ')

    await heading.getByRole('link').click()

    await expect(page).toHaveURL(
      /\/showcase\/ai\/skills\/battlenet-api\/SKILL$/,
    )
    await expect(page.getByTestId('showcase-frontmatter')).toContainText(
      'battlenet-api',
    )
  })

  test('highlights code blocks', async ({ page }) => {
    await page.goto('/showcase/ai/agents/tailwind-optimizer.agent')

    await expect(page.locator('pre.shiki').first()).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Toggle Theme' }),
    ).toBeVisible()
  })

  test('links non-markdown files to GitHub', async ({ page }) => {
    await page.goto('/showcase/ai')

    await expect(page.getByRole('link', { name: 'templates' })).toHaveAttribute(
      'href',
      'https://github.com/lewismorgan/lewis/tree/main/showcase/ai/skills/battlenet-api/templates',
    )
  })

  test('shows the not-found page for an unknown document', async ({ page }) => {
    const response = await page.goto('/showcase/nope')

    expect(response?.status()).toBe(404)
    await expect(
      page.getByText("The page you're looking for doesn't exist."),
    ).toBeVisible()
  })
})
