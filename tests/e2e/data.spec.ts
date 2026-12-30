import { expect, test } from '@playwright/test'
import sample from '../fixtures/sample.json' with { type: 'json' }
import { fill, inside, join, saved, signIn, watch } from './help'

const all = '["me","main","learn","food","health","goals","body"]'
const everything = (page: Parameters<typeof inside>[0]) => page.evaluate(async (names) => {
  const { store } = (window as never as { daybook: { store: { get(n: string): unknown } } }).daybook
  return JSON.stringify(Object.fromEntries(JSON.parse(names).map((n: string) => [n, store.get(n)])))
}, all)

test('a second device shows exactly the same data', async ({ page, browser }) => {
  const email = await join(page)
  await fill(page, sample.stores)
  await inside(page, ({ store }) => store.load(true))
  const first = JSON.parse(await everything(page))
  expect(first.main.plans).toEqual(sample.stores.main.plans)
  expect(first.main.sessions).toEqual(sample.stores.main.sessions)

  const other = await (await browser.newContext()).newPage(), calls = watch(other)
  await signIn(other, email)
  await expect(other.getByRole('navigation', { name: 'Main' })).toBeVisible()
  expect(JSON.parse(await everything(other))).toEqual(first)
  expect(calls.filter((c) => c === 'app_load')).toHaveLength(1)
  expect(calls).not.toContain('save_changes')
})

test('several quick changes travel as one request, and opening again soon sends none', async ({ page }) => {
  await join(page)
  await page.waitForTimeout(1500)
  const calls = watch(page), box = page.getByPlaceholder(/task/i).first()
  for (const t of ['One', 'Two', 'Three']) { await box.fill(t); await box.press('Enter') }
  await saved(page)
  await page.waitForTimeout(1200)
  expect(calls.filter((c) => c === 'save_changes')).toHaveLength(1)
  calls.length = 0
  await page.reload()
  await expect(page.getByText('Three', { exact: true })).toBeVisible()
  await page.waitForTimeout(1500)
  expect(calls.filter((c) => !['get-session', 'token'].includes(c))).toEqual([]) // the client checks the session, nothing else
})

test('changes made without a connection survive and are saved later', async ({ page, context }) => {
  const email = await join(page)
  await page.waitForTimeout(1500)
  await context.setOffline(true)
  const box = page.getByPlaceholder(/task/i).first()
  await box.fill('Written offline'); await box.press('Enter')
  await expect(page.getByText(/No connection/)).toBeVisible()
  const done = saved(page)
  await context.setOffline(false)
  await done
  await expect(page.getByText(/No connection/)).toHaveCount(0)
  const other = await (await context.browser()!.newContext()).newPage()
  await signIn(other, email)
  await expect(other.getByText('Written offline')).toBeVisible()
})

test('two open tabs keep each other up to date and lose nothing', async ({ page, context }) => {
  await join(page)
  await page.waitForTimeout(1500)
  const two = await context.newPage()
  await two.goto('/')
  await expect(two.getByRole('navigation', { name: 'Main' })).toBeVisible()
  const add = async (p: typeof page, t: string) => { const b = p.getByPlaceholder(/task/i).first(); await b.fill(t); await b.press('Enter') }
  await add(page, 'From tab one')
  await expect(two.getByText('From tab one')).toBeVisible()
  await Promise.all([add(page, 'Both A'), add(two, 'Both B')])
  await page.waitForTimeout(2500)
  await inside(page, ({ store }) => store.load(true))
  for (const t of ['From tab one', 'Both A', 'Both B']) await expect(page.getByText(t, { exact: true })).toBeVisible()
})

test('an old day changed on one device reaches the other', async ({ page, browser }) => {
  const email = await join(page)
  await page.waitForTimeout(1500)
  const other = await (await browser.newContext()).newPage()
  await signIn(other, email)
  await expect(other.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await fill(page, await inside(page, ({ store }) => { const m = store.get('main'); return { main: { ...m, log: { ...m.log, water: { ...m.log.water, '2026-01-05': 6 } } } } }))
  await inside(other, ({ store }) => store.load())
  expect(await inside(other, ({ store }) => store.get('main').log.water['2026-01-05'])).toBe(6)
})

test('a change the database refuses is taken back and the user is told', async ({ page }) => {
  await join(page)
  await page.waitForTimeout(1500)
  await inside(page, ({ store }) => { const m = store.get('main'); store.set('main', { ...m, tasks: [{ id: 'x'.repeat(99), label: 'Bad', done: false }] }) })
  await expect(page.getByText(/could not be saved/)).toBeVisible()
  await expect(page.getByText('Bad', { exact: true })).toHaveCount(0)
})

test('clearing everything empties the account and keeps the settings', async ({ page, browser }) => {
  const email = await join(page)
  await fill(page, { ...sample.stores, me: { name: 'Sam', theme: 'dark', palette: 'ocean', unit: 'lb', weekly: false, hide: ['tasks'], photo: '' } })
  const before = await inside(page, ({ store }) => ({ me: store.get('me'), bw: store.get('main').bw.slice(-1), aims: store.get('food').aims }))
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Clear and start empty' }).click()
  await page.getByRole('button', { name: 'Yes, clear everything' }).click()
  await page.waitForTimeout(1200)
  expect(await inside(page, ({ store }) => store.save())).toBe(true)
  const other = await (await browser.newContext()).newPage()
  await signIn(other, email)
  await expect(other.getByRole('link', { name: 'Profile' })).toBeVisible()
  const after = await inside(other, ({ store }) => {
    const m = store.get('main'), g = store.get('goals'), l = store.get('learn'), h = store.get('health')
    return { left: { plans: m.plans.length, books: m.books.length, tasks: m.tasks.length, goals: g.goals.length, places: g.places.length, learn: l, health: h, food: store.get('food'), log: m.log }, me: store.get('me'), bw: m.bw, aims: store.get('food').aims }
  })
  expect(before.bw).toHaveLength(1)
  expect({ me: after.me, bw: after.bw, aims: after.aims }).toEqual(before)
  expect(after.left).toMatchObject({ plans: 0, books: 0, tasks: 0, goals: 0, places: 0, learn: { topics: [], tickets: [], studied: [], sprints: [], targets: [], busy: [], off: {} }, health: { supps: [] }, food: { days: {}, saved: [] }, log: { pages: {}, water: {} } })
})
