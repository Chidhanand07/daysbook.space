import { useState, type FormEvent } from 'react'
import { store } from '../data/store'
import { LB, iso, num } from '../design/core'
import { lastUser } from './session'

/** Asked once after signing up. Calories, BMI and the weekly check-in are worked out from these */
export function Welcome() {
  const [name, setName] = useState(lastUser()?.name ?? ''), [unit, setUnit] = useState('kg'), [weight, setWeight] = useState(''), [height, setHeight] = useState(''), [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const w = num(weight), cm = num(height), kg = w && (unit === 'lb' ? Math.round((w / LB) * 1e4) / 1e4 : w)
    if (!kg || kg < 20 || kg > 500) return setError(`Enter your weight in ${unit}.`)
    if (!cm || cm < 80 || cm > 260) return setError('Enter your height in centimetres, for example 175.')
    store.set('me', { ...store.get('me'), name: name.trim(), unit })
    store.set('main', { ...store.get('main'), bw: [{ date: iso(new Date()), kg, cm }] })
  }
  return (
    <main className="gate">
      <section className="glass card">
        <div className="brand"><i></i>Daysbook</div>
        <h1 className="h2">Before you start</h1>
        <p className="muted">Used to work out the calories you burn and your progress. You can change it later.</p>
        <form onSubmit={submit}>
          <label><span className="lab">Your name</span><input className="in" value={name} maxLength={80} autoComplete="name" onChange={(e) => setName(e.target.value)} /></label>
          <div role="group" aria-label="Weight unit" className="pick">
            {['kg', 'lb'].map((u) => <button key={u} type="button" className={unit === u ? 'chip on' : 'chip'} aria-pressed={unit === u} onClick={() => setUnit(u)}>{u === 'kg' ? 'Kilograms' : 'Pounds'}</button>)}
          </div>
          <div className="two">
            <label><span className="lab">Weight ({unit})</span><input className="in" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
            <label><span className="lab">Height (cm)</span><input className="in" inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} /></label>
          </div>
          <div role="alert" className="fault">{error}</div>
          <button className="btn btn-main">Open Daysbook</button>
        </form>
      </section>
    </main>
  )
}
