import { test, expect } from '@playwright/test'

test('chat responds to a simple message', async ({ page }) => {
  await page.goto('/chat')

  const input = page.getByPlaceholder('Type a message...')
  await expect(input).toBeVisible()
  await input.fill('hi')

  await page.getByRole('button', { name: 'Send' }).click()

  // Wait for assistant badge to appear, allowing for streaming and network time.
  await expect(page.getByText('assistant')).toBeVisible({ timeout: 60_000 })

  // Optionally ensure there is non-empty text content on the page.
  await expect(page.locator('div.whitespace-pre-wrap').first()).toContainText(/\S/, { timeout: 60_000 })
})
