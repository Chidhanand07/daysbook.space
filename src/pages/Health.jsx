import { Go } from '../app/Go'
import {
  WD,
  addDays,
  same,
  num,
  nice,
  parse,
  diff,
  WHEN,
  litres,
  goalText,
  MEALS,
  r1,
  plural,
  WU,
  wt,
  wtText,
  nid,
  wdIdx,
  wOut,
  wtDiff,
  sign,
} from '../design/core'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Health.css?inline'

export default class Health extends Shared {
  static stores = { main: null, food: 'food', health: 'health' }
  constructor(props) {
    super(props)
    const v = this.common(this.fromStore())
    this.state = { ...v, day: v.today, sf: null, sErr: '', msg: '', before: null, kg: '', cm: v.wk.cm, kgErr: '' }
  }

  pageVals() {
    const s = this.state,
      d = s.day,
      today = d === s.today,
      future = d > s.today,
      mon = this.monday(d),
      days = WD.map((_, i) => addDays(mon, i)),
      due = this.due(d),
      took = due.filter((x) => this.hasTaken(x.name, d)).length,
      extra = (s.log.took[d] || []).filter((t) => !s.health.supps.some((x) => same(x.name, t)))
    const cups = s.log.water[d] || 0,
      aimW = this.waterAim(),
      addW = (n) => this.setLog('water', d, (v) => Math.max(0, Math.round(((v || 0) + n) * 100) / 100)),
      food = this.foodOn(s.food, d, s.log.protein),
      eaten = food.eaten[1],
      aimP = num(s.food.aims[1]) || 0,
      leftP = Math.round(aimP - eaten),
      meals = this.dayFood(s.food, d)
    const f = s.sf,
      setF = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ sErr: '', sf: { ...q.sf, [k]: v } }))
      }
    const ring = (x) => (x === d ? 'inset 0 0 0 2px var(--acc)' : 'none'),
      past = days.filter((x) => x <= s.today),
      avg = (fn) => (past.length ? past.reduce((a, x) => a + fn(x), 0) / past.length : 0)
    const row = (name, detail, fn, value, unit) => ({
      name,
      tone: name === 'Protein' ? 'c-Food' : '',
      detail,
      value,
      unit,
      cells: days.map((x, i) => {
        const c = x > s.today ? { h: 0, text: '', say: 'not yet' } : fn(x)
        return {
          ring: ring(x),
          h: Math.min(100, c.h * 100) + '%',
          bg: 'var(--acc2)',
          text: c.text,
          ink: 'var(--x1c1420)',
          title: name + ', ' + WD[i] + ' ' + nice(x) + ': ' + (c.say || c.text),
          pick: () => this.go(x),
        }
      }),
    })
    const prot = (x) => this.foodOn(s.food, x, s.log.protein).eaten[1],
      kgWeek = s.bw.filter((b) => b.date >= mon && b.date <= days[6])
    let nDue = 0,
      nTook = 0
    past.forEach((x) => {
      const l = this.due(x)
      nDue += l.length
      nTook += l.filter((y) => this.hasTaken(y.name, x)).length
    })
    return {
      ...this.weightVals(),
      dayTitle: today
        ? 'Today'
        : d === addDays(s.today, -1)
          ? 'Yesterday'
          : d === addDays(s.today, 1)
            ? 'Tomorrow'
            : parse(d).toLocaleDateString('en-GB', { weekday: 'long' }),
      dayDate: parse(d).toLocaleDateString(
        'en-GB',
        Math.abs(diff(s.today, d)) < 2 ? { weekday: 'short', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' },
      ),
      prevDay: () => this.go(addDays(d, -1)),
      nextDay: () => this.go(addDays(d, 1)),
      noNext: d >= s.today,
      nextOp: d >= s.today ? 0.3 : 1,
      notToday: !today,
      goToday: () => this.go(s.today),
      suppCount: due.length ? took + ' of ' + due.length + ' taken' : '',
      suppPct: due.length ? (took / due.length) * 100 + '%' : '0%',
      noSupps: !s.health.supps.length,
      restSupps: s.health.supps.length > 0 && !due.length,
      groups: WHEN.map(([k, name]) => ({
        name,
        list: due
          .filter((x) => x.when === k)
          .map((x) => {
            const on = this.hasTaken(x.name, d),
              n = this.streak(x)
            return {
              name: x.name,
              sub: [
                x.dose,
                x.days.length < 7 &&
                  x.days
                    .slice()
                    .sort()
                    .map((i) => WD[i])
                    .join(' '),
              ]
                .filter(Boolean)
                .join(', '),
              on,
              tickCls: on ? 'tick on' : 'tick',
              nameCls: on ? 'exname done' : 'exname',
              aria: 'Mark ' + x.name + ' taken',
              toggle: () => this.take(x.name, d),
              editAria: 'Edit ' + x.name,
              edit: () => this.openForm(x),
              streak: n > 1 ? n + (x.days.length < 7 ? ' in a row' : ' days in a row') : '',
              dots: days.map((q, i) => {
                const need = q >= x.since && x.days.includes(i),
                  t = this.hasTaken(x.name, q)
                return {
                  bg: t ? 'var(--acc)' : need && q <= s.today ? 'var(--xb2abb8)' : 'transparent',
                  line: t ? 'none' : need ? 'inset 0 0 0 1px #918897' : 'inset 0 0 0 1px #e7e3eb',
                  title: WD[i] + ': ' + (t ? 'taken' : !need ? 'not planned' : q > s.today ? 'planned' : 'not taken'),
                }
              }),
            }
          }),
      })).filter((x) => x.list.length),
      hasExtra: extra.length > 0,
      extras: extra.map((t) => ({
        name: t,
        aria: 'Add ' + t + ' to your list',
        add: () => {
          this.openForm(null)
          this.setState((q) => ({ sf: { ...q.sf, name: t } }))
        },
      })),
      msg: s.msg,
      canUndo: !!s.before,
      undo: () => this.setState({ ...s.before, before: null, msg: 'Put back.' }),
      formOpen: !!f,
      formShut: !f,
      openNew: () => this.openForm(null),
      closeForm: () => this.setState({ sf: null, sErr: '' }),
      formTitle: f && f.id ? 'Edit supplement' : 'New supplement',
      formSave: f && f.id ? 'Save' : 'Add supplement',
      isOld: !!(f && f.id),
      removeSupp: () => this.removeSupp(),
      saveForm: () => this.saveForm(),
      sErr: s.sErr,
      fName: f ? f.name : '',
      fDose: f ? f.dose : '',
      onFName: setF('name'),
      onFDose: setF('dose'),
      onFKey: (e) => {
        if (e.key === 'Enter') this.saveForm()
      },
      whens: f
        ? WHEN.map(([k, name]) => ({
            name,
            on: f.when === k,
            cls: f.when === k ? 'chip on' : 'chip',
            pick: () => this.setState({ sf: { ...f, when: k } }),
          }))
        : [],
      fDays: f
        ? WD.map((name, i) => {
            const on = f.days.includes(i)
            return {
              name,
              on,
              cls: on ? 'chip on' : 'chip',
              pick: () => this.setState({ sErr: '', sf: { ...f, days: on ? f.days.filter((x) => x !== i) : f.days.concat([i]) } }),
            }
          })
        : [],
      cups: String(litres(cups)),
      cupsOf: 'of ' + litres(aimW) + ' litres',
      fill: Math.min(100, (cups / aimW) * 100) + '%',
      waterLeft: cups >= aimW ? 'Goal reached' : litres(aimW - cups) + ' L to go',
      waterAimText: goalText(this.waterGoal(), 'litres'),
      cupAdd: () => addW(1),
      cupHalf: () => addW(2),
      cupLess: () => addW(-1),
      noCups: !cups,
      lessOp: cups ? 1 : 0.35,
      lines: Array.from({ length: Math.min(20, Math.max(0, Math.ceil(aimW) - 1)) }, (_, i) => ({ y: ((i + 1) / aimW) * 100 + '%' })),
      waterAria: litres(cups) + ' of ' + litres(aimW) + ' litres of water',
      protNow: Math.round(eaten) + ' g',
      protOf: aimP ? 'of ' + aimP + ' g' : '',
      protPct: aimP ? Math.min(100, (eaten / aimP) * 100) + '%' : '0%',
      protLeft: !aimP ? 'No goal yet' : leftP > 0 ? leftP + ' g to go' : 'Goal reached',
      protAimText: goalText(s.food.aims[1], 'g'),
      protFrom: MEALS.map(([k, name]) => ({ name, v: this.addUp(meals[k].filter((x) => x.e))[1] }))
        .concat([{ name: 'Added by hand', v: food.extra }])
        .filter((x) => x.v > 0)
        .map((x) => ({ name: x.name, v: r1(x.v) + ' g' })),
      noProt: eaten <= 0,
      protAdds: [10, 20, 30].map((n) => ({
        label: '+' + n + ' g',
        add: () => this.setLog('protein', d, (v) => Math.max(v || 0, s.food.base[d] || 0) + n),
      })),
      hasTyped: food.extra > 0,
      clearTyped: () => this.setLog('protein', d, () => s.food.base[d] || 0),
      weekTitle: mon === this.monday(s.today) ? 'This week' : nice(mon) + ' to ' + nice(days[6]),
      weekPrev: () => this.go(addDays(d, -7)),
      weekNext: () => this.go(addDays(d, 7) > s.today ? s.today : addDays(d, 7)),
      lastWeek: mon >= this.monday(s.today),
      weekOp: mon >= this.monday(s.today) ? 0.3 : 1,
      weekHead: days.map((x, i) => ({
        label: WD[i],
        n: parse(x).getDate(),
        color: x === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)',
        weight: x === s.today ? 700 : 500,
      })),
      week: [
        row(
          'Supplements',
          plural(s.health.supps.length, 'supplement') + ' on your list',
          (x) => {
            const l = this.due(x),
              k = l.filter((y) => this.hasTaken(y.name, x)).length
            return { h: l.length ? k / l.length : 0, text: l.length ? k + '/' + l.length : '–' }
          },
          nDue ? Math.round((nTook / nDue) * 100) + '%' : '–',
          'taken',
        ),
        row(
          'Water',
          'Litres, goal ' + litres(aimW) + ' a day',
          (x) => ({ h: (s.log.water[x] || 0) / aimW, text: String(litres(s.log.water[x] || 0)) }),
          litres(avg((x) => s.log.water[x] || 0)) + ' L',
          'daily average',
        ),
        row(
          'Protein',
          'Grams, goal ' + (aimP || 'not set') + (aimP ? ' a day' : ''),
          (x) => ({ h: aimP ? prot(x) / aimP : 0, text: String(Math.round(prot(x))) }),
          Math.round(avg(prot)) + ' g',
          'daily average',
        ),
        row(
          'Weight',
          'Days you weighed in, ' + WU(),
          (x) => {
            const b = s.bw.find((y) => y.date === x)
            return { h: b ? 1 : 0, text: b ? String(wt(b.kg)) : '', say: b ? wtText(b.kg) : 'no weigh-in' }
          },
          kgWeek.length ? wtText(kgWeek[kgWeek.length - 1].kg) : '–',
          kgWeek.length ? 'latest' : 'no weigh-in',
        ),
      ],
    }
  }

  openForm(x) {
    this.setState({ sErr: '', msg: '', before: null, sf: x ? { ...x } : { id: '', name: '', dose: '', when: 'b', days: [0, 1, 2, 3, 4, 5, 6] } })
  }

  go(day) {
    this.setState({ day, sf: null, sErr: '', msg: '', before: null, kg: '', kgErr: '' })
  }

  setHealth(p) {
    this.setState((s) => ({ health: { ...s.health, ...p } }))
  }

  saveForm() {
    const s = this.state,
      f = s.sf,
      name = f.name.trim(),
      list = s.health.supps,
      old = list.find((x) => x.id === f.id)
    if (!name) return this.setState({ sErr: 'Give it a name.' })
    if (list.some((x) => x.id !== f.id && same(x.name, name))) return this.setState({ sErr: name + ' is already on your list.' })
    if (!f.days.length) return this.setState({ sErr: 'Pick at least one day.' })
    const next = { ...f, name, dose: f.dose.trim(), id: f.id || nid(), since: old ? old.since : s.day < s.today ? s.day : s.today },
      log = { ...s.log }
    if (old && old.name !== name)
      log.took = Object.fromEntries(Object.entries(s.log.took).map(([d, l]) => [d, l.map((t) => (same(t, old.name) ? name : t))]))
    this.setState({
      log,
      health: { ...s.health, supps: old ? list.map((x) => (x.id === f.id ? next : x)) : list.concat([next]) },
      sf: null,
      sErr: '',
      msg: old ? '' : 'Added ' + name + '.',
      before: null,
    })
  }

  removeSupp() {
    const s = this.state,
      f = s.sf
    this.setState({
      before: { health: s.health },
      health: { ...s.health, supps: s.health.supps.filter((x) => x.id !== f.id) },
      sf: null,
      msg: 'Removed ' + f.name + '.',
    })
  }

  streak(x) {
    let n = 0,
      d = this.state.today
    if (!this.hasTaken(x.name, d)) d = addDays(d, -1)
    for (; d >= x.since; d = addDays(d, -1)) {
      if (!x.days.includes(wdIdx(d))) continue
      if (!this.hasTaken(x.name, d)) break
      n++
    }
    return n
  }

  logKg() {
    const s = this.state,
      kg = num(wOut(s.kg)),
      cm = num(s.cm)
    if (!kg || kg < 20 || kg > 400) return this.setState({ kgErr: 'Enter your weight in ' + WU() + '.' })
    if (!cm || cm < 90 || cm > 250) return this.setState({ kgErr: 'Enter your height in cm.' })
    this.setState({ bw: this.withBody({ date: s.day, kg, cm }), kg: '', kgErr: '' })
  }

  weightVals() {
    const s = this.state,
      list = s.bw.slice(-12),
      last = s.bw[s.bw.length - 1],
      first = list[0],
      aim = num(s.health.aimKg),
      b = this.bmi(last),
      ch = wtDiff(last.kg, first.kg),
      gap = aim ? wtDiff(last.kg, aim) : 0
    const all = list.map((x) => x.kg).concat(aim ? [aim] : []),
      lo = Math.min(...all) - 0.5,
      hi = Math.max(...all) + 0.5,
      span = Math.max(1, diff(first.date, last.date)),
      X = (d) => (list.length < 2 ? 50 : (diff(first.date, d) / span) * 100),
      Y = (v) => ((hi - v) / (hi - lo)) * 100
    return {
      kgNow: wtText(last.kg),
      kgSince: (ch ? sign(ch, ' ' + WU()) : 'No change') + ' since ' + nice(first.date),
      bmiNow: b.toFixed(1),
      bmiNote: 'BMI, ' + (b < 18.5 ? 'underweight' : b < 25 ? 'healthy range' : b < 30 ? 'overweight' : 'obese'),
      aimKgText: num(s.health.aimKg) ? 'Goal ' + wtText(s.health.aimKg) : 'Set a goal weight in Profile',
      aimNote: !aim ? 'No goal weight yet' : !gap ? 'You are at your goal' : Math.abs(gap) + ' ' + WU() + ' ' + (gap > 0 ? 'to lose' : 'to gain'),
      wLine: list.map((x) => X(x.date).toFixed(1) + ',' + Y(x.kg).toFixed(1)).join(' '),
      wAimY: aim ? Y(aim).toFixed(1) + '%' : '0%',
      wAimShow: aim ? 'block' : 'none',
      wAimText: 'Goal ' + wtText(aim),
      wDots: list.map((x) => ({ x: X(x.date) + '%', y: Y(x.kg) + '%', title: nice(x.date) + ': ' + wtText(x.kg) })),
      wFrom: nice(first.date),
      wTo: nice(last.date),
      wAria: 'Weight from ' + wtText(first.kg) + ' on ' + nice(first.date) + ' to ' + wtText(last.kg) + ' on ' + nice(last.date),
      kg: s.kg,
      cm: s.cm,
      onKg: (e) => this.setState({ kg: e.target.value, kgErr: '' }),
      onCm: (e) => this.setState({ cm: e.target.value, kgErr: '' }),
      onKgKey: (e) => {
        if (e.key === 'Enter') this.logKg()
      },
      logKg: () => this.logKg(),
      kgErr: s.kgErr,
      kgLabel: 'Weight ' + (s.day === s.today ? 'today' : 'on ' + nice(s.day)) + ' (' + WU() + ')',
      canLog: s.day <= s.today,
      weighs: s.bw
        .slice(-3)
        .reverse()
        .map((x, i, l) => {
          const p = s.bw[s.bw.indexOf(x) - 1],
            c = p ? wtDiff(x.kg, p.kg) : 0
          return {
            date: x.date === s.today ? 'Today' : nice(x.date),
            kg: wtText(x.kg),
            change: p ? (c ? sign(c, ' ' + WU()) : 'Same') : 'Start',
            can: s.bw.length > 1 ? 'visible' : 'hidden',
            aria: 'Remove weight from ' + nice(x.date),
            remove: () => this.setState({ bw: s.bw.filter((y) => y !== x) }),
          }
        }),
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} />
        <div className="pg-Health main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 22px', marginBottom: '20px' }}>
            <h1 className="h1">{'Health'}</h1>
            <div className="daynav">
              <button className="icon" aria-label="Previous day" onClick={v.prevDay}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <div>
                <b>{v.dayTitle}</b>
                <span>{v.dayDate}</span>
              </div>
              <button className="icon" aria-label="Next day" disabled={v.noNext} style={{ opacity: v.nextOp }} onClick={v.nextDay}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            {v.notToday ? (
              <>
                <button className="link" onClick={v.goToday}>
                  {'Back to today'}
                </button>
              </>
            ) : null}
          </header>
          <div className="pair">
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Supplements'}</h2>
                <span className="muted">{v.suppCount}</span>
                {v.formShut ? (
                  <>
                    <button className="btn end" onClick={v.openNew}>
                      {'+ Add supplement'}
                    </button>
                  </>
                ) : null}
              </div>
              <div className="track" style={{ marginBottom: '10px' }}>
                <div style={{ width: v.suppPct }}></div>
              </div>
              <div role="status">
                {v.msg ? (
                  <>
                    <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '8px' }}>
                      <span>{v.msg}</span>
                      {v.canUndo ? (
                        <>
                          <button className="link" onClick={v.undo}>
                            {'Undo'}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
              {v.formOpen ? (
                <>
                  <div className="panel" style={{ margin: '14px 0' }}>
                    <h3 className="sform">{v.formTitle}</h3>
                    <div className="sf2">
                      <label>
                        <span className="lab">{'Name'}</span>
                        <input className="in" type="text" placeholder="e.g. Vitamin B12" value={v.fName} onChange={v.onFName} onKeyDown={v.onFKey} />
                      </label>
                      <label>
                        <span className="lab">{'How much'}</span>
                        <input className="in" type="text" placeholder="e.g. 1 tablet" value={v.fDose} onChange={v.onFDose} onKeyDown={v.onFKey} />
                      </label>
                    </div>
                    <span className="lab">{'When'}</span>
                    <div className="chips">
                      {v.whens.map((w, i) => (
                        <button key={i} className={w.cls} aria-pressed={w.on} onClick={w.pick}>
                          {w.name}
                        </button>
                      ))}
                    </div>
                    <span className="lab">{'Days'}</span>
                    <div className="chips">
                      {v.fDays.map((w, i) => (
                        <button key={i} className={w.cls} aria-pressed={w.on} onClick={w.pick}>
                          {w.name}
                        </button>
                      ))}
                    </div>
                    {v.sErr ? (
                      <>
                        <div role="alert" style={{ fontSize: 'var(--t1)', fontWeight: '600', marginBottom: '12px' }}>
                          {v.sErr}
                        </div>
                      </>
                    ) : null}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <button className="btn btn-main" onClick={v.saveForm}>
                        {v.formSave}
                      </button>
                      <button className="btn" onClick={v.closeForm}>
                        {'Cancel'}
                      </button>
                      {v.isOld ? (
                        <>
                          <button className="link end" onClick={v.removeSupp}>
                            {'Remove'}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </>
              ) : null}
              {v.groups.map((g, i) => (
                <div key={i} className="sgroup">
                  <h3>{g.name}</h3>
                  {g.list.map((x, i) => (
                    <div key={i} className="srow">
                      <button className={x.tickCls} aria-label={x.aria} aria-pressed={x.on} onClick={x.toggle}>
                        <span>{'✓'}</span>
                      </button>
                      <button className={x.nameCls} onClick={x.toggle}>
                        <b>{x.name}</b>
                        <em>{x.sub}</em>
                      </button>
                      <div className="sdots">
                        <div>
                          {x.dots.map((o, i) => (
                            <i key={i} title={o.title} style={{ background: o.bg, boxShadow: o.line }}></i>
                          ))}
                        </div>
                        <em>{x.streak}</em>
                      </div>
                      <button className="icon" aria-label={x.editAria} onClick={x.edit}>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ))}
              {v.noSupps ? (
                <>
                  <div className="muted" style={{ padding: '16px 0' }}>
                    {'Add what you take and when, then tick it off each day.'}
                  </div>
                </>
              ) : null}
              {v.restSupps ? (
                <>
                  <div className="muted" style={{ padding: '16px 0' }}>
                    {'Nothing to take on this day.'}
                  </div>
                </>
              ) : null}
              {v.hasExtra ? (
                <>
                  <div className="sgroup">
                    <h3>{'Also taken, not on your list'}</h3>
                    <div className="chips" style={{ margin: '10px 0 0' }}>
                      {v.extras.map((t, i) => (
                        <button key={i} className="chip" aria-label={t.aria} onClick={t.add}>
                          {'+ '}
                          <span>{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </section>
            <section className="glass card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="head">
                <h2 className="h2">{'Water'}</h2>
                <Go className="aimlink end" href="/profile" title="Change this in Profile">
                  {v.waterAimText}
                </Go>
              </div>
              <div className="wbox">
                <button className="vessel" aria-label="Add 0.25 litres of water" onClick={v.cupAdd}>
                  <i style={{ height: v.fill }}></i>
                  {v.lines.map((l, i) => (
                    <u key={i} style={{ bottom: l.y }}></u>
                  ))}
                </button>
                <div>
                  <div className="huge" role="status" aria-label={v.waterAria}>
                    {v.cups}
                  </div>
                  <div style={{ fontSize: 'var(--t2)' }}>{v.cupsOf}</div>
                  <div className="muted" style={{ marginTop: '14px' }}>
                    {v.waterLeft}
                  </div>
                </div>
              </div>
              <div className="chips" style={{ margin: 'auto 0 0' }}>
                <button className="btn btn-main" onClick={v.cupAdd}>
                  {'+0.25 L'}
                </button>
                <button className="btn" onClick={v.cupHalf}>
                  {'+0.5 L'}
                </button>
                <button className="btn" aria-label="Remove 0.25 litres" style={{ opacity: v.lessOp }} disabled={v.noCups} onClick={v.cupLess}>
                  {'−0.25'}
                </button>
              </div>
            </section>
          </div>
          <div className="pair flip">
            <section className="glass card c-Food" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="head">
                <h2 className="h2">{'Protein'}</h2>
                <Go className="aimlink end" href="/profile" title="Change this in Profile">
                  {v.protAimText}
                </Go>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '14px' }}>
                <span className="huge" style={{ fontSize: 'var(--t6)' }}>
                  {v.protNow}
                </span>
                <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {v.protOf}
                </span>
              </div>
              <div className="track">
                <div style={{ width: v.protPct }}></div>
              </div>
              <div className="muted" style={{ margin: '10px 0 16px' }}>
                {v.protLeft}
              </div>
              {v.protFrom.map((p, i) => (
                <div key={i} className="row prow">
                  <span>{p.name}</span>
                  <b>{p.v}</b>
                </div>
              ))}
              {v.noProt ? (
                <>
                  <div className="muted row" style={{ padding: '12px 0' }}>
                    {'Meals you tick in Food count here.'}
                  </div>
                </>
              ) : null}
              <div className="chips" style={{ margin: 'auto 0 6px', paddingTop: '18px' }}>
                {v.protAdds.map((p, i) => (
                  <button key={i} className="chip" onClick={p.add}>
                    {p.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '18px' }}>
                <Go href="/food" className="link" style={{ paddingLeft: '0' }}>
                  {'Open Food'}
                </Go>
                {v.hasTyped ? (
                  <>
                    <button className="link" onClick={v.clearTyped}>
                      {'Clear added by hand'}
                    </button>
                  </>
                ) : null}
              </div>
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Weight'}</h2>
                <Go className="aimlink end" href="/profile" title="Change this in Profile">
                  {v.aimKgText}
                </Go>
              </div>
              <div className="wnums">
                <div>
                  <span className="huge" style={{ fontSize: 'var(--t6)' }}>
                    {v.kgNow}
                  </span>
                  <span className="muted">{v.kgSince}</span>
                </div>
                <div>
                  <b>{v.bmiNow}</b>
                  <span className="muted">{v.bmiNote}</span>
                </div>
                <div>
                  <b>{v.aimNote}</b>
                </div>
              </div>
              <div className="wchart" role="img" aria-label={v.wAria}>
                <u style={{ top: v.wAimY, display: v.wAimShow }}>
                  <em>{v.wAimText}</em>
                </u>
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
                  <polyline
                    points={v.wLine}
                    stroke="var(--acc)"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </svg>
                {v.wDots.map((o, i) => (
                  <i key={i} title={o.title} style={{ left: o.x, top: o.y }}></i>
                ))}
              </div>
              <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', margin: '8px 0 18px' }}>
                <span>{v.wFrom}</span>
                <span>{v.wTo}</span>
              </div>
              <div className="wlow">
                <div>
                  {v.weighs.map((k, i) => (
                    <div key={i} className="row krow">
                      <span>{k.date}</span>
                      <b>{k.kg}</b>
                      <span className="muted">{k.change}</span>
                      <button className="icon" style={{ visibility: k.can }} aria-label={k.aria} onClick={k.remove}>
                        {'✕'}
                      </button>
                    </div>
                  ))}
                </div>
                {v.canLog ? (
                  <>
                    <div className="panel" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end', alignSelf: 'start' }}>
                      <label style={{ flex: '1 1 100%' }}>
                        <span className="lab">{v.kgLabel}</span>
                        <input className="in" type="text" inputMode="decimal" value={v.kg} onChange={v.onKg} onKeyDown={v.onKgKey} />
                      </label>
                      <label style={{ flex: '1 1 90px' }}>
                        <span className="lab">{'Height (cm)'}</span>
                        <input className="in" type="text" inputMode="decimal" value={v.cm} onChange={v.onCm} onKeyDown={v.onKgKey} />
                      </label>
                      <button className="btn btn-main" onClick={v.logKg}>
                        {'Save'}
                      </button>
                      {v.kgErr ? (
                        <>
                          <div role="alert" style={{ flex: '1 1 100%', fontSize: 'var(--t1)', fontWeight: '600' }}>
                            {v.kgErr}
                          </div>
                        </>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            </section>
          </div>
          <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
            <div className="wrow whead" style={{ padding: '0 0 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h2 className="h2" style={{ marginRight: '8px' }}>
                  {v.weekTitle}
                </h2>
                <button className="icon" aria-label="Previous week" onClick={v.weekPrev}>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button className="icon" aria-label="Next week" disabled={v.lastWeek} style={{ opacity: v.weekOp }} onClick={v.weekNext}>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              <div className="wdays">
                {v.weekHead.map((w, i) => (
                  <div key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', fontWeight: w.weight, color: w.color }}>
                    <em style={{ fontStyle: 'normal' }}>{w.label}</em> <em style={{ fontStyle: 'normal' }}>{w.n}</em>
                  </div>
                ))}
              </div>
              <span></span>
            </div>
            {v.week.map((w, i) => (
              <div key={i} className={`wrow row ${w.tone ?? ''}`}>
                <div>
                  <div className="wname">{w.name}</div>
                  <div className="muted">{w.detail}</div>
                </div>
                <div className="wdays">
                  {w.cells.map((c, i) => (
                    <button key={i} className="wcell" title={c.title} aria-label={c.title} onClick={c.pick} style={{ boxShadow: c.ring }}>
                      <i style={{ height: c.h, background: c.bg }}></i>
                      <span style={{ color: c.ink }}>{c.text}</span>
                    </button>
                  ))}
                </div>
                <div className="wval">
                  <b>{w.value}</b>
                  <span className="muted">{w.unit}</span>
                </div>
              </div>
            ))}
          </section>
        </div>
      </>
    )
  }
}
