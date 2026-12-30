import { Component, Suspense, lazy, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { store } from '../data/store'
import { iso, look, lookSys } from '../design/core'
import { setNavigate } from './Go'
import { Layers, Nav } from './Nav'
import { start } from './session'
import { ForgotPassword, Goodbye, ResetPassword, SignIn, SignUp } from './SignIn'
import { Styles } from '../design/Styles'
import { Welcome } from './Welcome'

type Load = () => Promise<{ default: ComponentType }>
const PAGES = [
  { path: '/', title: 'Overview', load: () => import('../pages/Overview') },
  { path: '/gym', title: 'Gym', load: () => import('../pages/Gym') },
  { path: '/books', title: 'Books', load: () => import('../pages/Books') },
  { path: '/learning', title: 'Learning', load: () => import('../pages/Learning'), also: ['/learning/board', '/learning/calendar'] },
  { path: '/goals', title: 'Goals', load: () => import('../pages/Goals') },
  { path: '/food', title: 'Food', load: () => import('../pages/Food') },
  { path: '/health', title: 'Health', load: () => import('../pages/Health') },
  { path: '/profile', title: 'Profile', load: () => import('../pages/Profile') },
].map((p) => ({ ...p, View: lazy(p.load as Load) }))
const OUTSIDE = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password']

export function App() {
  const status = useSyncExternalStore(store.watch, () => store.status)
  const [found, setFound] = useState<'looking' | 'signed-out' | 'offline' | 'found'>('looking')
  const { pathname } = useLocation(), navigate = useNavigate()

  const begin = () => { setFound('looking'); void start().then((r) => setFound(r ?? 'found')) }
  useEffect(() => { setNavigate(navigate) }, [navigate])
  useEffect(begin, [])
  useEffect(() => {
    look()
    const q = lookSys(), off = store.subscribe((names) => { if (!names || names.includes('me')) look() })
    q?.addEventListener('change', look)
    return () => { off(); q?.removeEventListener('change', look) }
  }, [])

  const outside = OUTSIDE.includes(pathname)
  if (pathname === '/goodbye') return <Outside><Goodbye /></Outside>
  if (pathname === '/reset-password') return <Outside><ResetPassword /></Outside>
  if (status === 'ready') return outside ? <Navigate to="/" replace /> : <Inside />
  if (status === 'failed' || found === 'offline') return <Outside><Lost again={() => (found === 'offline' ? begin() : void store.retry())} /></Outside>
  if (status === 'signed-out' || found === 'signed-out') {
    return (
      <Outside>
        <Routes>
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/sign-up" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="*" element={<Navigate to="/sign-in" replace />} />
        </Routes>
      </Outside>
    )
  }
  return <Outside><div className="gate" role="status" aria-label="Loading"><i className="appspin"></i></div></Outside>
}

const World = ({ children }: { children: ReactNode }) => <div className="world"><Layers />{children}</div>
const Outside = ({ children }: { children: ReactNode }) => <World><Styles />{children}</World>

function Lost({ again }: { again: () => void }) {
  return (
    <main className="gate">
      <section className="glass card">
        <h1 className="h2">Could not load your data</h1>
        <p className="muted">Check your connection. Nothing you saved is lost.</p>
        <button className="btn btn-main" onClick={again}>Try again</button>
      </section>
    </main>
  )
}

function Inside() {
  const { pathname } = useLocation(), page = PAGES.find((p) => p.path === pathname || p.also?.includes(pathname))
  const [day, setDay] = useState(iso(new Date()))
  const [fresh, setFresh] = useState(() => !store.get('main').bw.length)

  // A new day starts every page anew. Checked now and then, and when the app comes back into view
  useEffect(() => {
    const check = () => setDay(iso(new Date())), t = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check) }
  }, [])
  useEffect(() => store.subscribe(() => setFresh(!store.get('main').bw.length)), [])
  useEffect(() => { window.scrollTo(0, 0); document.title = (page ? page.title + ' | ' : '') + 'Daysbook' }, [page])
  // The other pages are fetched while the first one is being read, so moving to them is instant
  useEffect(() => { const t = setTimeout(() => PAGES.forEach((p) => void p.load().catch(() => {})), 1500); return () => clearTimeout(t) }, [])

  if (fresh) return <Outside><Welcome /></Outside>
  if (pathname === '/learning/topics') return <Navigate to="/learning" replace /> // its address before the rebuild
  if (!page) return <Navigate to="/" replace />
  return (
    <World>
      <Nav />
      <Guard key={page.path + day}>
        <Suspense fallback={<div className="main" />}><page.View /></Suspense>
      </Guard>
      <Notice />
    </World>
  )
}

/** Only speaks up when something needs attention; normal saving stays silent */
function Notice() {
  const saving = useSyncExternalStore(store.watch, () => store.saving)
  const text = saving === 'offline' ? 'No connection. Your changes are kept in this browser and will be saved when you are back online.'
    : saving === 'refused' ? 'Your last change could not be saved, so it was taken back. Please try it again.' : ''
  return <div role="status" aria-live="polite">{text && <div className="glass notice">{text}</div>}</div>
}

/** A fault in one page must not take the whole app down */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) {
    console.error(e)
    // after a new version goes live, an open tab asks for files that no longer exist: reload once
    if (/dynamically imported|module script|preload/i.test(String(e)) && !sessionStorage.getItem('daybook.reloaded')) { sessionStorage.setItem('daybook.reloaded', '1'); location.reload() }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="gate">
        <section className="glass card">
          <h1 className="h2">This page could not be shown</h1>
          <p className="muted">Your data is safe. Reload to try again.</p>
          <button className="btn btn-main" onClick={() => { sessionStorage.removeItem('daybook.reloaded'); location.reload() }}>Reload</button>
        </section>
      </main>
    )
  }
}
