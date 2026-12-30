import { expect, test } from '@playwright/test'
import { PATHS, faults, join, watch } from './help'

test('a new account can open every page, and moving between pages sends no requests', async ({ page }) => {
  const bad = faults(page), calls = watch(page)
  await join(page)
  await page.waitForTimeout(1500)
  calls.length = 0
  for (const path of PATHS) {
    const view = { '/learning/board': 'Board', '/learning/calendar': 'Calendar' }[path]
    await (view ? page.getByRole('button', { name: view, exact: true }) : page.locator(`nav a[href="${path}"]`).first()).click()
    await expect(page).toHaveURL(path)
    await expect(page.locator('.main h1, .main h2').first()).toBeVisible()
    await expect(page.getByText('This page could not be shown')).toHaveCount(0)
    await page.waitForTimeout(250)
  }
  expect(calls).toEqual([])
  expect(bad).toEqual([])
})
