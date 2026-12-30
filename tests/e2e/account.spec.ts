import { expect, test } from '@playwright/test'
import { TABLES } from '../../src/data/rows'
import sample from '../fixtures/sample.json' with { type: 'json' }
import { fill, inside, PASSWORD, join, mailed, saved, signIn } from './help'

test('nobody can read or change another person\'s data', async ({ page, browser }) => {
  await join(page)
  await fill(page, sample.stores)
  const owner = await inside(page, ({ store }) => store.userId)
  const other = await (await browser.newContext()).newPage()
  await join(other)
  await other.waitForTimeout(1500)
  const seen = await other.evaluate(async ([tables, id]) => {
    const { backend } = (window as any).daybook
    const out: Record<string, unknown> = {}
    for (const t of tables as string[]) {
      const r = await backend.from(t).select('*').eq('user_id', id)
      if (r.error || r.data.length) out[t] = r.error ?? r.data.length
    }
    const forged = await backend.from('tasks').insert({ user_id: id, id: 'forged', ord: 1, label: 'forged' })
    const as = await backend.rpc('save_changes', { p: { user: id, put: { tasks: [{ id: 'f2', ord: 1, label: 'f2' }] } } })
    const wiped = await backend.from('tasks').delete().eq('user_id', id).select()
    return { out, forged: forged.error?.code, as: as.error?.code, wiped: wiped.data }
  }, [TABLES, owner] as const)
  expect(seen).toEqual({ out: {}, forged: 'WRITE_CONFLICT', as: '42501', wiped: [] })

  const out = await (await browser.newContext()).newPage()
  await out.goto('/sign-in')
  const refused = await inside(out, async ({ backend }) => [(await backend.from('tasks').select('*')).error?.code, (await backend.rpc('app_load', { p_today: '2026-12-30' })).error?.code])
  expect(refused.every(Boolean)).toBe(true)
})

test('signing out clears the browser, and a wrong password is explained', async ({ page }) => {
  const email = await join(page)
  await page.waitForTimeout(1500)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('daybook.user'))).toBeNull()
  await signIn(page, email, 'not-the-password')
  await expect(page.getByRole('alert')).toHaveText('That email and password do not match.')
})

test('a forgotten password can be replaced by email', async ({ page, request }) => {
  const email = await join(page)
  await page.waitForTimeout(1500)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send the link' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  const link = await mailed(request, email)
  await page.goto(link)
  await page.getByLabel(/New password/).fill('another-local-1')
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible()
  await signIn(page, email, 'another-local-1')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

for (const mode of ['cookie', 'token']) test(`deleting the account takes a password and removes everything (${mode} mode)`, async ({ page, browser }) => {
  if (mode === 'token') await page.addInitScript(() => localStorage.setItem('daybook.token-mode', '1'))
  const email = await join(page)
  await fill(page, sample.stores)
  const other = await (await browser.newContext()).newPage()
  await signIn(other, email)
  await expect(other.getByRole('link', { name: 'Profile' })).toBeVisible()
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Delete account' }).click()
  await page.getByLabel('Your password').fill('wrong-password')
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByText('That email and password do not match.')).toBeVisible()
  await page.getByLabel('Your password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByRole('heading', { name: 'Your data is deleted' })).toBeVisible()
  await other.reload()
  await inside(other, ({ store }) => store.load()) // the next time it asks the server
  await expect(other.getByRole('heading', { name: 'Sign in' })).toBeVisible() // the other device is signed out too
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Before you start' })).toBeVisible()

  // starting again on the device that still had a copy must not bring anything back
  await signIn(other, email)
  await expect(other.getByRole('heading', { name: 'Before you start' })).toBeVisible()
  expect(await inside(other, ({ store }) => { const m = store.get('main'); return { log: m.log.water, plans: m.plans.length, books: m.books.length } })).toEqual({ log: {}, plans: 0, books: 0 })
})

test('the session has ended by the time the sign-in page shows, even on a slow connection', async ({ page }) => {
  const first = saved(page)
  await join(page)
  await first
  await page.route('**/auth/sign-out', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue() })
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})
