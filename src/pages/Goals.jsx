import { Go } from '../app/Go'
import {
  num,
  nid,
  COVERS,
  niceY,
  diff,
  plural,
  nice,
  MON,
  parse,
  unitName,
  KINDS,
  wIn,
  addDays,
  wOut,
  GROUPS,
  WU,
  LB,
  UNITS,
  WD,
  wdIdx,
  iso,
} from '../design/core'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Goals.css?inline'

export default class Goals extends Shared {
  static stores = { main: null, goals: null }
  constructor(props) {
    super(props)
    const v = this.common(this.fromStore()),
      bk = v.goals.find((g) => g.kind === 'books' && g.year === Number(v.today.slice(0, 4)) && num(g.target))
    if (bk && v.readGoal.year !== bk.target) v.readGoal = { ...v.readGoal, year: bk.target }
    this.state = {
      ...v,
      yr: this.planYear(v.today),
      focus: null,
      gf: null,
      gErr: '',
      gSure: false,
      cal: null,
      fm: null,
      amt: '',
      amtDate: v.today,
      amtErr: '',
      newStep: '',
      pName: '',
      pWhen: '',
      photoErr: '',
    }
  }
  mounted() {
    this._away = (e) => {
      if ((this.state.cal || this.state.fm) && !(e.target.closest && e.target.closest('.dfield'))) this.setState({ cal: null, fm: null })
    }
    document.addEventListener('mousedown', this._away)
  }
  unmounted() {
    document.removeEventListener('mousedown', this._away)
  }

  pageVals() {
    const s = this.state,
      all = s.goals.map((g) => ({ g, x: this.info(g) })),
      list = (fn) => all.filter(fn),
      sel = all.find((q) => q.g.id === s.focus) || all.find((q) => q.g.shelf === 'short' && !q.x.reached) || all[0]
    const rows = (l) =>
        l.map((q) => {
          const r = this.rowOf(q.g, q.x),
            on = sel && sel.g.id === q.g.id
          return { ...r, on, cls: on ? 'goalrow on' : 'goalrow' }
        }),
      shelf = (k) => {
        const l = list((q) => q.g.shelf === k && (k !== 'year' || q.g.year === s.yr))
        return rows(l.filter((q) => !q.x.reached).concat(l.filter((q) => q.x.reached)))
      },
      short = shelf('short'),
      year = shelf('year'),
      long = shelf('long')
    const addStep = () => {
      const text = s.newStep.trim()
      if (text && sel) {
        this.setGoal(sel.g.id, (q) => ({ steps: q.steps.concat([{ id: nid(), text, done: '' }]) }))
        this.setState({ newStep: '' })
      }
    }
    const addPlace = () => {
        const name = s.pName.trim()
        if (name)
          this.setState({ places: s.places.concat([{ id: nid(), name, when: s.pWhen.trim(), photo: '', been: false }]), pName: '', pWhen: '' })
      },
      been = s.places.filter((p) => p.been).length
    return {
      ...this.form(),
      ...this.cals(),
      shortGoals: short,
      noShort: !short.length,
      yearGoals: year,
      noYear: !year.length,
      longGoals: long,
      noLong: !long.length,
      yearTitle: s.yr + ' goals',
      yearEmpty: 'No goals for ' + s.yr + ' yet.',
      yearPrev: () => this.setState({ yr: s.yr - 1 }),
      yearNext: () => this.setState({ yr: s.yr + 1 }),
      longNote: s.yr + 1 + ' and beyond',
      hasGoal: !!sel,
      noGoal: !sel,
      steps: [],
      events: [],
      kids: [],
      ...(sel ? this.detail(sel.g, sel.x) : {}),
      amt: s.amt,
      onAmt: (e) => this.setState({ amt: e.target.value, amtErr: '' }),
      onAmtKey: (e) => {
        if (e.key === 'Enter') this.addAmt(sel.g)
      },
      addAmt: () => this.addAmt(sel.g),
      amtErr: s.amtErr,
      newStep: s.newStep,
      onStep: (e) => this.setState({ newStep: e.target.value }),
      onStepKey: (e) => {
        if (e.key === 'Enter') addStep()
      },
      addStep,
      placeCount: s.places.length ? been + ' of ' + s.places.length + ' visited' : '',
      pName: s.pName,
      pWhen: s.pWhen,
      onPName: (e) => this.setState({ pName: e.target.value }),
      onPWhen: (e) => this.setState({ pWhen: e.target.value }),
      onPKey: (e) => {
        if (e.key === 'Enter') addPlace()
      },
      addPlace,
      photoErr: s.photoErr,
      places: s.places.map((p, i) => ({
        name: p.name,
        sub: p.been ? 'Visited' : p.when || 'Someday',
        been: p.been,
        bg: p.photo ? 'url("' + p.photo + '")' : COVERS[(i + 1) % COVERS.length],
        photoLabel: p.photo ? 'Change photo' : 'Add a photo',
        photoAria: 'Photo of ' + p.name,
        onPhoto: (e) => this.photo(e, (photo) => this.setPlace(p.id, { photo })),
        tickCls: p.been ? 'tick on' : 'tick',
        aria: 'Mark ' + p.name + ' visited',
        removeAria: 'Remove ' + p.name,
        toggle: () => this.setPlace(p.id, { been: !p.been }),
        remove: () => this.setState({ places: s.places.filter((x) => x.id !== p.id) }),
      })),
    }
  }

  setGoal(id, p) {
    this.setState((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...(typeof p === 'function' ? p(g) : p) } : g)) }))
  }

  setPlace(id, p) {
    this.setState((s) => ({ places: s.places.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
  }

  detail(g, x) {
    const s = this.state,
      k = x.k,
      cur = this.rowOf(g, x),
      rem = Math.abs(x.target - x.value),
      weeks = Math.max(1, Math.ceil((x.left || 0) / 7)),
      money = /^[$£€₹¥]$/.test(x.unit),
      when = x.due ? niceY(x.due) : ''
    const X = (d) => (Math.max(0, Math.min(1, diff(x.start, d) / (x.span || 1))) * 600).toFixed(1),
      Y = (f) => (142 - f * 134).toFixed(1),
      tEnd = x.due && s.today > x.due ? x.due : x.wait ? x.start : s.today,
      up = s.goals.find((q) => q.id === g.parent),
      kids = s.goals.filter((q) => q.parent === g.id)
    const pts = [[x.start, x.part(k.mode === 'max' ? x.at(x.start) : x.base)]]
    new Set(x.ev.map((e) => e.date)).forEach((d) => {
      if (d > x.start && d <= tEnd) pts.push([d, x.part(x.at(d))])
    })
    pts.push([tEnd, x.part(x.at(tEnd))])
    let takes
    if (g.kind === 'steps' && !x.target) takes = 'Break it into steps and tick them off as you go.'
    else if (x.reached) takes = 'You got there. Set a bigger target or start something new.'
    else if (!x.due) takes = this.fmt(rem, x.unit) + ' to go. Set a date to see your pace.'
    else if (x.left < 0) takes = this.fmt(rem, x.unit) + ' short on ' + when + '. Edit the goal to give it a new date.'
    else if (k.mode === 'sum' && g.kind !== 'steps' && weeks > 1 && rem / weeks >= 1)
      takes =
        'Average ' + this.fmt(money ? Math.ceil(rem / weeks) : Math.ceil((rem / weeks) * 10) / 10, x.unit) + ' a week to get there by ' + when + '.'
    else takes = this.fmt(rem, x.unit) + ' to go, ' + (x.left < 14 ? plural(x.left, 'day') : weeks + ' weeks') + ' left.'
    if (x.wait && !x.reached) takes = 'Starts ' + niceY(x.start) + '. ' + takes
    const ev = x.ev
      .slice()
      .reverse()
      .slice(0, g.kind === 'steps' ? 0 : 3)
    return {
      dName: g.name,
      dSource: (g.shelf === 'year' ? g.year + ' goal' : g.shelf === 'long' ? 'Long-term goal' : 'Short-term goal') + '. ' + k.from + '.',
      hasUp: !!up,
      upName: up ? up.name : '',
      goUp: () => this.setState({ focus: up.id, ...(up.shelf === 'year' ? { yr: up.year } : {}) }),
      canKids: g.shelf !== 'short',
      kids: kids.map((q) => {
        const z = this.rowOf(q, this.info(q))
        return {
          name: q.name,
          when: q.shelf === 'year' ? String(q.year) : 'Short term',
          pct: z.pct,
          pick: () => this.setState({ focus: q.id, amt: '', amtErr: '', newStep: '' }),
        }
      }),
      noKids: !kids.length,
      addKid: () => this.openForm(null, { parent: g.id, ...(g.shelf === 'long' ? { shelf: 'year', ...this.yearDates(s.yr) } : {}) }),
      dHasPhoto: !!g.photo,
      dPhoto: g.photo ? 'url("' + g.photo + '")' : 'none',
      dValue: this.fmt(x.value, x.unit),
      dOf:
        g.kind === 'weight'
          ? 'aiming for ' + this.fmt(x.target, 'wt')
          : 'of ' + this.fmt(x.target, x.unit) + (g.kind === 'books' ? ' in ' + x.start.slice(0, 4) : ''),
      dStatus: x.status[0].toUpperCase() + x.status.slice(1),
      dStColor: x.color,
      dChart: !!x.due && x.target > 0,
      dPlan: '0,' + Y(x.f0) + ' 600,' + Y(1),
      dLine: pts.map(([d, f]) => X(d) + ',' + Y(f)).join(' '),
      dDotX: X(tEnd) / 6 + '%',
      dDotY: Y(x.part(x.at(tEnd))) / 1.5 + '%',
      dChartAria: cur.pct + ' reached, a steady pace would be ' + Math.round(x.should * 100) + '%',
      dStart: niceY(x.start),
      dDue: when,
      dTakes: takes,
      dSteps: g.kind === 'steps',
      dManual: g.kind === 'hand',
      dLinked: !!k.href,
      dHref: k.href || '#',
      dLinkText: k.link || '',
      steps: g.steps.map((t) => ({
        text: t.text,
        done: !!t.done,
        tickCls: t.done ? 'tick on' : 'tick',
        color: t.done ? 'var(--x554c5b)' : 'var(--x1c1420)',
        aria: 'Mark ' + t.text + ' done',
        removeAria: 'Remove ' + t.text,
        toggle: () => this.setGoal(g.id, (q) => ({ steps: q.steps.map((y) => (y.id === t.id ? { ...y, done: y.done ? '' : s.today } : y)) })),
        remove: () => this.setGoal(g.id, (q) => ({ steps: q.steps.filter((y) => y.id !== t.id) })),
      })),
      hasEvents: ev.length > 0,
      events: ev.map((e) => ({
        date:
          e.date === s.today
            ? 'Today'
            : e.date.slice(0, 4) === s.today.slice(0, 4)
              ? nice(e.date)
              : MON[parse(e.date).getMonth()] + ' ' + e.date.slice(0, 4),
        label: e.n < 0 ? 'Taken off' : e.label,
        amount: e.n < 0 ? '−' + this.fmt(-e.n, x.unit) : (k.mode === 'sum' ? '+' : '') + this.fmt(e.n, x.unit),
        canRemove: e.hand ? 'visible' : 'hidden',
        aria: 'Remove entry from ' + nice(e.date),
        remove: () => this.setGoal(g.id, (q) => ({ entries: q.entries.filter((y) => y.id !== e.id) })),
      })),
      amtLabel: 'Add' + (g.unit ? ' (' + g.unit + ')' : ' amount'),
      editGoal: () => this.openForm(g),
    }
  }

  addAmt(g) {
    const raw = parseFloat(this.state.amt.replace(/[,\s$£€₹¥]/g, '').replace('−', '-'))
    if (!isFinite(raw) || !raw) {
      this.setState({ amtErr: 'Enter a number. Use a minus to take some off.' })
      return
    }
    if (this.state.amtDate < g.start) {
      this.setState({ amtErr: 'This goal starts on ' + niceY(g.start) + '. Pick a later date.' })
      return
    }
    this.setGoal(g.id, (q) => ({ entries: q.entries.concat([{ id: nid(), date: this.state.amtDate, n: raw }]) }))
    this.setState((s) => ({ amt: '', amtErr: '', amtDate: s.today }))
  }

  photo(e, fn) {
    const file = e.target.files && e.target.files[0],
      bad = () =>
        this.setState({
          photoErr: 'That photo could not be opened. Try a JPG or PNG.',
          gErr: this.state.gf ? 'That photo could not be opened. Try a JPG or PNG.' : '',
        })
    if (!file) return
    const rd = new FileReader()
    rd.onerror = bad
    rd.onload = () => {
      const im = new Image()
      im.onerror = bad
      im.onload = () => {
        const k = Math.min(1, 640 / Math.max(im.width, im.height)),
          c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(im.width * k))
        c.height = Math.max(1, Math.round(im.height * k))
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        this.setState({ photoErr: '' })
        fn(c.toDataURL('image/jpeg', 0.75))
      }
      im.src = rd.result
    }
    rd.readAsDataURL(file)
    e.target.value = ''
  }

  yearDates(y) {
    return { year: y, start: y + '-01-01', due: y + '-12-31' }
  }

  openForm(g, more) {
    const s = this.state
    this.setState({
      gErr: '',
      gSure: false,
      cal: null,
      fm: null,
      gf: g
        ? {
            ...g,
            unitOwn: !!g.unit && !unitName(g.unit),
            target: g.kind === 'books' ? g.target || s.readGoal.year : KINDS[g.kind].unit === 'wt' ? wIn(g.target) : g.target,
          }
        : {
            id: '',
            name: '',
            kind: 'hand',
            shelf: 'short',
            target: '',
            unit: '',
            base: '',
            lift: '',
            start: s.today,
            due: addDays(s.today, 90),
            photo: '',
            parent: '',
            ...more,
          },
    })
    setTimeout(() => {
      const el = document.getElementById('goalform')
      if (el) el.scrollIntoView({ block: 'nearest' })
    }, 0)
  }

  uppers(f) {
    const rank = { short: 0, year: 1, long: 2 }
    return this.state.goals.filter(
      (g) =>
        g.id !== f.id &&
        rank[g.shelf] > rank[f.shelf] &&
        g.kind !== 'books' &&
        (g.shelf !== 'year' || g.year >= Number(this.state.today.slice(0, 4))),
    )
  }

  upName(g) {
    return g.name + (g.shelf === 'year' ? ' (' + g.year + ')' : '')
  }

  menus(f) {
    const s = this.state,
      up = s.goals.find((g) => g.id === f.parent),
      text = { lift: f.lift || 'Pick a lift', up: up ? this.upName(up) : 'No', unit: f.unitOwn ? 'Custom' : unitName(f.unit) || 'Pick a unit' },
      out = {
        fmKey: (e) => {
          if (e.key === 'Escape') this.setState({ fm: null })
        },
      }
    ;[
      ['lift', 'Which lift'],
      ['up', 'Part of a bigger goal'],
      ['unit', 'Unit'],
    ].forEach(([k, label]) => {
      out['fm_' + k] = s.fm === k
      out['fmText_' + k] = text[k]
      out['fmAria_' + k] = label + ', ' + text[k]
      out['fmOpen_' + k] = () => this.setState({ fm: s.fm === k ? null : k, cal: null })
    })
    return out
  }

  setShelf(shelf, y) {
    const s = this.state,
      f = s.gf
    const dates =
        shelf === 'year'
          ? this.yearDates(y || s.yr)
          : f.shelf === shelf
            ? {}
            : { year: 0, start: f.shelf === 'year' ? s.today : f.start, due: shelf === 'short' ? addDays(s.today, 90) : '' },
      next = { ...f, shelf, ...dates }
    if (shelf !== 'year' && f.kind === 'books') next.kind = 'pages'
    if (!this.uppers(next).some((g) => g.id === next.parent)) next.parent = ''
    this.setState({ gErr: '', cal: null, gf: next })
  }

  saveGoal() {
    const s = this.state,
      f = s.gf,
      k = KINDS[f.kind],
      fail = (gErr) => this.setState({ gErr }),
      clean = (v) => String(num(String(v).replace(/[,\s]/g, '')) || '')
    const name = f.name.trim(),
      target = k.unit === 'wt' ? String(wOut(clean(f.target))) : clean(f.target),
      base = clean(f.base),
      dated = f.kind !== 'books'
    if (f.kind === 'lift' && !f.lift) return fail('Pick a lift.')
    if (!name) return fail('Give the goal a name.')
    if (f.kind !== 'steps' && !target) return fail('Enter a target.')
    if (f.kind === 'hand' && f.unitOwn && !f.unit.trim()) return fail('Type your unit, or pick one from the list.')
    if (!dated && s.goals.some((g) => g.kind === 'books' && g.year === f.year && g.id !== f.id))
      return fail('You already have a books goal for ' + f.year + '.')
    if (dated && f.due && f.due <= f.start) return fail('The end date should be after the start date.')
    if (k.base && num(base) >= num(target)) return fail('The target should be higher than where you are now.')
    const now = s.bw[s.bw.length - 1].kg,
      from = f.kind === 'weight' ? (f.id ? f.from : now) : 0
    if (f.kind === 'weight' && num(target) === from) return fail('The target is the same as your starting weight.')
    const g = {
      from: 0,
      entries: [],
      steps: [],
      ...f,
      id: f.id || nid(),
      name,
      target,
      base: k.base ? base : '',
      unit: f.kind === 'hand' ? f.unit.trim() : '',
      from,
    }
    delete g.unitOwn
    this.setState({
      goals: f.id ? s.goals.map((q) => (q.id === f.id ? g : q)) : s.goals.concat([g]),
      gf: null,
      cal: null,
      focus: g.id,
      ...(g.shelf === 'year' ? { yr: g.year } : {}),
      ...(f.kind === 'books' && f.year === Number(s.today.slice(0, 4)) ? { readGoal: { ...s.readGoal, year: String(Math.round(num(target))) } } : {}),
    })
  }

  form() {
    const s = this.state,
      f = s.gf || { kind: 'hand', name: '', target: '', unit: '', base: '', shelf: 'short', start: s.today },
      k = KINDS[f.kind],
      set = (key) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ gErr: '', gf: { ...q.gf, [key]: v } }))
      },
      put = (p) => () => this.setState((q) => ({ gErr: '', gf: { ...q.gf, ...p } }))
    const chip = (name, on, pick) => ({ name, on, cls: on ? 'chip on' : 'chip', pick }),
      lifts =
        f.kind === 'lift'
          ? [...new Set(s.tracked.concat(Object.keys(this.history()), ...s.plans.map((p) => p.cycle.flatMap((d) => d.exercises.map((e) => e.name)))))]
          : []
    return {
      fOpen: !!s.gf,
      fNew: !f.id,
      fEditing: !!f.id,
      fTitle: f.id ? 'Edit goal' : 'Add a goal',
      fGroups: GROUPS.map((q) => {
        const on = q.kinds.includes(f.kind),
          kind = q.kinds.find((x) => x !== 'books' || f.shelf === 'year')
        return { name: q.name, sub: q.sub, on, cls: on ? 'gtile on' : 'gtile', pick: () => (on ? null : put({ kind })()) }
      }),
      fMany: GROUPS.some((q) => q.kinds.length > 1 && q.kinds.includes(f.kind)),
      fKinds: GROUPS.find((q) => q.kinds.includes(f.kind))
        .kinds.filter((x) => x !== 'books' || f.shelf === 'year')
        .map((x) => chip(KINDS[x].name, f.kind === x, put({ kind: x }))),
      fHelp: k.help + (f.kind === 'pages' && f.shelf !== 'year' ? ' To count finished books, choose a year above.' : ''),
      fHint: k.hint.replace(/(\d+) kg/, (_, n) => (WU() === 'lb' ? Math.round((n * LB) / 5) * 5 + ' lb' : n + ' kg')),
      fIsLift: f.kind === 'lift',
      fLifts: lifts.map((x) =>
        chip(x, f.lift === x, () => {
          put({ lift: x })()
          this.setState({ fm: null })
        }),
      ),
      ...this.menus(f),
      fName: f.name,
      onFName: set('name'),
      fHasTarget: f.kind !== 'steps',
      fTargetLabel: 'Target' + (k.unit ? ' (' + (k.unit === 'wt' ? WU() : k.unit) + ')' : ''),
      fTarget: f.target,
      onFTarget: set('target'),
      fHasUnit: f.kind === 'hand',
      fUnit: f.unit,
      onFUnit: set('unit'),
      fOwnUnit: f.kind === 'hand' && !!f.unitOwn,
      fUnits: UNITS.map(([name, list]) => ({
        name,
        items: list.map(([u, n]) =>
          chip(n, !f.unitOwn && f.unit === u, () => {
            put({ unit: u, unitOwn: false })()
            this.setState({ fm: null })
          }),
        ),
      })).concat([
        {
          name: 'Something else',
          items: [
            chip('Custom', !!f.unitOwn, () => {
              put({ unit: f.unitOwn ? f.unit : '', unitOwn: true })()
              this.setState({ fm: null })
              setTimeout(() => {
                const el = document.getElementById('ownunit')
                if (el) el.focus({ preventScroll: true })
              }, 0)
            }),
          ],
        },
      ]),
      fHasBase: !!k.base,
      fBase: f.base,
      onFBase: set('base'),
      fHasDates: f.shelf !== 'year',
      fShelves: [
        ['Short term', 'short'],
        ...[...new Set([Number(s.today.slice(0, 4)), Number(s.today.slice(0, 4)) + 1, ...(f.shelf === 'year' ? [f.year] : [])])]
          .sort()
          .map((y) => [
            y === Number(s.today.slice(0, 4))
              ? 'Current year (' + y + ')'
              : y === Number(s.today.slice(0, 4)) + 1
                ? 'Next year (' + y + ')'
                : String(y),
            'year',
            y,
          ]),
        ['Long term', 'long'],
      ]
        .filter((x) => !(f.id && f.kind === 'books') || x[1] === 'year')
        .map(([n, x, y]) => chip(n, f.shelf === x && (!y || f.year === y), () => this.setShelf(x, y))),
      fHasUp: this.uppers(f).length > 0,
      fUppers: [{ id: '', name: 'No' }].concat(this.uppers(f)).map((g) =>
        chip(this.upName(g), (f.parent || '') === g.id, () => {
          put({ parent: g.id })()
          this.setState({ fm: null })
        }),
      ),
      fPhotoLabel: f.photo ? 'Change photo' : 'Add a photo',
      fHasPhoto: !!f.photo,
      onFPhoto: (e) => this.photo(e, (photo) => this.setState((q) => (q.gf ? { gErr: '', gf: { ...q.gf, photo } } : {}))),
      fNoPhoto: put({ photo: '' }),
      fDelete: () =>
        s.gSure ? this.setState({ goals: s.goals.filter((g) => g.id !== f.id), gf: null, focus: null }) : this.setState({ gSure: true }),
      fDeleteLabel: s.gSure ? 'Click again to delete this goal' : 'Delete goal',
      fError: s.gErr,
      fCancel: () => this.setState({ gf: null, cal: null }),
      fSave: () => this.saveGoal(),
      fSaveLabel: f.id ? 'Save changes' : 'Add goal',
      onFKey: (e) => {
        if (e.key === 'Enter') this.saveGoal()
      },
      newGoal: () => this.openForm(null),
      addShort: () => this.openForm(null),
      addYear: () => this.openForm(null, { shelf: 'year', ...this.yearDates(s.yr) }),
      addLong: () => this.openForm(null, { shelf: 'long', due: '' }),
    }
  }

  cals() {
    const s = this.state,
      c = s.cal,
      f = s.gf || {},
      val = { start: f.start, due: f.due, entry: s.amtDate },
      out = { weekdays: WD.map((l) => ({ l })), calDays: [] }
    ;[
      ['start', 'Start date'],
      ['due', 'Reach it by'],
      ['entry', 'Date'],
    ].forEach(([k, label]) => {
      const v = val[k],
        text = !v ? 'Pick a date' : k === 'entry' && v === s.today ? 'Today' : niceY(v)
      out['text_' + k] = text
      out['aria_' + k] = label + ', ' + text
      out['cal_' + k] = !!c && c.k === k
      out['open_' + k] = () => this.setState({ cal: c && c.k === k ? null : { k, m: (v || s.today).slice(0, 8) + '01' } })
    })
    if (!c) return out
    const m = parse(c.m),
      lead = wdIdx(c.m),
      len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      move = (by) => () => this.setState({ cal: { ...c, m: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) } }),
      off = (d) => (c.k === 'due' ? d <= f.start : c.k === 'entry' && d > s.today)
    const pick = (d) =>
      this.setState((q) => (c.k === 'entry' ? { amtDate: d, amtErr: '', cal: null } : { gf: { ...q.gf, [c.k]: d }, gErr: '', cal: null }))
    return {
      ...out,
      calMonth: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      calPrev: move(-1),
      calNext: move(1),
      calKey: (e) => {
        if (e.key === 'Escape') this.setState({ cal: null })
      },
      calToday: () => (off(s.today) ? this.setState({ cal: { ...c, m: s.today.slice(0, 8) + '01' } }) : pick(s.today)),
      calNote: c.k === 'due' && f.due ? plural(diff(f.start, f.due), 'day') : '',
      calDays: Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, i) => {
        const d = addDays(c.m, i - lead),
          on = d === val[c.k]
        return {
          n: parse(d).getDate(),
          on,
          off: off(d),
          aria: niceY(d),
          pick: () => pick(d),
          cls: 'pd' + (d.slice(0, 7) !== c.m.slice(0, 7) ? ' out' : '') + (d === s.today && !on ? ' now' : '') + (on ? ' sel' : ''),
        }
      }),
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} />
        <div className="pg-Goals main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px', marginBottom: '20px' }}>
            <h1 className="h1">{'Goals'}</h1>
            <button className="btn btn-main end" onClick={v.newGoal}>
              {'+ Add a goal'}
            </button>
          </header>
          {v.fOpen ? (
            <>
              <section className="glass card" id="goalform" style={{ marginBottom: 'var(--gap)' }}>
                <div className="head">
                  <h2 className="h2">{v.fTitle}</h2>
                </div>
                <div className="lab">{'When is it for?'}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '16px' }}>
                  {v.fShelves.map((m, i) => (
                    <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                      {m.name}
                    </button>
                  ))}
                </div>
                {v.fNew ? (
                  <>
                    <div className="lab">{'What kind of goal is it?'}</div>
                    <div className="gtiles">
                      {v.fGroups.map((m, i) => (
                        <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                          <b>{m.name}</b>
                          <em>{m.sub}</em>
                        </button>
                      ))}
                    </div>
                    {v.fMany ? (
                      <>
                        <div className="lab">{'What should count?'}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '8px' }}>
                          {v.fKinds.map((m, i) => (
                            <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                              {m.name}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : null}
                    <div className="muted" style={{ marginBottom: '16px' }}>
                      {v.fHelp}
                    </div>
                  </>
                ) : null}
                <div className="gform">
                  {v.fIsLift ? (
                    <>
                      <div className="dfield wide" onKeyDown={v.fmKey}>
                        <span className="lab">{'Which lift?'}</span>
                        <button className="in dbtn" aria-haspopup="true" aria-expanded={v.fm_lift} aria-label={v.fmAria_lift} onClick={v.fmOpen_lift}>
                          <span style={{ minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.fmText_lift}</span>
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
                            <path d="M6 9.5l6 6 6-6" />
                          </svg>
                        </button>
                        {v.fm_lift ? (
                          <>
                            <div className="pop plist gmenu">
                              {v.fLifts.map((m, i) => (
                                <button key={i} className="pitem" aria-pressed={m.on} onClick={m.pick}>
                                  <b>{m.name}</b>
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  <label className="wide">
                    <span className="lab">{'Goal'}</span>
                    <input className="in" type="text" placeholder={v.fHint} value={v.fName} onChange={v.onFName} onKeyDown={v.onFKey} />
                  </label>
                  {v.fHasTarget ? (
                    <>
                      <label>
                        <span className="lab">{v.fTargetLabel}</span>
                        <input className="in" type="text" inputMode="decimal" value={v.fTarget} onChange={v.onFTarget} onKeyDown={v.onFKey} />
                      </label>
                    </>
                  ) : null}
                  {v.fHasUnit ? (
                    <>
                      <div className="dfield" onKeyDown={v.fmKey}>
                        <span className="lab">{'Unit'}</span>
                        <button className="in dbtn" aria-haspopup="true" aria-expanded={v.fm_unit} aria-label={v.fmAria_unit} onClick={v.fmOpen_unit}>
                          <span style={{ minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.fmText_unit}</span>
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
                            <path d="M6 9.5l6 6 6-6" />
                          </svg>
                        </button>
                        {v.fm_unit ? (
                          <>
                            <div className="pop plist gmenu umenu">
                              {v.fUnits.map((u, i) => (
                                <div key={i} className="ugroup" role="group" aria-label={u.name}>
                                  <div className="muted">{u.name}</div>
                                  {u.items.map((m, i) => (
                                    <button key={i} className="pitem" aria-pressed={m.on} onClick={m.pick}>
                                      <b>{m.name}</b>
                                    </button>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {v.fOwnUnit ? (
                    <>
                      <label>
                        <span className="lab">{'Your unit'}</span>
                        <input
                          className="in"
                          id="ownunit"
                          type="text"
                          maxLength="16"
                          placeholder="e.g. lessons"
                          value={v.fUnit}
                          onChange={v.onFUnit}
                          onKeyDown={v.onFKey}
                        />
                      </label>
                    </>
                  ) : null}
                  {v.fHasBase ? (
                    <>
                      <label>
                        <span className="lab">{'Already at'}</span>
                        <input
                          className="in"
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={v.fBase}
                          onChange={v.onFBase}
                          onKeyDown={v.onFKey}
                        />
                      </label>
                    </>
                  ) : null}
                  {v.fHasDates ? (
                    <>
                      <div className="dfield">
                        <span className="lab">{'Start date'}</span>
                        <button
                          className="in dbtn"
                          aria-haspopup="dialog"
                          aria-expanded={v.cal_start}
                          aria-label={v.aria_start}
                          onClick={v.open_start}
                        >
                          <span>{v.text_start}</span>
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                            <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                          </svg>
                        </button>
                        {v.cal_start ? (
                          <>
                            <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                                <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                                <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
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
                                <button className="icon" aria-label="Next month" onClick={v.calNext}>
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
                              <div className="pgrid" style={{ marginBottom: '4px' }}>
                                {v.weekdays.map((w, i) => (
                                  <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                    {w.l}
                                  </span>
                                ))}
                              </div>
                              <div className="pgrid">
                                {v.calDays.map((c, i) => (
                                  <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                    {c.n}
                                  </button>
                                ))}
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  marginTop: '8px',
                                  padding: '8px 0 0 8px',
                                  borderTop: '1px solid var(--o9_3)',
                                }}
                              >
                                <span className="muted">{v.calNote}</span>
                                <button className="link end" onClick={v.calToday}>
                                  {'Today'}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                      <div className="dfield">
                        <span className="lab">{'Reach it by'}</span>
                        <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.cal_due} aria-label={v.aria_due} onClick={v.open_due}>
                          <span>{v.text_due}</span>
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                            <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                          </svg>
                        </button>
                        {v.cal_due ? (
                          <>
                            <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                                <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                                <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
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
                                <button className="icon" aria-label="Next month" onClick={v.calNext}>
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
                              <div className="pgrid" style={{ marginBottom: '4px' }}>
                                {v.weekdays.map((w, i) => (
                                  <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                    {w.l}
                                  </span>
                                ))}
                              </div>
                              <div className="pgrid">
                                {v.calDays.map((c, i) => (
                                  <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                    {c.n}
                                  </button>
                                ))}
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  marginTop: '8px',
                                  padding: '8px 0 0 8px',
                                  borderTop: '1px solid var(--o9_3)',
                                }}
                              >
                                <span className="muted">{v.calNote}</span>
                                <button className="link end" onClick={v.calToday}>
                                  {'Today'}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {v.fHasUp ? (
                    <>
                      <div className="dfield wide" onKeyDown={v.fmKey}>
                        <span className="lab">{'Part of a bigger goal'}</span>
                        <button className="in dbtn" aria-haspopup="true" aria-expanded={v.fm_up} aria-label={v.fmAria_up} onClick={v.fmOpen_up}>
                          <span style={{ minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.fmText_up}</span>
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
                            <path d="M6 9.5l6 6 6-6" />
                          </svg>
                        </button>
                        {v.fm_up ? (
                          <>
                            <div className="pop plist gmenu">
                              {v.fUppers.map((m, i) => (
                                <button key={i} className="pitem" aria-pressed={m.on} onClick={m.pick}>
                                  <b>{m.name}</b>
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '18px' }}>
                  <label className="btn pick">
                    <span>{v.fPhotoLabel}</span>
                    <input type="file" accept="image/*" onChange={v.onFPhoto} />
                  </label>
                  {v.fHasPhoto ? (
                    <>
                      <button className="link" onClick={v.fNoPhoto}>
                        {'Remove photo'}
                      </button>
                    </>
                  ) : null}
                  {v.fEditing ? (
                    <>
                      <button className="link danger" onClick={v.fDelete}>
                        {v.fDeleteLabel}
                      </button>
                    </>
                  ) : null}
                  <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                    {v.fError}
                  </span>{' '}
                  <button className="btn end" onClick={v.fCancel}>
                    {'Cancel'}
                  </button>
                  <button className="btn btn-main" onClick={v.fSave}>
                    {v.fSaveLabel}
                  </button>
                </div>
              </section>
            </>
          ) : null}
          <div className="plans">
            <section className="glass card">
              <div className="ptop">
                <div style={{ minWidth: '0' }}>
                  <h2 className="h2">{'Short term'}</h2>
                  <div className="muted">{'The next few months'}</div>
                </div>
              </div>
              {v.shortGoals.map((g, i) => (
                <button key={i} className={g.cls} aria-pressed={g.on} onClick={g.pick}>
                  <span className="gtop">
                    <span className="gn">{g.name}</span>
                    <b style={{ fontWeight: '600', fontSize: 'var(--t2)' }}>{g.pct}</b>
                  </span>
                  <span className="gbar">
                    <span className="track">
                      <span style={{ width: g.pct, background: g.color }}></span>
                    </span>
                    <span className="gmark" style={{ left: g.mark, display: g.markShow }}></span>
                  </span>
                  <span className="gsub">
                    <span>
                      <span>{g.value}</span>
                      {', '}
                      <span style={{ color: g.stColor }}>{g.status}</span>
                    </span>
                    <span style={{ whiteSpace: 'nowrap' }}>{g.week}</span>
                  </span>
                  <span className="gfor" style={{ display: g.forShow }}>
                    {g.forText}
                  </span>
                </button>
              ))}
              {v.noShort ? (
                <>
                  <div className="muted row" style={{ padding: '14px 0', fontSize: 'var(--t2)' }}>
                    {'Pick something you can finish in the next few months.'}
                  </div>
                </>
              ) : null}
              <button className="link padd" onClick={v.addShort}>
                {'+ Add a short-term goal'}
              </button>
            </section>
            <section className="glass card">
              <div className="ptop">
                <div style={{ minWidth: '0' }}>
                  <h2 className="h2">{v.yearTitle}</h2>
                  <div className="muted">{'January to December'}</div>
                </div>
                <span className="end" style={{ display: 'flex' }}>
                  <button className="icon" aria-label="Previous year" onClick={v.yearPrev}>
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
                  <button className="icon" aria-label="Next year" onClick={v.yearNext}>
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
                </span>
              </div>
              {v.yearGoals.map((g, i) => (
                <button key={i} className={g.cls} aria-pressed={g.on} onClick={g.pick}>
                  <span className="gtop">
                    <span className="gn">{g.name}</span>
                    <b style={{ fontWeight: '600', fontSize: 'var(--t2)' }}>{g.pct}</b>
                  </span>
                  <span className="gbar">
                    <span className="track">
                      <span style={{ width: g.pct, background: g.color }}></span>
                    </span>
                    <span className="gmark" style={{ left: g.mark, display: g.markShow }}></span>
                  </span>
                  <span className="gsub">
                    <span>
                      <span>{g.value}</span>
                      {', '}
                      <span style={{ color: g.stColor }}>{g.status}</span>
                    </span>
                    <span style={{ whiteSpace: 'nowrap' }}>{g.week}</span>
                  </span>
                  <span className="gfor" style={{ display: g.forShow }}>
                    {g.forText}
                  </span>
                </button>
              ))}
              {v.noYear ? (
                <>
                  <div className="muted row" style={{ padding: '14px 0', fontSize: 'var(--t2)' }}>
                    {v.yearEmpty}
                  </div>
                </>
              ) : null}
              <button className="link padd" onClick={v.addYear}>
                {'+ Add a goal for the year'}
              </button>
            </section>
            <section className="glass card">
              <div className="ptop">
                <div style={{ minWidth: '0' }}>
                  <h2 className="h2">{'Long term'}</h2>
                  <div className="muted">{v.longNote}</div>
                </div>
              </div>
              {v.longGoals.map((g, i) => (
                <button key={i} className={g.cls} aria-pressed={g.on} onClick={g.pick}>
                  <span className="gtop">
                    <span className="gn">{g.name}</span>
                    <b style={{ fontWeight: '600', fontSize: 'var(--t2)' }}>{g.pct}</b>
                  </span>
                  <span className="gbar">
                    <span className="track">
                      <span style={{ width: g.pct, background: g.color }}></span>
                    </span>
                    <span className="gmark" style={{ left: g.mark, display: g.markShow }}></span>
                  </span>
                  <span className="gsub">
                    <span>
                      <span>{g.value}</span>
                      {', '}
                      <span style={{ color: g.stColor }}>{g.status}</span>
                    </span>
                    <span style={{ whiteSpace: 'nowrap' }}>{g.week}</span>
                  </span>
                  <span className="gfor" style={{ display: g.forShow }}>
                    {g.forText}
                  </span>
                </button>
              ))}
              {v.noLong ? (
                <>
                  <div className="muted row" style={{ padding: '14px 0', fontSize: 'var(--t2)' }}>
                    {'What do you want a few years from now?'}
                  </div>
                </>
              ) : null}
              <button className="link padd" onClick={v.addLong}>
                {'+ Add a long-term goal'}
              </button>
            </section>
          </div>
          <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: '9px', margin: '0 0 18px 4px' }}>
            <i style={{ width: '2px', height: '12px', borderRadius: '2px', background: 'var(--acc)' }}></i>
            {"Where you'd be today at a steady pace"}
          </div>
          <section className="glass card" id="goaldetail" style={{ marginBottom: 'var(--gap)' }}>
            {v.noGoal ? (
              <>
                <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {'Pick or add a goal to see its progress.'}
                </div>
              </>
            ) : null}
            {v.hasGoal ? (
              <>
                <div className="head top">
                  <div style={{ minWidth: '0' }}>
                    <div className="muted">{v.dSource}</div>
                    <h2 className="h2" style={{ fontSize: 'var(--t4)', overflowWrap: 'anywhere' }}>
                      {v.dName}
                    </h2>
                  </div>
                  <button className="btn end" onClick={v.editGoal}>
                    {'Edit goal'}
                  </button>
                </div>
                {v.hasUp ? (
                  <>
                    <div style={{ fontSize: 'var(--t2)', margin: '-8px 0 14px' }}>
                      <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                        {'Helps with '}
                      </span>
                      <button className="link" style={{ padding: '0', minHeight: '0' }} onClick={v.goUp}>
                        {v.upName}
                      </button>
                    </div>
                  </>
                ) : null}
                <div className="dcols">
                  <div className="dcol">
                    {v.dHasPhoto ? (
                      <>
                        <div className="banner" role="img" aria-label={v.dName} style={{ backgroundImage: v.dPhoto }}></div>
                      </>
                    ) : null}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px' }}>
                      <span style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15' }}>{v.dValue}</span>
                      <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                        {v.dOf}
                      </span>
                      <b className="end" style={{ fontSize: 'var(--t2)', fontWeight: '600', color: v.dStColor }}>
                        {v.dStatus}
                      </b>
                    </div>
                    {v.dChart ? (
                      <>
                        <div className="chart" role="img" aria-label={v.dChartAria}>
                          <svg viewBox="0 0 600 150" preserveAspectRatio="none" fill="none">
                            <polyline
                              points={v.dPlan}
                              stroke="var(--x685f6e)"
                              strokeWidth="1.5"
                              strokeDasharray="5 6"
                              vectorEffect="non-scaling-stroke"
                            />
                            <polyline
                              points={v.dLine}
                              stroke="var(--acc)"
                              strokeWidth="2.5"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                          <i className="dot" style={{ left: v.dDotX, top: v.dDotY }}></i>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--t1)' }} className="muted">
                          <span>{v.dStart}</span>
                          <span>{v.dDue}</span>
                        </div>
                      </>
                    ) : null}
                    <div style={{ fontSize: 'var(--t2)', lineHeight: '1.5', margin: '14px 0 0' }}>{v.dTakes}</div>
                  </div>
                  <div className="dcol">
                    {v.canKids ? (
                      <>
                        <div style={{ marginBottom: '16px' }}>
                          <div className="lab" style={{ marginBottom: '8px' }}>
                            {'Smaller goals that get you there'}
                          </div>
                          {v.kids.map((q, i) => (
                            <button key={i} className="krow row" onClick={q.pick}>
                              <b>{q.name}</b>
                              <span className="muted">{q.when}</span>
                              <span>{q.pct}</span>
                            </button>
                          ))}
                          <button className="link" style={{ paddingLeft: '0' }} onClick={v.addKid}>
                            {'+ Add a smaller goal'}
                          </button>
                        </div>
                      </>
                    ) : null}
                    {v.dSteps ? (
                      <>
                        {v.steps.map((t, i) => (
                          <div key={i} className="row" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 0' }}>
                            <button className={t.tickCls} aria-label={t.aria} aria-pressed={t.done} onClick={t.toggle}>
                              <span>{'✓'}</span>
                            </button>
                            <span style={{ flex: '1', minWidth: '0', overflowWrap: 'anywhere', fontSize: 'var(--t2)', color: t.color }}>
                              {t.text}
                            </span>
                            <button className="icon" aria-label={t.removeAria} onClick={t.remove}>
                              {'✕'}
                            </button>
                          </div>
                        ))}
                        <div className="row" style={{ display: 'flex', gap: '8px', paddingTop: '14px' }}>
                          <input
                            className="in"
                            type="text"
                            aria-label="New step"
                            placeholder="Add a step"
                            value={v.newStep}
                            onChange={v.onStep}
                            onKeyDown={v.onStepKey}
                          />
                          <button className="btn" onClick={v.addStep}>
                            {'Add'}
                          </button>
                        </div>
                      </>
                    ) : null}
                    {v.dManual ? (
                      <>
                        <div
                          className="row"
                          style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr auto', gap: '8px', alignItems: 'end', paddingTop: '14px' }}
                        >
                          <label>
                            <span className="lab">{v.amtLabel}</span>
                            <input className="in" type="text" inputMode="decimal" value={v.amt} onChange={v.onAmt} onKeyDown={v.onAmtKey} />
                          </label>
                          <div className="dfield">
                            <span className="lab">{'Date'}</span>
                            <button
                              className="in dbtn"
                              aria-haspopup="dialog"
                              aria-expanded={v.cal_entry}
                              aria-label={v.aria_entry}
                              onClick={v.open_entry}
                            >
                              <span>{v.text_entry}</span>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                              >
                                <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                                <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                              </svg>
                            </button>
                            {v.cal_entry ? (
                              <>
                                <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                                    <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                                    <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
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
                                    <button className="icon" aria-label="Next month" onClick={v.calNext}>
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
                                  <div className="pgrid" style={{ marginBottom: '4px' }}>
                                    {v.weekdays.map((w, i) => (
                                      <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                        {w.l}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="pgrid">
                                    {v.calDays.map((c, i) => (
                                      <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                        {c.n}
                                      </button>
                                    ))}
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '10px',
                                      marginTop: '8px',
                                      padding: '8px 0 0 8px',
                                      borderTop: '1px solid var(--o9_3)',
                                    }}
                                  >
                                    <span className="muted">{v.calNote}</span>
                                    <button className="link end" onClick={v.calToday}>
                                      {'Today'}
                                    </button>
                                  </div>
                                </div>
                              </>
                            ) : null}
                          </div>
                          <button className="btn btn-main" onClick={v.addAmt}>
                            {'Log it'}
                          </button>
                        </div>
                        <div role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)', marginTop: '6px', minHeight: '18px' }}>
                          {v.amtErr}
                        </div>
                      </>
                    ) : null}
                    {v.hasEvents ? (
                      <>
                        <div className="bottom" style={{ paddingTop: '12px' }}>
                          <div className="lab" style={{ marginBottom: '8px' }}>
                            {'Latest progress'}
                          </div>
                          {v.events.map((e, i) => (
                            <div key={i} className="erow row">
                              <span className="muted">{e.date}</span>
                              <span style={{ minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label}</span>
                              <b style={{ fontWeight: '600', whiteSpace: 'nowrap' }}>{e.amount}</b>
                              <button className="icon" style={{ visibility: e.canRemove }} aria-label={e.aria} onClick={e.remove}>
                                {'✕'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null}
                    {v.dLinked ? (
                      <>
                        <Go
                          className="row"
                          href={v.dHref}
                          style={{ display: 'block', paddingTop: '14px', fontSize: 'var(--t1)', fontWeight: '500', color: 'var(--x2e2634)' }}
                        >
                          {v.dLinkText}
                        </Go>
                      </>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
          </section>
          <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
            <div className="head">
              <h2 className="h2">{'Places to go'}</h2>
              <span className="muted end">{v.placeCount}</span>
            </div>
            <div className="places">
              {v.places.map((p, i) => (
                <div key={i} style={{ minWidth: '0' }}>
                  <label className="photo" style={{ backgroundImage: p.bg }}>
                    <span>{p.photoLabel}</span>
                    <input type="file" accept="image/*" aria-label={p.photoAria} onChange={p.onPhoto} />
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px' }}>
                    <button className={p.tickCls} aria-label={p.aria} aria-pressed={p.been} onClick={p.toggle}>
                      <span>{'✓'}</span>
                    </button>
                    <div style={{ flex: '1', minWidth: '0', overflowWrap: 'anywhere' }}>
                      <b style={{ display: 'block', fontSize: 'var(--t2)', fontWeight: '600' }}>{p.name}</b>
                      <span className="muted">{p.sub}</span>
                    </div>
                    <button className="icon" aria-label={p.removeAria} onClick={p.remove}>
                      {'✕'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="placebar row">
              <input
                className="in"
                type="text"
                aria-label="Place"
                placeholder="Add a place"
                value={v.pName}
                onChange={v.onPName}
                onKeyDown={v.onPKey}
              />
              <input
                className="in"
                type="text"
                aria-label="When"
                placeholder="When, e.g. spring 2028"
                value={v.pWhen}
                onChange={v.onPWhen}
                onKeyDown={v.onPKey}
              />
              <button className="btn" onClick={v.addPlace}>
                {'Add'}
              </button>
            </div>
            <div role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)', marginTop: '6px' }}>
              {v.photoErr}
            </div>
          </section>
        </div>
      </>
    )
  }
}
