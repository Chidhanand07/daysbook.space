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

test('a topic can have its own hours each week', async ({ page }) => {
  const first = saved(page)
  await join(page)
  await first
  await page.goto('/learning/topics') // the old address still works
  await expect(page).toHaveURL('/learning')
  await page.getByRole('button', { name: 'Add a topic' }).first().click()
  const popup = page.getByRole('dialog')
  await popup.getByLabel('What are you learning?').fill('Piano')
  await popup.getByLabel('Time you want to give it each week').selectOption('Other amount')
  await popup.getByLabel('Hours each week').fill('')
  await popup.getByRole('button', { name: 'Save' }).click()
  await expect(popup.getByRole('alert')).toContainText('Enter the hours each week')
  await popup.getByLabel('Hours each week').fill('4.5')
  const done = saved(page)
  await popup.getByRole('button', { name: 'Save' }).click()
  await done
  await page.reload()
  await expect(page.getByText('of 4 h 30 min goal')).toBeVisible()
  await page.getByRole('button', { name: /^Piano/ }).first().click()
  await expect(popup.getByLabel('Hours each week')).toHaveValue('4.5')
  await popup.getByLabel('Time you want to give it each week').selectOption('2 h')
  await expect(popup.getByLabel('Hours each week')).toHaveCount(0)
  await popup.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('of 2 h goal')).toBeVisible()
})

for (const [w, h] of [[1920, 1080], [1280, 720], [390, 844], [390, 420]]) test(`popups open in the middle of a ${w} by ${h} screen`, async ({ page }) => {
  const first = saved(page)
  await join(page)
  await first
  await fill(page, sample.stores)
  await page.setViewportSize({ width: w, height: h })
  const popups: [string, RegExp][] = [['/learning', /Log time/], ['/learning', /Add a topic/], ['/learning/board', /Create ticket/], ['/learning/calendar', /Create ticket/]]
  for (const [path, button] of popups) {
    await page.goto(path)
    await page.getByRole('button', { name: button }).first().click()
    await expect(page.locator('.dlg')).toBeVisible()
    await page.locator('.dlg').evaluate((e) => Promise.all(e.getAnimations().map((x) => x.finished))) // it slides in
    const box = (await page.locator('.dlg').boundingBox())!
    expect(Math.abs(box.x + box.width / 2 - w / 2)).toBeLessThan(12)
    if (box.height < h - 48) expect(Math.abs(box.y + box.height / 2 - h / 2)).toBeLessThan(3)
    else expect(box.y).toBeGreaterThanOrEqual(0) // the top can always be reached
    // nothing, such as the menu bar, may lie on top of the popup
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.shadowRoot?.elementFromPoint(x, y)?.closest('.shade'), [w / 2, Math.max(box.y + 6, 30)] as const)).toBe(true)
    await page.screenshot({ path: `test-results/shots/${w}x${h}${path.replaceAll('/', '_')}_${String(button).slice(1, 4)}.png` })
  }
})

test('Overview fills a 2K screen, whichever sections are shown', async ({ page }) => {
  const first = saved(page)
  await join(page)
  await first
  await fill(page, sample.stores)
  await page.setViewportSize({ width: 2560, height: 1307 })
  const all = ['meal', 'tasks', 'week', 'goals']
  for (let n = 0; n < 16; n++) {
    const hide = all.filter((_, i) => n & (1 << i))
    await inside(page, ({ store }, h) => store.set('me', { ...store.get('me'), hide: h as never as string[] }), hide)
    await page.waitForTimeout(80)
    const cards = await page.evaluate(() => [...document.querySelectorAll('.main .card')].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })))
    const tag = 'hidden: ' + hide.join(', ')
    expect(cards.length, tag).toBe(5 - hide.length)
    for (const a of cards) for (const b of cards) if (a !== b) expect(a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1, tag + ' overlap').toBe(false)
    // cards plus the gaps between them cover the whole area
    const box = { l: Math.min(...cards.map((c) => c.l)), t: Math.min(...cards.map((c) => c.t)), r: Math.max(...cards.map((c) => c.r)), b: Math.max(...cards.map((c) => c.b)) }
    const used = cards.reduce((x, c) => x + (c.r - c.l) * (c.b - c.t), 0) / ((box.r - box.l) * (box.b - box.t))
    expect(used, tag + ' leaves a hole').toBeGreaterThan(0.93)
  }
})
