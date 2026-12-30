// Calculations and actions used by more than one page
import {
  addDays,
  diff,
  copyDay,
  wdIdx,
  num,
  wOut,
  me,
  isDark,
  WU,
  REST,
  PALETTE,
  ex,
  MOVES,
  EFFORT,
  wtText,
  nice,
  r1,
  wIn,
  MEALS,
  wt,
  KINDS,
  CUP,
  litres,
  same,
  look,
} from '../design/core'
import { store } from '../data/store'
import { Page } from './Page'
export class Shared extends Page {
  end(p) {
    return addDays(p.start, p.days - 1)
  }

  slotIdx(p, date) {
    return diff(p.start, date) % p.cycle.length
  }

  rec(p, date) {
    return this.state.data[p.id + '|' + date] || {}
  }

  dayFor(p, date) {
    const r = this.rec(p, date)
    return r.custom || r.snap || p.cycle[this.slotIdx(p, date)]
  }

  setRec(patch) {
    const k = this.plan().id + '|' + this.state.sel
    this.setState((s) => ({ data: { ...s.data, [k]: { ...(s.data[k] || {}), ...(typeof patch === 'function' ? patch(s.data[k] || {}) : patch) } } }))
  }

  changeDay(fn) {
    const p = this.plan(),
      date = this.state.sel,
      custom = this.rec(p, date).custom
    if (!custom && this.state.scope === 'all') {
      const i = this.slotIdx(p, date)
      const cycle = p.cycle.map((d, j) => (j === i ? fn(copyDay(d)) : d))
      this.setState((s) => ({ plans: s.plans.map((q) => (q.id === p.id ? { ...q, cycle } : q)) }))
      if (this.rec(p, date).snap) this.setRec({ snap: fn(copyDay(this.rec(p, date).snap)) })
    } else this.setRec({ custom: fn(copyDay(this.dayFor(p, date))) })
  }

  setEx(id, key, value) {
    this.changeDay((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? { ...e, [key]: value } : e)) }))
  }

  monday(date) {
    return addDays(date, -wdIdx(date))
  }

  saveWeek() {
    const w = this.state.wk,
      kg = num(wOut(w.kg)),
      cm = num(w.cm)
    if (kg && cm) this.setState({ bw: this.withBody({ date: this.state.today, kg, cm }), wk: { kg: '', cm: String(cm) }, bwCm: String(cm) })
  }

  renderVals() {
    return { ...this.meVals(), ...this.pageVals() }
  }

  meVals() {
    const m = me()
    return {
      lookAria: isDark() ? 'Switch to light mode' : 'Switch to dark mode',
      flipLook: () => this.setLook({ theme: isDark() ? 'light' : 'dark' }),
      wu: WU(),
      meHas: !!m.photo,
      meNone: !m.photo,
      mePhoto: m.photo ? 'url("' + m.photo + '")' : 'none',
    }
  }

  bmi(b) {
    return b ? b.kg / Math.pow(b.cm / 100, 2) : 0
  }

  withBody(entry) {
    return this.state.bw
      .filter((b) => b.date !== entry.date)
      .concat([entry])
      .sort((a, b) => (a.date < b.date ? -1 : 1))
  }

  colours(cycle) {
    const seen = []
    cycle.forEach((d) => {
      const k = d.name.split(' ')[0].toLowerCase()
      if (d.exercises.length && !seen.includes(k)) seen.push(k)
    })
    return (d) => {
      if (!d.exercises.length) return REST
      const i = seen.indexOf(d.name.split(' ')[0].toLowerCase())
      return PALETTE[(i < 0 ? 5 : i) % PALETTE.length]
    }
  }

  line(vals, w, h) {
    if (!vals.length) return ''
    const v = vals.length === 1 ? [vals[0], vals[0]] : vals
    const lo = Math.min(...v),
      hi = Math.max(...v)
    return v
      .map(
        (y, i) => (3 + (i / (v.length - 1)) * (w - 6)).toFixed(1) + ',' + (hi === lo ? h / 2 : h - 4 - ((y - lo) / (hi - lo)) * (h - 8)).toFixed(1),
      )
      .join(' ')
  }

  common(saved) {
    const cm = String(saved.bw[saved.bw.length - 1].cm)
    return { ...saved, sel: saved.today, scope: 'day', open: null, addOpen: false, n: { name: '', sets: '', reps: '', kg: '' }, wk: { kg: '', cm } }
  }

  addExercise() {
    const n = this.state.n,
      name = n.name.trim()
    if (!name) return
    this.changeDay((d) => ({
      ...d,
      name: d.exercises.length || d.name !== 'Rest' ? d.name : 'Custom',
      exercises: d.exercises.concat([ex(name, n.sets.trim() || '3', n.reps.trim() || '10', wOut(n.kg.trim()))]),
    }))
    this.setState({ n: { name: '', sets: '', reps: '', kg: '' } })
  }

  weightOn(date) {
    const b = this.state.bw,
      on = b.filter((x) => x.date <= date)
    return (on[on.length - 1] || b[0]).kg
  }

  estimate(c, date) {
    const met = (MOVES.find((m) => m[0] === c.type) || MOVES[9])[1],
      e = (EFFORT.find((x) => x[0] === c.effort) || EFFORT[1])[1]
    return Math.round((met * e * this.weightOn(date) * (num(c.min) || 0)) / 60)
  }

  kcalOf(c, date) {
    return num(c.kcal) || this.estimate(c, date)
  }

  burned(date) {
    const s = this.state
    let sets = 0
    s.plans.forEach((q) => {
      if (date >= q.start && date <= this.end(q)) {
        const r = this.rec(q, date)
        if (r.done)
          this.dayFor(q, date).exercises.forEach((e) => {
            if (r.done[e.id]) sets += num(e.sets) || 0
          })
      }
    })
    const cardio = (s.cardio[date] || []).filter((c) => c.done)
    return {
      sets,
      min: cardio.reduce((a, c) => a + (num(c.min) || 0), 0),
      lift: Math.round((sets * 3 * 5 * this.weightOn(date)) / 60),
      cardio: cardio.reduce((a, c) => a + this.kcalOf(c, date), 0),
    }
  }

  setCardio(date, fn) {
    this.setState((s) => ({ cardio: { ...s.cardio, [date]: fn(s.cardio[date] || []) } }))
  }

  cardioVals(date) {
    const list = this.state.cardio[date] || [],
      patch = (id, p) => this.setCardio(date, (l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)))
    return {
      hasCardio: list.length > 0,
      noCardio: !list.length,
      cardio: list.map((c) => ({
        name: c.name,
        done: c.done,
        sub: [c.min + ' min', num(c.km) && c.km + ' km', c.effort.toLowerCase()].filter(Boolean).join(', '),
        tickCls: c.done ? 'tick on' : 'tick',
        nameCls: c.done ? 'exname done' : 'exname',
        tickAria: 'Mark ' + c.name + ' done',
        kcalAria: c.name + ' calories',
        editAria: 'Edit ' + c.name,
        toggle: () => patch(c.id, { done: !c.done }),
        kcal: c.kcal ?? String(this.estimate(c, date)),
        onKcal: (e) => patch(c.id, { kcal: e.target.value }),
        edit: () => (this.editCardio ? this.editCardio(c) : patch(c.id, { done: !c.done })),
      })),
    }
  }

  isDone(d, r) {
    return d.exercises.length > 0 && d.exercises.every((e) => (r.done || {})[e.id])
  }

  history() {
    const s = this.state,
      out = {}
    Object.keys(s.manual).forEach((k) => {
      out[k] = { ...s.manual[k] }
    })
    s.plans.forEach((q) => {
      for (let i = 0; i < q.days; i++) {
        const date = addDays(q.start, i),
          r = this.rec(q, date)
        if (r.done)
          this.dayFor(q, date).exercises.forEach((e) => {
            const v = num((r.kg || {})[e.id])
            if (r.done[e.id] && v) {
              const h = out[e.name] || (out[e.name] = {})
              h[date] = Math.max(h[date] || 0, v)
            }
          })
      }
    })
    return out
  }

  sharedVals() {
    const s = this.state,
      last = s.bw[s.bw.length - 1],
      thisWeek = this.monday(s.today)
    const setW = (k) => (e) => {
      const v = e.target.value
      this.setState((q) => ({ wk: { ...q.wk, [k]: v } }))
    }
    const setN = (k) => (e) => {
      const v = e.target.value
      this.setState((q) => ({ n: { ...q.n, [k]: v } }))
    }
    return {
      askWeek: me().weekly && !s.draft && last.date < thisWeek && s.skipped !== thisWeek,
      weekNote: 'You were ' + wtText(last.kg) + ' on ' + nice(last.date) + '.',
      wKg: s.wk.kg,
      onWKg: setW('kg'),
      wCm: s.wk.cm,
      onWCm: setW('cm'),
      onWKey: (e) => {
        if (e.key === 'Enter') this.saveWeek()
      },
      saveWeek: () => this.saveWeek(),
      skipWeek: () => this.setState({ skipped: thisWeek }),
      nName: s.n.name,
      nSets: s.n.sets,
      nReps: s.n.reps,
      nKg: s.n.kg,
      onNName: setN('name'),
      onNSets: setN('sets'),
      onNReps: setN('reps'),
      onNKg: setN('kg'),
      onNKey: (e) => {
        if (e.key === 'Enter') this.addExercise()
      },
      addExercise: () => this.addExercise(),
      addOpen: s.addOpen,
      addClosed: !s.addOpen,
      toggleAddEx: () => this.setState({ addOpen: !s.addOpen, open: null, scope: 'day' }),
    }
  }

  workoutVals(hist) {
    const s = this.state,
      p = this.plan()
    if (!p) return { rows: [], hasRows: false }
    const date = s.sel,
      d = this.dayFor(p, date),
      r = this.rec(p, date),
      doneMap = r.done || {},
      kgMap = r.kg || {},
      slot = p.cycle[this.slotIdx(p, date)]
    const n = d.exercises.length,
      k = d.exercises.filter((e) => doneMap[e.id]).length
    return {
      dayName: n ? d.name : 'Rest day',
      dayCount: !n ? '' : k === n ? 'Workout done' : k + ' of ' + n + ' done',
      dayPct: n ? (k / n) * 100 + '%' : '0%',
      hasRows: n > 0,
      dayRest: !n,
      showScope: !r.custom && slot.exercises.length > 0,
      isCustom: !!r.custom,
      scopeAll: s.scope === 'all',
      scopeLabel: 'Change every ' + slot.name + ' day, not just this one',
      toggleScope: () => this.setState({ scope: s.scope === 'all' ? 'day' : 'all' }),
      rows: d.exercises.map((e) => {
        const done = !!doneMap[e.id],
          open = s.open === e.id,
          tr = s.tracked.includes(e.name),
          kg = kgMap[e.id] ?? e.kg
        const prev = Object.keys(hist[e.name] || {})
            .filter((x) => x < date)
            .sort()
            .pop(),
          last = prev ? wtText(hist[e.name][prev]) : ''
        const gap = WU() === 'lb' ? 5 : 2.5,
          setKg = (v) => this.setRec((q) => ({ kg: { ...q.kg, [e.id]: v } }))
        const bump = (by) =>
          this.setRec((q) => ({ kg: { ...q.kg, [e.id]: wOut(String(Math.max(0, r1((num(wIn((q.kg || {})[e.id] ?? e.kg)) || 0) + by)) || '')) } }))
        return {
          name: e.name,
          sub: e.sets + (e.sets === '1' ? ' set of ' : ' sets of ') + e.reps,
          last: last || '–',
          lastInline: last ? 'Last ' + last : '',
          done,
          tickCls: done ? 'tick on' : 'tick',
          nameCls: done ? 'exname done' : 'exname',
          tickAria: 'Mark ' + e.name + ' done',
          toggle: () =>
            this.setRec((q) => ({
              snap: r.custom ? null : copyDay(d),
              done: { ...q.done, [e.id]: !(q.done || {})[e.id] },
              kg: { ...q.kg, [e.id]: (q.kg || {})[e.id] ?? e.kg },
            })),
          kg: wIn(kg),
          kgAria: e.name + ' weight in ' + WU(),
          onKg: (v) => setKg(wOut(v.target.value)),
          less: () => bump(-gap),
          more: () => bump(gap),
          lessAria: e.name + ', ' + gap + ' ' + WU() + ' less',
          moreKgAria: e.name + ', ' + gap + ' ' + WU() + ' more',
          editAria: 'Edit ' + e.name,
          isOpen: open,
          open: () => this.setState({ open: open ? null : e.id, addOpen: false, scope: 'day' }),
          fields: [
            ['Exercise', 'name'],
            ['Sets', 'sets'],
            ['Reps', 'reps'],
            ['Warm-up sets', 'warm'],
            ['RPE', 'rpe'],
            ['Rest', 'rest'],
          ].map(([label, f]) => ({ label, value: e[f], set: (v) => this.setEx(e.id, f, v.target.value) })),
          note: e.note,
          onNote: (v) => this.setEx(e.id, 'note', v.target.value),
          trackLabel: tr ? 'Stop tracking' : 'Track this lift',
          track: () => this.setState({ tracked: tr ? s.tracked.filter((x) => x !== e.name) : s.tracked.concat([e.name]) }),
          remove: () => {
            this.changeDay((q) => ({ ...q, exercises: q.exercises.filter((y) => y.id !== e.id) }))
            this.setState({ open: null })
          },
        }
      }),
    }
  }

  rawFrac(b, sessions, skip) {
    let f = num(b[b.baseUnit]) ? b.base / num(b[b.baseUnit]) : 0
    sessions.forEach((x) => {
      if (x.book === b.id && x.id !== skip && num(b[x.unit])) f += x.n / num(b[x.unit])
    })
    return f
  }

  frac(b, skip) {
    return b.forced && !skip ? 1 : Math.min(1, this.rawFrac(b, this.state.sessions, skip))
  }

  at(b, unit, skip) {
    const t = num(b[unit])
    return t ? Math.round(this.frac(b, skip) * t) : 0
  }

  where(b) {
    return [
      num(b.pages) && 'Page ' + this.at(b, 'pages') + ' of ' + b.pages,
      num(b.chapters) && 'chapter ' + this.at(b, 'chapters') + ' of ' + b.chapters,
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/^c/, 'C')
  }

  settle(books, sessions) {
    return books.map((b) => {
      if (b.forced) return b
      const full = this.rawFrac(b, sessions) >= 0.999,
        mine = sessions.filter((x) => x.book === b.id)
      if (full)
        return b.status === 'done' ? b : { ...b, status: 'done', finished: mine.reduce((m, x) => (x.date > m ? x.date : m), '') || this.state.today }
      return b.status === 'done' ? { ...b, status: 'reading', finished: '' } : b.status === 'want' && mine.length ? { ...b, status: 'reading' } : b
    })
  }

  pagesOf(x) {
    if (x.unit === 'pages') return x.n
    const b = this.state.books.find((q) => q.id === x.book)
    return b && num(b.pages) && num(b.chapters) ? Math.round((x.n / num(b.chapters)) * num(b.pages)) : 0
  }

  pagesOn(d) {
    return this.state.sessions.reduce((a, x) => a + (x.date === d ? this.pagesOf(x) : 0), 0)
  }

  currentBook() {
    const s = this.state
    return s.books.find((b) => b.id === s.readBook && b.status === 'reading') || s.books.find((b) => b.status === 'reading') || null
  }

  booksThisYear() {
    const s = this.state,
      y = s.today.slice(0, 4)
    return s.books.filter((b) => b.status === 'done' && b.finished.slice(0, 4) === y).length + (s.readGoal.yr === y ? s.readGoal.before : 0)
  }

  image(e, size, fn, bad) {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    const rd = new FileReader()
    rd.onerror = bad
    rd.onload = () => {
      const im = new Image()
      im.onerror = bad
      im.onload = () => {
        const k = Math.min(1, size / Math.max(im.width, im.height)),
          c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(im.width * k))
        c.height = Math.max(1, Math.round(im.height * k))
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        fn(c.toDataURL('image/jpeg', 0.78))
      }
      im.src = rd.result
    }
    rd.readAsDataURL(file)
    e.target.value = ''
  }

  codeFor(title, taken) {
    const w = (title.toUpperCase().match(/[A-Z0-9]+/g) || ['TOPIC']).join('')
    for (let n = 3; n <= w.length; n++) if (!taken.includes(w.slice(0, n))) return w.slice(0, n)
    return w.slice(0, 3) + (taken.length + 1)
  }

  studiedOn(list, d) {
    return list.reduce((a, x) => a + (x.date === d ? x.min : 0), 0)
  }

  dayFood(food, d) {
    return { b: [], l: [], d: [], s: [], ...(food.days[d] || {}) }
  }

  addUp(items) {
    return items.reduce((a, x) => a.map((n, i) => n + (x.v[i] || 0) * x.q), Array(10).fill(0))
  }

  foodOn(food, d, log) {
    const day = this.dayFood(food, d),
      all = MEALS.flatMap(([k]) => day[k]),
      eaten = this.addUp(all.filter((x) => x.e)),
      extra = Math.max(0, (log[d] || 0) - (food.base[d] || 0))
    eaten[1] += extra
    return { eaten, extra, planned: this.addUp(all.filter((x) => !x.e)), count: all.length }
  }

  planYear(today) {
    return Number(today.slice(0, 4)) + (today.slice(5, 7) === '12' ? 1 : 0)
  }

  fmt(v, u) {
    if (u === 'wt') return this.fmt(wt(v), WU())
    const n = (Math.round(v * 10) / 10).toLocaleString('en-GB')
    return !u
      ? n
      : /^[$£€₹¥]$/.test(u)
        ? u + n
        : n + ' ' + (n === '1' && /^(books|pages|workouts|steps|hours|minutes|miles)$/.test(u) ? u.slice(0, -1) : u)
  }

  info(g) {
    const s = this.state,
      k = KINDS[g.kind],
      books = g.kind === 'books',
      start = g.start,
      due = g.due,
      y = start.slice(0, 4),
      wait = start > s.today
    let ev = []
    const cardio = (fn) =>
      Object.keys(s.cardio).forEach((d) =>
        s.cardio[d].forEach((c) => {
          const n = c.done && fn(c, d)
          if (n) ev.push({ date: d, n, label: c.name })
        }),
      )
    if (books)
      s.books.forEach((b) => {
        if (b.status === 'done' && b.finished.slice(0, 4) === y) ev.push({ date: b.finished, n: 1, label: b.title })
      })
    if (g.kind === 'pages')
      s.sessions.forEach((x) => {
        const n = this.pagesOf(x),
          b = s.books.find((q) => q.id === x.book)
        if (n) ev.push({ date: x.date, n, label: b ? b.title : 'Book' })
      })
    if (g.kind === 'workouts')
      Object.keys(s.data).forEach((key) => {
        const [pid, d] = key.split('|'),
          p = s.plans.find((q) => q.id === pid)
        if (p && d >= p.start && d <= this.end(p)) {
          const x = this.dayFor(p, d)
          if (this.isDone(x, this.rec(p, d))) ev.push({ date: d, n: 1, label: x.name })
        }
      })
    if (g.kind === 'run') cardio((c) => c.type === 'Run' && num(c.km))
    if (g.kind === 'km') cardio((c) => num(c.km))
    if (g.kind === 'min') cardio((c) => num(c.min))
    if (g.kind === 'kcal')
      new Set(Object.keys(s.cardio).concat(Object.keys(s.data).map((x) => x.split('|')[1]))).forEach((d) => {
        const x = this.burned(d),
          n = x.lift + x.cardio
        if (n) ev.push({ date: d, n, label: x.lift && x.cardio ? 'Weights and cardio' : x.lift ? 'Weights' : 'Cardio' })
      })
    if (g.kind === 'weight') s.bw.forEach((b) => ev.push({ date: b.date, n: b.kg, label: 'Weigh-in' }))
    if (g.kind === 'lift') {
      const h = this.history()[g.lift] || {}
      Object.keys(h).forEach((d) => ev.push({ date: d, n: h[d], label: g.lift }))
    }
    if (g.kind === 'steps')
      g.steps.forEach((x) => {
        if (x.done) ev.push({ date: x.done, n: 1, label: x.text })
      })
    g.entries.forEach((e) => ev.push({ ...e, hand: true, label: g.kind === 'hand' ? 'Added' : 'Earlier ' + k.one }))
    ev = ev
      .filter((e) => e.date <= s.today && (k.mode === 'max' || g.kind === 'steps' || e.date >= start))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    const base = books ? (s.readGoal.yr === y ? s.readGoal.before : 0) : g.kind === 'weight' ? g.from : num(g.base) || 0
    const target = books ? num(g.target) || num(s.readGoal.year) || 24 : g.kind === 'steps' ? g.steps.length : num(g.target) || 0,
      from = g.kind === 'weight' ? g.from : 0,
      unit = g.kind === 'hand' ? g.unit : k.unit
    const at = (d) => ev.reduce((a, e) => (e.date > d ? a : k.mode === 'sum' ? a + e.n : k.mode === 'max' ? Math.max(a, e.n) : e.n), base)
    const part = (v) => (target === from ? 0 : Math.max(0, Math.min(1, (v - from) / (target - from))))
    const value = at(s.today),
      frac = part(value),
      f0 = part(k.mode === 'max' ? at(start) : base),
      span = due ? Math.max(1, diff(start, due)) : 0,
      t = span ? Math.max(0, Math.min(1, diff(start, s.today) / span)) : 0,
      should = f0 + (1 - f0) * t,
      left = due ? diff(wait ? start : s.today, due) : null
    const reached = target > 0 && frac >= 0.9999
    const status = reached
      ? 'reached'
      : wait
        ? 'starts ' + nice(start)
        : !due
          ? 'no date set'
          : left < 0
            ? 'past its date'
            : frac >= should + 0.1
              ? 'ahead'
              : frac >= should - 0.05
                ? 'on track'
                : 'behind'
    const color =
      {
        reached: 'var(--x47193f)',
        ahead: 'var(--x47193f)',
        'on track': 'var(--x47193f)',
        behind: 'var(--xb3261e)',
        'past its date': 'var(--xb3261e)',
      }[status] || 'var(--x554c5b)'
    return { k, ev, at, part, value, frac, f0, target, unit, start, due, span, t, should, left, reached, status, color, base, wait }
  }

  rowOf(g, x) {
    const s = this.state,
      before = x.at(addDays(this.monday(s.today), -1)),
      d = r1(x.value - before),
      up = s.goals.find((q) => q.id === g.parent)
    return {
      name: g.name,
      pct: Math.floor(x.frac * 100 + 0.5) + '%',
      color: 'var(--acc)',
      mark: x.should * 100 + '%',
      forText: up ? 'Helps with: ' + up.name : '',
      forShow: up ? 'block' : 'none',
      markShow: x.due && !x.wait && !x.reached && x.left >= 0 ? 'block' : 'none',
      status: x.status,
      stColor: x.color,
      value:
        g.kind === 'weight'
          ? this.fmt(x.value, 'wt') + ', aiming for ' + this.fmt(x.target, 'wt')
          : g.kind === 'steps' && !x.target
            ? 'No steps yet'
            : /^[$£€₹¥]$/.test(x.unit)
              ? this.fmt(x.value, x.unit) + ' of ' + this.fmt(x.target, x.unit)
              : this.fmt(x.unit === 'wt' ? wt(x.value) : x.value) + ' of ' + this.fmt(x.target, x.unit),
      week: d ? (d > 0 ? '+' : '−') + this.fmt(Math.abs(d), x.unit) + ' this week' : '',
      on: s.focus === g.id,
      cls: s.focus === g.id ? 'goalrow on' : 'goalrow',
      pick: () => {
        this.setState({ focus: g.id, amt: '', amtErr: '', newStep: '', cal: null })
        setTimeout(() => {
          const el = document.getElementById('goaldetail')
          if (el) el.scrollIntoView({ block: window.innerWidth <= 1080 ? 'start' : 'nearest' })
        }, 0)
      },
    }
  }

  waterAim() {
    return (num(this.waterGoal()) || 2) * (1000 / CUP)
  }

  waterGoal() {
    const h = this.state.health
    return h.waterL ?? String(litres(num(h.water) || 8))
  }

  due(d) {
    return this.state.health.supps.filter((x) => x.since <= d && x.days.includes(wdIdx(d)))
  }

  hasTaken(name, d) {
    return (this.state.log.took[d] || []).some((t) => same(t, name))
  }

  setLog(key, d, fn) {
    this.setState((s) => ({ log: { ...s.log, [key]: { ...s.log[key], [d]: fn(s.log[key][d]) } } }))
  }

  take(name, d) {
    this.setLog('took', d, (l) => {
      const list = l || []
      return list.some((t) => same(t, name)) ? list.filter((t) => !same(t, name)) : list.concat([name])
    })
  }

  plan() {
    return null
  }
  setLook(v) {
    store.set('me', { ...store.get('me'), ...v })
    look()
    this.setState({ meTick: Date.now() })
  }
}
