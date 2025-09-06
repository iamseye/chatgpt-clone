import { test, expect } from '@playwright/test'

test('weather query triggers web search and returns a useful answer', async ({ page }) => {
  test.slow()

  // Skip if Tavily key is not set in the test environment
  const hasTavily = !!process.env.TAVILY_API_KEY
  test.skip(!hasTavily, 'TAVILY_API_KEY is required for web search test')

  await page.goto('/chat')

  const input = page.getByPlaceholder('Type a message...')
  await expect(input).toBeVisible()
  await input.fill("today's weather in Montreal")
  await page.getByRole('button', { name: 'Send' }).click()

  // Wait for at least two message bubbles (user + assistant)
  const bubbles = page.locator('div.whitespace-pre-wrap')
  await expect(bubbles).toHaveCount(2, { timeout: 90_000 })

  // Validate the assistant message contains either a link or weather-like content
  const last = bubbles.last()
  await expect(last).toContainText(/(http|https|\d+\s?°|weather|forecast|high|low)/i, { timeout: 90_000 })
})

