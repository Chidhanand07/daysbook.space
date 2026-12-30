import { useEffect, useReducer } from 'react'
import { useLocation } from 'react-router'
import { store } from '../data/store'
import { isDark, look, me } from '../design/core'
import { Go } from './Go'

const icon = { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2 }
const LINKS = [
  { to: '/', name: 'Overview', icon: <svg {...icon}><path d="M3 11.5L12 4l9 7.5" /><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" /></svg> },
  { to: '/gym', name: 'Gym', icon: <svg {...icon}><path d="M4 9v6M2 10v4M20 9v6M22 10v4" /><path d="M7 12h10" /><path d="M7 7v10M17 7v10" /></svg> },
  { to: '/books', name: 'Books', icon: <svg {...icon}><path d="M4 5.5C4 4.7 4.7 4 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5z" /><path d="M20 5.5C20 4.7 19.3 4 18.5 4H12v16h6.5a1.5 1.5 0 0 0 1.5-1.5z" /></svg> },
  { to: '/learning', name: 'Learning', icon: <svg {...icon}><path d="M2.5 9.5L12 5l9.5 4.5L12 14z" /><path d="M6.5 11.8V16c1.5 1.5 3.4 2.2 5.5 2.2s4-.7 5.5-2.2v-4.2" /></svg> },
  { to: '/goals', name: 'Goals', icon: <svg {...icon}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></svg> },
  { to: '/food', name: 'Food', icon: <svg {...icon}><path d="M6 3v8M4 3v5a2 2 0 0 0 4 0V3M6 11v10" /><path d="M16 3c-2 1-3 3-3 6s1 3 3 3v9" /></svg> },
  { to: '/health', name: 'Health', icon: <svg {...icon}><path d="M12 20.5s-7.5-4.6-9.8-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.8 5.5c-2.3 4.4-9.8 9-9.8 9z" /></svg> },
]

const YEAR = Math.max(2027, new Date().getFullYear())

export const Layers = () => <div className="layers" aria-hidden="true"><i className="haze"></i><i className="haze b"></i><b className="year">{YEAR}</b></div>

export function Nav() {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const { pathname } = useLocation()
  useEffect(() => store.subscribe((names) => { if (!names || names.includes('me')) redraw() }), [])
  const photo = me().photo, aria = isDark() ? 'Switch to light mode' : 'Switch to dark mode'
  const flip = () => { store.set('me', { ...store.get('me'), theme: isDark() ? 'light' : 'dark' }); look() }
  const at = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/'))
  const link = (to: string) => (at(to) ? { className: 'navlink active', 'aria-current': 'page' as const } : { className: 'navlink' })
  return (
    <nav className="glass side" aria-label="Main">
      <div className="brand"><i></i>Daysbook</div>
      {LINKS.map((l) => <Go key={l.to} href={l.to} {...link(l.to)}>{l.icon}{l.name}</Go>)}
      <div className="navsep"></div>
      <Go href="/profile" {...link('/profile')}>
        {photo ? <i className="navpic" style={{ backgroundImage: `url("${photo}")` }}></i> : <svg {...icon}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.3-3.5 4-5.5 7-5.5s5.7 2 7 5.5" /></svg>}
        Profile
      </Go>
      <button className="lookb" aria-label={aria} title={aria} onClick={flip}><svg className="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z" /></svg><svg className="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" /></svg></button>
    </nav>
  )
}
