import { expect, test } from '@playwright/test'
import { PATHS, faults, join, watch } from './help'

test('a new account can open every page, and moving between pages sends no requests', async ({ page }) => {
  const bad = faults(page), calls = watch(page)
  await join(page)
  await page.waitForTimeout(1500)
  calls.length = 0
  for (const path of PATHS) {
    await page.locator(path === '/learning/topics' ? 'a[href="/learning/topics"]' : `nav a[href="${path}"]`).first().click()
    await expect(page.locator('.main h1, .main h2').first()).toBeVisible()
    await expect(page.getByText('This page could not be shown')).toHaveCount(0)
    await page.waitForTimeout(250)
  }
  expect(calls).toEqual([])
  expect(bad).toEqual([])
})
