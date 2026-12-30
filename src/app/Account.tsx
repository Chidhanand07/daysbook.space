import { useState } from 'react'
import { store } from '../data/store'
import { iso } from '../design/core'
import { deleteAccount, lastUser, signOut } from './session'

const STORES = ['me', 'main', 'learn', 'food', 'health', 'goals', 'body'] as const

function download() {
  const all = Object.fromEntries(STORES.map((n) => [n, store.get(n)]))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }))
  a.download = `daysbook-${iso(new Date())}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

/** The account card at the end of Profile */
export function Account() {
  const [asking, setAsking] = useState(false), [password, setPassword] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState('')
  const out = async () => { setBusy('out'); await signOut() }
  const remove = async () => {
    if (!password) return setNote('Enter your password first.')
    setBusy('delete'); setNote('')
    try { setNote(await deleteAccount(password)) } catch { setNote('No connection. Nothing was removed.') } finally { setBusy('') }
  }
  return (
    <section className="glass card" style={{ gridColumn: '1 / -1' }}>
      <div className="head"><h2 className="h2">Account</h2></div>
      <div className="muted" style={{ fontSize: 'var(--t2)', marginBottom: '22px', overflowWrap: 'anywhere' }}>Signed in as {lastUser()?.email}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <button className="btn" disabled={!!busy} onClick={out}>{busy === 'out' ? 'Signing out' : 'Sign out'}</button>
        <button className="btn" onClick={download}>Download my data</button>
        {!asking && <button className="link danger" onClick={() => setAsking(true)}>Delete account</button>}
      </div>
      {asking && (
        <form className="panel" style={{ marginTop: '18px' }} onSubmit={(e) => { e.preventDefault(); void remove() }}>
          <div style={{ marginBottom: '12px' }}>This erases everything you stored, now and for good, and signs you out. Other devices are signed out the next time they connect. Your email address and sign-in are removed later, within about a week.</div>
          <label><span className="lab">Your password</span><input className="in" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
            <button className="btn btn-main" disabled={!!busy}>{busy === 'delete' ? 'Deleting' : 'Delete everything'}</button>
            <button type="button" className="btn" onClick={() => { setAsking(false); setPassword(''); setNote('') }}>Keep my account</button>
          </div>
        </form>
      )}
      <div className="muted" role="status" style={{ marginTop: note ? '12px' : 0 }}>{note}</div>
    </section>
  )
}
