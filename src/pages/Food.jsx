import { Go } from '../app/Go'
import { num, WD, addDays, big, MINERALS, parse, diff, MACROS, r1, nid, goalText, nice, wdIdx, plural, MEALS } from '../design/core'
import { FOODS } from '../design/foods'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Food.css?inline'

export default class Food extends Shared {
  static stores = { main: null, food: 'food' }
  constructor(props) {
    super(props)
    const v = this.common(this.fromStore())
    this.state = { ...v, day: v.today, ...this.freshUi() }
  }

  setMeal(k, fn, msg) {
    this.setFood((s) => {
      const day = this.dayFood(s.food, s.day)
      return { days: { ...s.food.days, [s.day]: { ...day, [k]: fn(day[k]) } } }
    }, msg)
  }

  pageVals() {
    const s = this.state,
      fd = s.food,
      t = this.foodOn(fd, s.day, s.log.protein),
      aim = fd.aims.map((x) => num(x) || 0),
      future = s.day > s.today,
      today = s.day === s.today,
      own = s.own || { n: '', s: '', v: Array(10).fill('') },
      pct = (v, a) => (a ? Math.min(100, (v / a) * 100) : 0),
      left = aim[0] - t.eaten[0],
      mon = this.monday(s.day),
      days = WD.map((_, i) => addDays(mon, i))
    const bar = (i, name, unit) => {
      const e = t.eaten[i],
        p = t.planned[i],
        a = pct(e, aim[i]),
        b = Math.min(100 - a, pct(p, aim[i]))
      return {
        name,
        text: this.fmtN(e) + ' of ' + big(aim[i]) + ' ' + unit,
        w: a + '%',
        pw: b + '%',
        pct: Math.round(aim[i] ? (e / aim[i]) * 100 : 0) + '%',
        aria: name + ', ' + this.fmtN(e) + ' of ' + aim[i] + ' ' + unit,
      }
    }
    const low = MINERALS.map((m, i) => ({ i, f: aim[i + 4] ? (t.eaten[i + 4] + t.planned[i + 4]) / aim[i + 4] : 1 })).sort((a, b) => a.f - b.f)[0],
      mi = s.mineral === null ? low.i : s.mineral,
      mp = Math.round(low.f * 100),
      rich = FOODS.filter((x) => x.v[mi + 4] > 0)
        .sort((a, b) => b.v[mi + 4] - a.v[mi + 4])
        .slice(0, 4)
    const setOwn = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({
          ownErr: '',
          own: k === 'n' || k === 's' ? { ...q.own, [k]: v } : { ...q.own, v: q.own.v.map((o, i) => (i === k ? v : o)) },
        }))
      },
      fields = (list, off, vals, on) => list.map(([n, u], i) => ({ label: n + ' (' + u + ')', v: vals[i + off], on: on(i + off) })),
      ownKey = (e) => {
        if (e.key === 'Enter') this.saveOwn()
      }
    const top = Math.max(
      aim[1] || 0,
      60,
      ...days.map((d) => {
        const x = this.foodOn(fd, d, s.log.protein)
        return x.eaten[1] + x.planned[1]
      }),
    )
    const past = days.filter((d) => d <= s.today),
      avg = past.length ? past.reduce((a, d) => a + this.foodOn(fd, d, s.log.protein).eaten[1], 0) / past.length : 0
    return {
      dayTitle: today
        ? 'Today'
        : s.day === addDays(s.today, 1)
          ? 'Tomorrow'
          : s.day === addDays(s.today, -1)
            ? 'Yesterday'
            : parse(s.day).toLocaleDateString('en-GB', { weekday: 'long' }),
      dayDate: parse(s.day).toLocaleDateString(
        'en-GB',
        Math.abs(diff(s.today, s.day)) < 2 ? { weekday: 'short', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' },
      ),
      prevDay: () => this.go(addDays(s.day, -1)),
      nextDay: () => this.go(addDays(s.day, 1)),
      notToday: !today,
      goToday: () => this.go(s.today),
      msg: s.msg,
      canUndo: !!s.before,
      undo: () => this.setState({ food: s.before, before: null, msg: 'Undone.' }),
      meals: this.meals(),
      query: s.query,
      onQuery: (e) => this.setState({ query: e.target.value, own: null }),
      onQueryKey: (e) => {
        if (e.key === 'Escape') this.setState({ add: null })
        if (e.key === 'Enter' && s.query.trim()) {
          const m = this.meals().find((x) => x.open)
          if (m && m.results[0]) {
            m.results[0].pick()
            this.setState({ query: '' })
          }
        }
      },
      canEat: !future,
      modes: [
        ['Already eaten', true],
        ['Planning to eat', false],
      ].map(([name, v]) => ({ name, on: s.eat === v, cls: s.eat === v ? 'chip on' : 'chip', pick: () => this.setState({ eat: v }) })),
      ownOpen: !!s.own,
      ownShut: !s.own,
      openOwn: () => this.setState({ own: { n: s.query.trim(), s: '', v: Array(10).fill('') }, ownErr: '' }),
      ownName: own.n,
      onOwnName: setOwn('n'),
      ownServing: own.s,
      onOwnServing: setOwn('s'),
      ownMacros: fields(MACROS, 0, own.v, setOwn),
      ownMinerals: fields(MINERALS, 4, own.v, setOwn),
      ownErr: s.ownErr,
      ownKey,
      saveOwn: () => this.saveOwn(),
      shutOwn: () => this.setState({ own: null }),
      kcal: big(t.eaten[0]),
      kcalOf: 'of ' + big(aim[0]) + ' kcal',
      dash: pct(t.eaten[0], aim[0]).toFixed(1) + ' 100',
      planDash: Math.min(100, pct(t.eaten[0] + t.planned[0], aim[0])).toFixed(1) + ' 100',
      leftText: left >= 0 ? big(left) + ' kcal left' : big(-left) + ' kcal over',
      planText: t.planned[0]
        ? big(t.planned[0]) + ' kcal of it is already planned.'
        : future
          ? 'Nothing planned yet.'
          : left > 0
            ? 'Nothing else planned.'
            : '',
      macros: MACROS.slice(1).map(([n, u], i) => bar(i + 1, n, u)),
      hasExtra: t.extra > 0,
      extraText: 'Includes ' + r1(t.extra) + ' g protein you logged on Overview or Health.',
      minerals: MINERALS.map(([n, u], i) => ({
        ...bar(i + 4, n, u),
        on: mi === i,
        cls: mi === i ? 'min on' : 'min',
        pick: () => this.setState({ mineral: i }),
      })),
      tip:
        s.mineral === null
          ? mp >= 100
            ? 'You reach every mineral goal with what you have planned.'
            : 'Lowest is ' + MINERALS[mi][0].toLowerCase().replace('vitamin d', 'vitamin D') + ', at ' + mp + '% even with your plan. Good sources:'
          : 'Good sources of ' + MINERALS[mi][0].toLowerCase().replace('vitamin d', 'vitamin D') + ':',
      rich: rich.map((x) => ({
        name: x.n,
        amount: '+' + this.fmtN(x.v[mi + 4]) + ' ' + MINERALS[mi][1],
        aria: 'Plan ' + x.n + ' as a snack',
        pick: () => this.setMeal('s', (m) => m.concat([{ id: nid(), n: x.n, s: x.s, v: x.v, q: 1, e: false }]), 'Planned ' + x.n + ' for snacks.'),
      })),
      goalText: goalText(fd.aims[0], 'kcal'),
      weekTitle: mon === this.monday(s.today) ? 'This week' : nice(mon) + ' to ' + nice(days[6]),
      weekPrev: () => this.go(addDays(s.day, -7)),
      weekNext: () => this.go(addDays(s.day, 7)),
      copying: !!s.copy,
      notCopying: !s.copy,
      canCopy: t.count > 0 && !s.copy,
      startCopy: () => this.setState({ copy: [], msg: '', before: null }),
      copyLabel: 'Copy ' + (today ? 'today' : WD[wdIdx(s.day)]) + ' to other days',
      copyHint: s.copy && s.copy.length ? plural(s.copy.length, 'day') + ' picked' : 'Pick the days to copy to',
      stopCopy: () => this.setState({ copy: null }),
      paste: () => {
        if (s.copy.length) this.paste()
      },
      week: days.map((d, i) => {
        const x = this.foodOn(fd, d, s.log.protein),
          df = this.dayFood(fd, d),
          on = s.copy ? s.copy.includes(d) : d === s.day,
          can = !s.copy || (d >= s.today && d !== s.day)
        return {
          wd: WD[i],
          n: parse(d).getDate(),
          on,
          off: !can,
          cls: 'fday' + (on ? ' on' : '') + (d === s.today ? ' now' : ''),
          aria: WD[i] + ' ' + nice(d) + ', ' + plural(x.count, 'food'),
          kcal: x.count ? big(x.eaten[0] + x.planned[0]) + ' kcal' : '',
          empty: x.count ? 'none' : 'block',
          emptyText: d < s.today ? 'Not logged' : 'Nothing planned',
          lines: MEALS.filter(([k]) => df[k].length).map(([k, n]) => ({
            meal: n,
            text:
              df[k]
                .map((y) => y.n)
                .slice(0, 2)
                .join(', ') + (df[k].length > 2 ? ' +' + (df[k].length - 2) : ''),
          })),
          pick: () => (s.copy ? this.setState({ copy: on ? s.copy.filter((y) => y !== d) : s.copy.concat([d]) }) : this.go(d)),
        }
      }),
      avg: Math.round(avg) + ' g',
      avgNote: mon > s.today ? '' : 'a day on average',
      pLine: aim[1] ? (aim[1] / top) * 100 + '%' : '0%',
      pLineShow: aim[1] ? 'block' : 'none',
      pHit: aim[1]
        ? 'Goal of ' + aim[1] + ' g met on ' + plural(past.filter((d) => this.foodOn(fd, d, s.log.protein).eaten[1] >= aim[1]).length, 'day')
        : '',
      bars: days.map((d, i) => {
        const x = this.foodOn(fd, d, s.log.protein)
        return {
          label: WD[i],
          total: x.eaten[1] ? String(Math.round(x.eaten[1])) : '',
          h: (x.eaten[1] / top) * 100 + '%',
          ph: (x.planned[1] / top) * 100 + '%',
          color: d === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)',
          weight: d === s.today ? 700 : 500,
          aria: WD[i] + ' ' + nice(d) + ': ' + Math.round(x.eaten[1]) + ' g protein eaten, ' + Math.round(x.planned[1]) + ' g planned',
          pick: () => this.go(d),
        }
      }),
      saved: fd.saved.map((m) => {
        const v = this.addUp(m.items),
          slot = MEALS.find((q) => q[0] === m.slot)[1].toLowerCase()
        return {
          name: m.name,
          onName: (e) => {
            const name = e.target.value
            this.setState((q) => ({ food: { ...q.food, saved: q.food.saved.map((y) => (y.id === m.id ? { ...y, name } : y)) } }))
          },
          sub: m.items.map((x) => x.n).join(', '),
          nums: big(v[0]) + ' kcal, ' + r1(v[1]) + ' g protein',
          addLabel: 'Add to ' + slot,
          add: () => {
            const e = !future && s.eat && !today
            this.setMeal(
              m.slot,
              (l) => l.concat(m.items.map((x) => ({ ...x, id: nid(), e }))),
              (e ? 'Added ' : 'Planned ') + (m.name || 'meal') + ' for ' + slot + '.',
            )
          },
          dropAria: 'Delete ' + m.name,
          drop: () => this.setFood({ saved: fd.saved.filter((y) => y.id !== m.id) }, 'Deleted ' + (m.name || 'meal') + '.'),
        }
      }),
      noSaved: !fd.saved.length,
    }
  }

  freshUi() {
    return { add: null, query: '', eat: true, open: null, own: null, ownErr: '', msg: '', before: null, copy: null, mineral: null }
  }

  setFood(p, msg) {
    this.setState((s) => ({ food: { ...s.food, ...(typeof p === 'function' ? p(s) : p) }, msg: msg || '', before: msg ? s.food : null }))
  }

  eats() {
    const s = this.state
    return s.day <= s.today && s.eat
  }

  put(k, list, name) {
    const e = this.eats()
    this.setMeal(
      k,
      (m) => m.concat(list.map((x) => ({ id: nid(), n: x.n, s: x.s, v: x.v, q: x.q || 1, e }))),
      (e ? 'Added ' : 'Planned ') + name + ' for ' + MEALS.find((m) => m[0] === k)[1].toLowerCase() + '.',
    )
  }

  openAdd(k) {
    this.setState((s) => ({ add: s.add === k ? null : k, query: '', own: null, ownErr: '', open: null, eat: k === s.add ? s.eat : s.day <= s.today }))
    setTimeout(() => {
      const el = document.getElementById('foodsearch')
      if (el) el.focus({ preventScroll: true })
    }, 0)
  }

  go(day) {
    this.setState({ day, add: null, open: null, own: null, msg: '', before: null })
  }

  saveOwn() {
    const s = this.state,
      o = s.own,
      n = o.n.trim(),
      v = o.v.map((x) => num(x) || 0)
    if (!n) {
      this.setState({ ownErr: 'Give it a name.' })
      return
    }
    if (!v.slice(0, 4).some(Boolean)) {
      this.setState({ ownErr: 'Enter calories or protein at least.' })
      return
    }
    const x = { id: nid(), n, s: o.s.trim() || '1 serving', v },
      k = s.add
    this.setState(
      {
        own: null,
        ownErr: '',
        query: '',
        food: { ...s.food, custom: s.food.custom.filter((c) => c.n.toLowerCase() !== n.toLowerCase()).concat([x]) },
      },
      () => this.put(k, [x], n),
    )
  }

  paste() {
    const s = this.state,
      from = this.dayFood(s.food, s.day),
      days = { ...s.food.days }
    s.copy.forEach((d) => {
      const old = this.dayFood(s.food, d),
        next = {}
      MEALS.forEach(([k]) => {
        next[k] = old[k].filter((x) => x.e).concat(from[k].map((x) => ({ ...x, id: nid(), e: false })))
      })
      days[d] = next
    })
    const n = s.copy.length
    this.setFood({ days }, 'Copied to ' + plural(n, 'day') + '.')
    this.setState({ copy: null })
  }

  fmtN(v) {
    return v >= 100 ? big(v) : String(r1(v))
  }

  meals() {
    const s = this.state,
      day = this.dayFood(s.food, s.day),
      future = s.day > s.today,
      q = s.query.trim().toLowerCase()
    const recent = [
        ...new Map(
          Object.keys(s.food.days)
            .sort()
            .reverse()
            .flatMap((d) => MEALS.flatMap(([k]) => (k === s.add ? this.dayFood(s.food, d)[k] : [])))
            .map((x) => [x.n, x]),
        ).values(),
      ],
      pool = [
        ...new Map(
          s.food.custom
            .map((x) => ({ ...x, mine: true }))
            .concat(FOODS)
            .map((x) => [x.n.toLowerCase(), x]),
        ).values(),
      ]
    const found = (
        q
          ? pool
              .filter((x) => q.split(/\s+/).every((w) => x.n.toLowerCase().includes(w)))
              .sort((a, b) => (b.n.toLowerCase().startsWith(q) ? 1 : 0) - (a.n.toLowerCase().startsWith(q) ? 1 : 0))
          : recent.map((x) => pool.find((p) => p.n === x.n) || x)
      ).slice(0, 5),
      sets = s.food.saved.filter((m) => (q ? m.name.toLowerCase().includes(q) : m.slot === s.add)).slice(0, 3)
    const results = s.add
      ? sets
          .map((m) => {
            const t = this.addUp(m.items)
            return {
              name: m.name,
              sub: 'Saved meal, ' + plural(m.items.length, 'food'),
              kcal: big(t[0]) + ' kcal',
              p: r1(t[1]) + ' g protein',
              aria: 'Add ' + m.name,
              mine: 'hidden',
              drop: () => {},
              pick: () => this.put(s.add, m.items, m.name),
            }
          })
          .concat(
            found.map((x) => ({
              name: x.n,
              sub: x.s,
              kcal: big(x.v[0]) + ' kcal',
              p: r1(x.v[1]) + ' g protein',
              aria: 'Add ' + x.n,
              mine: x.mine ? 'visible' : 'hidden',
              dropAria: 'Delete ' + x.n + ' from your foods',
              drop: () => this.setFood({ custom: s.food.custom.filter((c) => c.id !== x.id) }, 'Deleted ' + x.n + ' from your foods.'),
              pick: () => this.put(s.add, [x], x.n),
            })),
          )
      : []
    return MEALS.map(([k, name]) => {
      const list = day[k],
        t = this.addUp(list),
        on = s.add === k
      return {
        name,
        sum: list.length ? big(t[0]) + ' kcal, ' + r1(t[1]) + ' g protein' : 'Nothing yet',
        add: () => this.openAdd(k),
        addLabel: on ? 'Done' : '+ Add food',
        addAria: (on ? 'Done adding to ' : 'Add food to ') + name,
        open: on,
        results: on ? results : [],
        none: on && !results.length,
        noneText: q ? 'No match for "' + s.query.trim() + '". Add it as your own food.' : 'Search for a food, or add your own.',
        canSave: list.length > 1 ? 'inline-block' : 'none',
        saveAria: 'Save ' + name + ' as a meal',
        save: () =>
          this.setFood(
            {
              saved: s.food.saved.concat([
                {
                  id: nid(),
                  slot: k,
                  name: list
                    .slice(0, 2)
                    .map((x) => x.n)
                    .join(' and '),
                  items: list.map((x) => ({ n: x.n, s: x.s, v: x.v, q: x.q })),
                },
              ]),
            },
            name + ' saved. Find it under Saved meals.',
          ),
        items: list.map((x) => {
          const set = (p, m) => this.setMeal(k, (l) => l.map((y) => (y.id === x.id ? { ...y, ...p } : y)), m)
          return {
            name: x.n,
            sub: x.s + (x.q !== 1 ? ' × ' + x.q : ''),
            kcal: big(x.v[0] * x.q),
            p: r1(x.v[1] * x.q) + ' g',
            tick: x.e ? 'tick on' : 'tick',
            eaten: x.e,
            off: future,
            vis: future ? 'hidden' : 'visible',
            color: x.e || future ? 'var(--x1c1420)' : 'var(--x382f3e)',
            tickAria: (x.e ? 'Not eaten: ' : 'Mark eaten: ') + x.n,
            toggle: () => set({ e: !x.e }),
            open: s.open === x.id,
            openAria: 'Change amount of ' + x.n,
            edit: () => this.setState({ open: s.open === x.id ? null : x.id }),
            q: String(x.q),
            less: () => set({ q: Math.max(0.5, x.q - 0.5) }),
            more: () => set({ q: Math.min(20, x.q + 0.5) }),
            noLess: x.q <= 0.5,
            remove: () => {
              this.setMeal(k, (l) => l.filter((y) => y.id !== x.id), 'Removed ' + x.n + '.')
            },
          }
        }),
      }
    })
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} />
        <div className="pg-Food main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 22px', marginBottom: '20px' }}>
            <h1 className="h1">{'Food'}</h1>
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
              <button className="icon" aria-label="Next day" onClick={v.nextDay}>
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
            <Go className="aimlink end" href="/profile" title="Change this in Profile">
              {v.goalText}
            </Go>
          </header>
          <div className="pair">
            <section className="glass card">
              <div className="head" style={{ marginBottom: '4px' }}>
                <h2 className="h2">{'Meals'}</h2>
                <span role="status" style={{ fontSize: 'var(--t2)', color: 'var(--x271f2c)' }}>
                  {v.msg}
                </span>
                {v.canUndo ? (
                  <>
                    <button className="link" onClick={v.undo}>
                      {'Undo'}
                    </button>
                  </>
                ) : null}
              </div>
              {v.meals.map((m, i) => (
                <div key={i} className="meal">
                  <div className="mhead">
                    <div style={{ minWidth: '0' }}>
                      <h3>{m.name}</h3>
                      <div className="muted">{m.sum}</div>
                    </div>
                    <div className="end" style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 'none' }}>
                      <button className="link" style={{ display: m.canSave }} aria-label={m.saveAria} onClick={m.save}>
                        {'Save meal'}
                      </button>
                      <button className="btn" aria-label={m.addAria} aria-expanded={m.open} onClick={m.add}>
                        {m.addLabel}
                      </button>
                    </div>
                  </div>
                  {m.items.map((x, i) => (
                    <div key={i}>
                      <div className="fitem">
                        <button
                          className={x.tick}
                          style={{ visibility: x.vis }}
                          disabled={x.off}
                          aria-label={x.tickAria}
                          aria-pressed={x.eaten}
                          onClick={x.toggle}
                        >
                          <span>{'✓'}</span>
                        </button>
                        <button className="fname" aria-label={x.openAria} aria-expanded={x.open} onClick={x.edit}>
                          <b style={{ color: x.color }}>{x.name}</b>
                          <em>{x.sub}</em>
                        </button>
                        <div className="fnum">
                          <b>{x.kcal}</b>
                          <em>{'kcal'}</em>
                        </div>
                        <div className="fnum">
                          <b>{x.p}</b>
                          <em>{'protein'}</em>
                        </div>
                      </div>
                      {x.open ? (
                        <>
                          <div className="famt">
                            <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                              {'Servings'}
                            </span>
                            <div className="step" style={{ width: '132px', gridTemplateColumns: '42px 1fr 42px' }}>
                              <button aria-label="Less" disabled={x.noLess} onClick={x.less}>
                                {'−'}
                              </button>
                              <b style={{ display: 'grid', placeItems: 'center', fontWeight: '600' }}>{x.q}</b>
                              <button aria-label="More" onClick={x.more}>
                                {'+'}
                              </button>
                            </div>
                            <button className="link danger end" onClick={x.remove}>
                              {'Remove'}
                            </button>
                          </div>
                        </>
                      ) : null}
                    </div>
                  ))}
                  {m.open ? (
                    <>
                      <div className="fadd">
                        {v.canEat ? (
                          <>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '12px' }}>
                              {v.modes.map((c, i) => (
                                <button key={i} className={c.cls} aria-pressed={c.on} onClick={c.pick}>
                                  {c.name}
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                        <input
                          className="in"
                          id="foodsearch"
                          type="text"
                          aria-label="Search foods"
                          placeholder="Search foods, e.g. dal, eggs, salmon"
                          value={v.query}
                          onChange={v.onQuery}
                          onKeyDown={v.onQueryKey}
                        />
                        {v.ownShut ? (
                          <>
                            <div style={{ marginTop: '6px' }}>
                              {m.results.map((r, i) => (
                                <div key={i} className="fres">
                                  <button aria-label={r.aria} onClick={r.pick}>
                                    <div style={{ minWidth: '0' }}>
                                      <b>{r.name}</b>
                                      <em>{r.sub}</em>
                                    </div>
                                    <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                      <b>{r.kcal}</b>
                                      <em>{r.p}</em>
                                    </div>
                                    <strong>{'+'}</strong>
                                  </button>
                                  <button className="icon" style={{ visibility: r.mine }} aria-label={r.dropAria} onClick={r.drop}>
                                    {'✕'}
                                  </button>
                                </div>
                              ))}
                            </div>
                            {m.none ? (
                              <>
                                <div className="muted" style={{ padding: '12px 4px', fontSize: 'var(--t2)' }}>
                                  {m.noneText}
                                </div>
                              </>
                            ) : null}
                            <button className="link" onClick={v.openOwn}>
                              {'+ Add your own food'}
                            </button>
                          </>
                        ) : null}
                        {v.ownOpen ? (
                          <>
                            <div style={{ marginTop: '14px' }}>
                              <div className="own2">
                                <label>
                                  <span className="lab">{'Food'}</span>
                                  <input className="in" type="text" value={v.ownName} onChange={v.onOwnName} onKeyDown={v.ownKey} />
                                </label>
                                <label>
                                  <span className="lab">{'Serving'}</span>
                                  <input
                                    className="in"
                                    type="text"
                                    placeholder="1 bowl"
                                    value={v.ownServing}
                                    onChange={v.onOwnServing}
                                    onKeyDown={v.ownKey}
                                  />
                                </label>
                              </div>
                              <div className="own4">
                                {v.ownMacros.map((q, i) => (
                                  <label key={i}>
                                    <span className="lab">{q.label}</span>
                                    <input className="in" type="text" inputMode="decimal" value={q.v} onChange={q.on} onKeyDown={v.ownKey} />
                                  </label>
                                ))}
                              </div>
                              <div className="lab" style={{ margin: '16px 0 8px', fontSize: 'var(--t1)', color: 'var(--x382f3e)' }}>
                                {'Minerals, if the label shows them'}
                              </div>
                              <div className="own3">
                                {v.ownMinerals.map((q, i) => (
                                  <label key={i}>
                                    <span className="lab">{q.label}</span>
                                    <input className="in" type="text" inputMode="decimal" value={q.v} onChange={q.on} onKeyDown={v.ownKey} />
                                  </label>
                                ))}
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '14px' }}>
                                <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                                  {v.ownErr}
                                </span>
                                <button className="btn end" onClick={v.shutOwn}>
                                  {'Cancel'}
                                </button>
                                <button className="btn btn-main" onClick={v.saveOwn}>
                                  {'Save and add'}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              ))}
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Nutrition'}</h2>
              </div>
              <div className="tprog" style={{ marginTop: '0' }}>
                <div className="ring kring">
                  <svg viewBox="0 0 42 42" aria-hidden="true">
                    <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--xefecf1)" strokeWidth="3.6" strokeLinecap="round" />
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9155"
                      fill="none"
                      stroke="var(--acc2)"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeDasharray={v.planDash}
                      transform="rotate(-90 21 21)"
                    />
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9155"
                      fill="none"
                      stroke="var(--acc)"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeDasharray={v.dash}
                      transform="rotate(-90 21 21)"
                    />
                  </svg>
                  <div>
                    <b>{v.kcal}</b>
                    <em>{v.kcalOf}</em>
                  </div>
                </div>
                <div style={{ flex: '1', minWidth: '150px' }}>
                  <div style={{ fontSize: 'var(--t3)', fontWeight: '600' }}>{v.leftText}</div>
                  <div className="muted" style={{ fontSize: 'var(--t2)', marginTop: '3px' }}>
                    {v.planText}
                  </div>
                </div>
              </div>
              {v.macros.map((x, i) => (
                <div key={i} className="mac" aria-label={x.aria}>
                  <div>
                    <b>{x.name}</b>
                    <span>{x.text}</span>
                  </div>
                  <div className="two">
                    <i style={{ width: x.w, background: 'var(--acc)' }}></i>
                    <i style={{ width: x.pw, background: 'var(--acc2)' }}></i>
                  </div>
                </div>
              ))}
              {v.hasExtra ? (
                <>
                  <div className="muted">{v.extraText}</div>
                </>
              ) : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontSize: 'var(--t1)', margin: '4px 0 20px' }}>
                <span className="key">
                  <i style={{ background: 'var(--acc)' }}></i>
                  {'Eaten'}
                </span>
                <span className="key">
                  <i style={{ background: 'var(--acc2)' }}></i>
                  {'Planned'}
                </span>
              </div>
              <h3 className="sub">{'Minerals and vitamin D'}</h3>
              <div className="mins">
                {v.minerals.map((x, i) => (
                  <button key={i} className={x.cls} aria-pressed={x.on} onClick={x.pick}>
                    <div className="tl">
                      <b>{x.name}</b>
                      <strong>{x.pct}</strong>
                    </div>
                    <div className="two">
                      <i style={{ width: x.w, background: 'var(--acc)' }}></i>
                      <i style={{ width: x.pw, background: 'var(--acc2)' }}></i>
                    </div>
                    <em>{x.text}</em>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 'var(--t2)', lineHeight: '1.5', margin: '16px 0 10px' }}>{v.tip}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {v.rich.map((x, i) => (
                  <button key={i} className="chip" aria-label={x.aria} onClick={x.pick}>
                    <span>{x.name}</span> <span style={{ color: 'var(--x2e2634)' }}>{x.amount}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
          <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
            <div className="head">
              <h2 className="h2">{v.weekTitle}</h2>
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
              <button className="icon" style={{ marginLeft: '-10px' }} aria-label="Next week" onClick={v.weekNext}>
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
              <div className="end" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                {v.canCopy ? (
                  <>
                    <button className="btn" onClick={v.startCopy}>
                      {v.copyLabel}
                    </button>
                  </>
                ) : null}
                {v.copying ? (
                  <>
                    <span style={{ fontSize: 'var(--t2)', color: 'var(--x170f1b)', marginRight: '6px' }}>{v.copyHint}</span>
                    <button className="btn" onClick={v.stopCopy}>
                      {'Cancel'}
                    </button>
                    <button className="btn btn-main" onClick={v.paste}>
                      {'Copy'}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
            <div className="fweek">
              {v.week.map((d, i) => (
                <button key={i} className={d.cls} disabled={d.off} aria-label={d.aria} aria-pressed={d.on} onClick={d.pick}>
                  <div className="fdt">
                    <b>{d.wd}</b>
                    <strong>{d.n}</strong>
                  </div>
                  <div className="flines">
                    {d.lines.map((l, i) => (
                      <div key={i}>
                        <em>{l.meal}</em>
                        <span>{l.text}</span>
                      </div>
                    ))}
                    <div className="muted" style={{ display: d.empty }}>
                      {d.emptyText}
                    </div>
                  </div>
                  <div className="fk">{d.kcal}</div>
                </button>
              ))}
            </div>
          </section>
          <div className="pair flip">
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Protein'}</h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px', marginBottom: '12px' }}>
                <span style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15' }}>{v.avg}</span>
                <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {v.avgNote}
                </span>
              </div>
              <div className="bars" style={{ minHeight: '120px' }}>
                {v.bars.map((b, i) => (
                  <button key={i} className="bar" aria-label={b.aria} title={b.aria} onClick={b.pick}>
                    <span className="bn">{b.total}</span>
                    <span className="bt">
                      <em style={{ bottom: v.pLine, display: v.pLineShow }}></em>
                      <i style={{ height: b.ph, background: 'var(--acc2)' }}></i>
                      <i style={{ height: b.h, background: 'var(--acc)' }}></i>
                    </span>
                    <span style={{ fontSize: 'var(--t1)', color: b.color, fontWeight: b.weight }}>{b.label}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontSize: 'var(--t1)', paddingTop: '14px' }}>
                <span className="key">
                  <i style={{ background: 'var(--acc)' }}></i>
                  {'Eaten'}
                </span>
                <span className="key">
                  <i style={{ background: 'var(--acc2)' }}></i>
                  {'Planned'}
                </span>
                <span className="muted end">{v.pHit}</span>
              </div>
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Saved meals'}</h2>
              </div>
              {v.saved.map((m, i) => (
                <div key={i} className="smeal row">
                  <div style={{ minWidth: '0' }}>
                    <input className="sname" type="text" aria-label="Meal name" value={m.name} onChange={m.onName} />
                    <div className="muted">{m.sub}</div>
                    <div style={{ fontSize: 'var(--t1)', marginTop: '3px' }}>{m.nums}</div>
                  </div>
                  <button className="btn" onClick={m.add}>
                    {m.addLabel}
                  </button>
                  <button className="icon" aria-label={m.dropAria} onClick={m.drop}>
                    {'✕'}
                  </button>
                </div>
              ))}
              {v.noSaved ? (
                <>
                  <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                    {'Eat the same thing often? Choose Save meal on any meal with two or more foods, then add it again in one tap.'}
                  </div>
                </>
              ) : null}
            </section>
          </div>
          <div className="foot">{'Nutrition values are rough estimates per serving.'}</div>
        </div>
      </>
    )
  }
}
