import { backend } from '../data/backend'
import { store } from '../data/store'
import { go } from './Go'

/** Who used this browser last. With it the app can open at once, even without a connection */
// the stored names keep the app's first spelling, so nobody is signed out or loses unsaved changes
const LAST = 'daybook.user'
export type User = { id: string; email: string; name: string }

export function lastUser(): User | null {
  try { return JSON.parse(localStorage.getItem(LAST) ?? 'null') } catch { return null }
}
const remember = (u: User | null) => { try { if (u) localStorage.setItem(LAST, JSON.stringify(u)); else localStorage.removeItem(LAST) } catch { /* private window */ } }

// Once the server says this browser is signed out, it must not open the saved copy again
store.watch(() => { if (store.status === 'signed-out') remember(null) })

export async function start() {
  const last = lastUser()
  if (last) return store.open(last.id)
  try {
    const { data, error } = await backend.auth.getSession()
    if (error && !error.status) return 'offline' as const
    if (data?.session) return enter(data.session.user)
  } catch { return 'offline' as const }
  return 'signed-out' as const
}

export function enter(u: { id: string; email?: string | null; name?: string | null }) {
  remember({ id: u.id, email: u.email ?? '', name: u.name ?? '' })
  return store.open(u.id, true)
}

export async function signOut() {
  // the server first: once the sign-in page shows, closing the tab must not leave the session open
  await store.save()
  await backend.auth.signOut().catch(() => {})
  await store.close()
  remember(null)
}

/** Checks the password once more, then removes everything the user stored, in one step */
export async function deleteAccount(password: string): Promise<string> {
  const user = lastUser()
  if (!user) return 'Sign in again first.'
  const check = await backend.auth.signIn.email({ email: user.email, password })
  if (check.error) return say(check.error)
  const { error } = await backend.rpc('delete_my_data')
  if (error) return 'The account could not be deleted. Nothing was removed. Try again in a moment.'
  remember(null)
  // signs out every device. If that fails, at least this one
  const all = await backend.auth.revokeSessions().catch(() => ({ error: true }))
  if (all.error) await backend.auth.signOut().catch(() => {})
  go('/goodbye')
  await store.forget()
  return ''
}

/** Sign-in errors in plain words */
export function say(e: { message?: string; code?: string; status?: number }) {
  const c = (e.code ?? '') + ' ' + (e.message ?? '')
  if (!e.status) return 'No connection. Check your internet and try again.'
  if (/invalid.*(password|email|credential)/i.test(c) || e.status === 401) return 'That email and password do not match.'
  if (/exist/i.test(c)) return 'There is already an account with this email. Sign in instead.'
  if (/too.?short/i.test(c)) return 'Use at least 8 characters for the password.'
  if (/token/i.test(c)) return 'This link has expired. Ask for a new one.'
  if (/verif/i.test(c)) return 'Open the link we emailed you first, then sign in.'
  if (e.status === 429) return 'Too many tries. Wait a minute, then try again.'
  if (e.status >= 500) return 'Something went wrong on our side. Try again in a moment.'
  return e.message || 'That did not work. Try again.'
}
