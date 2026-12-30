import { expect, test } from '@playwright/test'
import sample from '../fixtures/sample.json' with { type: 'json' }
import { PATHS, faults, fill, inside, join, saved } from './help'

test('every page works with a full account, on a phone and in the dark', async ({ page }) => {
  const bad = faults(page)
  await join(page)
  await fill(page, { ...sample.stores, me: { theme: 'dark' } })
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of PATHS) {
    await page.goto(path)
    await expect(page.locator('.main h1, .main h2').first()).toBeVisible()
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path + ' must not scroll sideways').toBeLessThanOrEqual(0)
    expect(await page.evaluate(() => document.documentElement.dataset.look)).toBe('dark')
  }
  expect(bad).toEqual([])
})

test('a workout can be saved and used on another day', async ({ page }) => {
  await join(page)
  await fill(page, sample.stores)
  await page.goto('/gym')
  await page.getByRole('button', { name: 'Save workout' }).click()
  await expect(page.getByText(/added to your saved workouts/)).toBeVisible()
  await saved(page)
  await page.getByRole('button', { name: 'Switch workout' }).click()
  await page.getByRole('button', { name: 'Use this day' }).click()
  await saved(page)
  await inside(page, ({ store }) => store.load(true))
  expect(await inside(page, ({ store }) => store.get('main').workouts.length)).toBe(1)
  expect(await inside(page, ({ store }) => Object.values(store.get('main').data).some((d) => d.custom))).toBe(true)
})

test('a favourite line keeps its page and thought', async ({ page }) => {
  await join(page)
  await fill(page, sample.stores)
  await page.goto('/books')
  await page.getByRole('button', { name: /note/i }).first().click()
  await page.getByLabel('New favorite line').fill('A line worth keeping')
  await page.getByLabel('Page', { exact: true }).fill('42')
  await page.getByLabel('Your thought').fill('Try this tomorrow')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await saved(page)
  await page.reload()
  await expect(page.getByText('A line worth keeping').or(page.getByRole('heading', { name: 'Books' }))).toBeVisible()
  const kept = await inside(page, ({ store }) => store.get('main').books.flatMap((b) => b.quotes).find((q) => q.text === 'A line worth keeping'))
  expect(kept).toMatchObject({ page: '42', thought: 'Try this tomorrow' })
})
