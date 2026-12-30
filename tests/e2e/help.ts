import { expect, type APIRequestContext, type Page } from '@playwright/test'

/** Only for the local test backend, which is thrown away */
export const PASSWORD = 'local-test-only-1'
export const PATHS = ['/', '/gym', '/books', '/learning', '/learning/board', '/learning/calendar', '/goals', '/food', '/health', '/profile']
let n = 0
export const someone = () => `t${Date.now()}${process.pid}${n++}@example.com`

export async function join(page: Page, email = someone()) {
  await page.goto('/sign-up')
  await page.getByLabel('Your name').fill('Sam Test')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel(/Password/).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByLabel('Weight (kg)').fill('80')
  await page.getByLabel('Height (cm)').fill('180')
  await page.getByRole('button', { name: 'Open Daysbook' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  return email
}

/** Every request that reaches the backend, by name */
export function watch(page: Page) {
  const calls: string[] = []
  page.on('request', (r) => { const u = new URL(r.url()); if (u.port === '3002' && r.method() !== 'OPTIONS') calls.push(u.pathname.split('/').pop()!) })
  return calls
}
export function faults(page: Page) {
  const out: string[] = []
  page.on('pageerror', (e) => out.push('error: ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') out.push(m.text()) })
  return out
}
export const saved = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/save_changes') && r.ok())

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Reaches into the running app, which only works on the development server */
export const inside = <T>(page: Page, fn: (m: { store: typeof import('../../src/data/store').store; backend: typeof import('../../src/data/backend').backend }, arg?: never) => Promise<T> | T, arg?: unknown) =>
  page.evaluate(async ([code, a]) => {
    const { store, backend } = (window as never as { daybook: never }).daybook
    return (0, eval)('(' + code + ')')({ store, backend }, a)
  }, [fn.toString(), arg] as const) as Promise<T>

export async function fill(page: Page, stores: object) {
  const ok = await page.evaluate(async (st) => {
    const { store } = (window as never as { daybook: { store: { set(k: string, v: unknown): void; save(): Promise<boolean> } } }).daybook
    for (const [k, v] of Object.entries(st)) store.set(k, v)
    for (let i = 0; i < 30; i++) { if (await store.save()) return true; await new Promise((r) => setTimeout(r, 200)) }
    return false
  }, stores)
  expect(ok).toBe(true)
}

/** The link in the newest email to this address. The local backend catches all mail */
export async function mailed(request: APIRequestContext, email: string) {
  let link = ''
  await expect.poll(async () => {
    const found = await (await request.get('http://localhost:8025/api/v1/search?query=' + encodeURIComponent('to:' + email))).json()
    if (!found.messages?.length) return ''
    const mail = await (await request.get('http://localhost:8025/api/v1/message/' + found.messages[0].ID)).json()
    return (link = (mail.Text as string).match(/https?:\/\/\S+/)?.[0] ?? '')
  }).not.toBe('')
  return link
}
