import { Go } from '../app/Go'
import { Account } from '../app/Account'
import { store } from '../data/store'
import {
  me,
  diff,
  addDays,
  nice,
  plural,
  num,
  wtDiff,
  niceY,
  lookWords,
  big,
  wt,
  WU,
  hm,
  wtText,
  sign,
  wIn,
  wOut,
  MACROS,
  MINERALS,
  lookPick,
  THEMES,
  isDark,
  themeNow,
  shade,
  NEUTRALS,
  litres,
  r1,
  iso,
  MON,
  WD,
  wdIdx,
  MEALS,
} from '../design/core'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Profile.css?inline'
import late from './Profile.late.css?inline'

export default class Profile extends Shared {
  static stores = { main: null, learn: 'learn', food: 'food', health: 'health', goals: null }
  constructor(props) {
    super(props)
    this.state = { ...this.common(this.fromStore()), focus: null, weeks: false, photoErr: '', sure: false, old: null, emptyNote: '' }
  }
  setMe(p) {
    store.set('me', { ...store.get('me'), ...p })
    this.setState({ meTick: Date.now(), photoErr: '' })
  }

  pageVals() {
    const s = this.state,
      m = me(),
      t = s.today,
      gym = this.workoutsOn(),
      first = this.firstDay(),
      span = Math.min(1500, diff(first, t) + 1),
      days = Array.from({ length: Math.max(span, 84) }, (_, i) => addDays(t, -i)),
      mk = days.map((d) => this.marks(d, gym)),
      any = mk.map((x) => x.some(Boolean))
    let streak = 0,
      best = 0,
      run = 0
    for (let i = any[0] ? 0 : 1; any[i]; i++) streak++
    any.forEach((x) => {
      run = x ? run + 1 : 0
      best = Math.max(best, run)
    })
    const cls = (on) => (on ? 'chip on' : 'chip'),
      sw = (on, name, flip) => ({ name, aria: 'Show ' + name + ' on Overview', on: on ? 'true' : 'false', cls: on ? 'sw on' : 'sw', flip }),
      said = ['nothing logged', 'something logged', 'goal met']
    const AREAS = [
        ['Gym', 'c-Gym', '/gym'],
        ['Books', 'c-Reading', '/books'],
        ['Learning', 'c-Learning', '/learning'],
        ['Food', 'c-Food', '/food'],
        ['Health', 'c-Health', '/health'],
      ],
      mon = this.monday(t)
    const activity = AREAS.map(([name, tone, href], k) => {
      if (!s.weeks) {
        const list = Array.from({ length: 30 }, (_, i) => 29 - i)
        return {
          name,
          tone,
          href,
          value: String(list.filter((i) => mk[i][k]).length),
          unit: 'of 30 days',
          cells: list.map((i) => ({
            title: nice(days[i]) + ': ' + said[mk[i][k]],
            h: mk[i][k] ? '100%' : '0%',
            bg: mk[i][k] === 2 ? 'var(--acc)' : 'var(--acc2)',
            ring: i ? 'none' : 'inset 0 0 0 1.5px var(--acc)',
          })),
        }
      }
      let sum = 0
      const cells = Array.from({ length: 12 }, (_, w) => {
        const from = addDays(mon, (w - 11) * 7)
        let n = 0
        for (let j = 0; j < 7; j++) {
          const i = diff(addDays(from, j), t)
          if (i >= 0 && mk[i] && mk[i][k]) n++
        }
        sum += n
        return {
          title: 'Week of ' + nice(from) + ': ' + plural(n, 'day'),
          h: (n / 7) * 100 + '%',
          bg: 'var(--acc)',
          ring: w === 11 ? 'inset 0 0 0 1.5px var(--acc)' : 'none',
        }
      })
      return { name, tone, href, value: String(sum), unit: sum === 1 ? 'day' : 'days', cells }
    })
    const G = Object.values(gym),
      lifted = G.reduce((a, x) => a + x.kg, 0),
      wo = G.reduce((a, x) => a + (x.n || 0), 0),
      cardio = Object.keys(s.cardio)
        .filter((d) => d <= t)
        .flatMap((d) => s.cardio[d].filter((c) => c.done)),
      cMin = cardio.reduce((a, c) => a + (num(c.min) || 0), 0)
    const pages = s.sessions.reduce((a, x) => a + this.pagesOf(x), 0),
      done = s.books.filter((b) => b.status === 'done').length,
      mins = s.learn.studied.reduce((a, x) => a + x.min, 0)
    const prot = days.map((d) => this.foodOn(s.food, d, s.log.protein).eaten[1]).filter((v) => v > 0),
      b0 = s.bw[0],
      b1 = s.bw[s.bw.length - 1],
      ch = wtDiff(b1.kg, b0.kg),
      goals = s.goals.map((g) => this.info(g)),
      hit = goals.filter((x) => x.reached).length
    const setFood = (i) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ food: { ...q.food, aims: q.food.aims.map((x, j) => (j === i ? v : x)) } }))
      },
      setH = (k, f) => (e) => {
        const v = f(e.target.value)
        this.setState((q) => ({ health: { ...q.health, [k]: v } }))
      }
    const flip = (k) => () => this.setMe({ hide: m.hide.includes(k) ? m.hide.filter((x) => x !== k) : m.hide.concat([k]) }),
      words = m.name.trim().split(/\s+/).filter(Boolean)
    return {
      ...this.statVals(gym),
      initials: words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() : '+',
      myName: m.name,
      onMyName: (e) => this.setMe({ name: e.target.value }),
      photoLabel: m.photo ? 'Change photo' : 'Add a photo',
      onPhoto: (e) => this.pickPhoto(e),
      noPhoto: () => this.setMe({ photo: '' }),
      photoErr: s.photoErr,
      sinceText: 'First entry ' + niceY(first),
      streak: String(streak),
      streakUnit: streak === 1 ? 'day' : 'days',
      best: String(best),
      activeDays: String(any.filter(Boolean).length),
      isDays: !s.weeks,
      isWeeks: s.weeks,
      dayCls: cls(!s.weeks),
      weekCls: cls(s.weeks),
      goDays: () => this.setState({ weeks: false }),
      goWeeks: () => this.setState({ weeks: true }),
      activity,
      cellsCls: s.weeks ? 'acells wk' : 'acells',
      fromText: s.weeks ? 'Week of ' + nice(addDays(mon, -77)) : nice(days[29]),
      toText: s.weeks ? 'This week' : 'Today',
      keyText: s.weeks
        ? 'The fuller the bar, the more days you logged that week.'
        : lookWords()[0] + ' means you met that day’s goal, ' + lookWords()[1] + ' means you logged something.',
      totals: [
        { name: 'Workouts', tone: 'c-Gym', href: '/gym', value: big(wo), sub: big(wt(lifted)) + ' ' + WU() + ' lifted, ' + hm(cMin) + ' of cardio' },
        { name: 'Pages read', tone: 'c-Reading', href: '/books', value: big(pages), sub: plural(done, 'book') + ' finished on your shelf' },
        {
          name: 'Time studied',
          tone: 'c-Learning',
          href: '/learning',
          value: hm(mins),
          sub:
            plural(s.learn.tickets.filter((k) => k.status === 'done').length, 'ticket') +
            ' completed in ' +
            plural(s.learn.studied.length, 'session'),
        },
        {
          name: 'Protein a day',
          tone: 'c-Food',
          href: '/food',
          value: prot.length ? Math.round(prot.reduce((a, x) => a + x, 0) / prot.length) + ' g' : '–',
          sub: 'Average over ' + plural(prot.length, 'day') + ' logged',
        },
        {
          name: 'Body weight',
          tone: 'c-Health',
          href: '/health',
          value: wtText(b1.kg),
          sub: s.bw.length < 2 ? 'Weighed on ' + nice(b1.date) : (ch ? sign(ch, ' ' + WU()) : 'No change') + ' since ' + nice(b0.date),
        },
        {
          name: 'Goals reached',
          tone: 'c-Goals',
          href: '/goals',
          value: goals.length ? hit + ' of ' + goals.length : '0',
          sub: goals.length ? plural(goals.filter((x) => !x.reached && !x.wait).length, 'goal') + ' in progress' : 'No goals yet',
        },
      ],
      aims: [
        { name: 'Calories to burn', tone: 'c-Gym', unit: 'kcal', v: s.burnDay, on: (e) => this.setState({ burnDay: e.target.value }) },
        {
          name: 'Reading',
          tone: 'c-Reading',
          unit: 'pages',
          v: s.readGoal.day,
          on: (e) => {
            const day = e.target.value
            this.setState((q) => ({ readGoal: { ...q.readGoal, day } }))
          },
        },
        {
          name: 'Studying',
          tone: 'c-Learning',
          unit: 'minutes',
          v: s.learn.learnGoal,
          on: (e) => {
            const learnGoal = e.target.value
            this.setState((q) => ({ learn: { ...q.learn, learnGoal } }))
          },
        },
        { name: 'Calories to eat', tone: 'c-Food', unit: 'kcal', v: s.food.aims[0], on: setFood(0) },
        { name: 'Protein', tone: 'c-Food', unit: 'grams', v: s.food.aims[1], on: setFood(1) },
        { name: 'Water', tone: 'c-Health', unit: 'litres', v: this.waterGoal(), on: setH('waterL', (v) => v) },
        { name: 'Goal weight', tone: 'c-Health', unit: WU(), v: wIn(s.health.aimKg), on: setH('aimKg', wOut) },
      ],
      moreOpen: !!s.more,
      moreLabel: s.more ? 'Hide carbs, fat and minerals' : 'Carbs, fat and minerals',
      toggleMore: () => this.setState({ more: !s.more }),
      moreAims: MACROS.concat(MINERALS)
        .map(([name, unit], i) => ({ name, unit, v: s.food.aims[i], on: setFood(i) }))
        .slice(2),
      looks: [
        ['Light', 'light'],
        ['Dark', 'dark'],
        ['Match device', 'auto'],
      ].map(([name, k]) => ({ name, on: lookPick() === k, cls: cls(lookPick() === k), pick: () => this.setLook({ theme: k }) })),
      themes: THEMES.map((t) => {
        const d = isDark() ? 1 : 0,
          on = themeNow() === t,
          tone = (k) => shade(NEUTRALS.find((q) => q[0] === k)[1][d], t)
        return {
          name: t.name,
          on,
          cls: on ? 'theme on' : 'theme',
          page: tone('e8e5eb'),
          card: tone('fefdff'),
          acc: t.c[d][0],
          acc2: t.c[d][1],
          mid: t.c[d][2],
          pick: () => this.setLook({ palette: t.id }),
        }
      }),
      isKg: WU() === 'kg',
      isLb: WU() === 'lb',
      kgCls: cls(WU() === 'kg'),
      lbCls: cls(WU() === 'lb'),
      useKg: () => this.setMe({ unit: 'kg' }),
      useLb: () => this.setMe({ unit: 'lb' }),
      weekly: sw(m.weekly, 'weekly', () => this.setMe({ weekly: !m.weekly })),
      parts: [
        ['meal', 'Meals'],
        ['tasks', 'Tasks'],
        ['week', 'This week'],
        ['goals', 'Goals'],
      ].map(([k, n]) => sw(!m.hide.includes(k), n, flip(k))),
      sure: s.sure,
      emptyLabel: s.sure ? 'Yes, clear everything' : 'Clear and start empty',
      startEmpty: () => this.startEmpty(),
      keepAll: () => this.setState({ sure: false }),
      canUndo: !!s.old,
      undoEmpty: () => this.setState({ ...s.old, old: null, emptyNote: 'Everything is back.' }),
      emptyNote: s.emptyNote,
    }
  }

  // a square from the middle of the picture, small enough to keep
  pickPhoto(e) {
    const file = e.target.files && e.target.files[0],
      bad = () => this.setState({ photoErr: 'That photo could not be opened. Try a JPG or PNG.' })
    if (!file) return
    const rd = new FileReader()
    rd.onerror = bad
    rd.onload = () => {
      const im = new Image()
      im.onerror = bad
      im.onload = () => {
        const n = Math.min(im.width, im.height),
          c = document.createElement('canvas')
        c.width = c.height = 320
        c.getContext('2d').drawImage(im, (im.width - n) / 2, (im.height - n) / 2, n, n, 0, 0, 320, 320)
        this.setMe({ photo: c.toDataURL('image/jpeg', 0.82) })
      }
      im.src = rd.result
    }
    rd.readAsDataURL(file)
    e.target.value = ''
  }

  workoutsOn() {
    const s = this.state,
      out = {}
    Object.keys(s.data).forEach((key) => {
      const [id, d] = key.split('|'),
        p = s.plans.find((q) => q.id === id)
      if (!p || d < p.start || d > this.end(p) || d > s.today) return
      const x = this.dayFor(p, d),
        r = this.rec(p, d),
        o = out[d] || (out[d] = { full: false, kg: 0 })
      if (this.isDone(x, r)) {
        o.full = true
        o.n = (o.n || 0) + 1
      }
      x.exercises.forEach((e) => {
        if ((r.done || {})[e.id]) o.kg += (num((r.kg || {})[e.id]) || 0) * (num(e.sets) || 0) * (num(e.reps) || 0)
      })
    })
    return out
  }

  // 0 nothing logged, 1 something, 2 the day's goal was met
  marks(d, gym) {
    const s = this.state,
      b = this.burned(d),
      kcal = b.lift + b.cardio,
      pages = this.pagesOn(d),
      min = this.studiedOn(s.learn.studied, d),
      eat = this.foodOn(s.food, d, s.log.protein).eaten,
      water = s.log.water[d] || 0,
      lvl = (any, met) => (met && any ? 2 : any ? 1 : 0),
      over = (v, g) => !!num(g) && v >= num(g)
    return [
      lvl(kcal > 0, (gym[d] && gym[d].full) || over(kcal, s.burnDay)),
      lvl(
        s.sessions.some((x) => x.date === d),
        over(pages, s.readGoal.day),
      ),
      lvl(
        s.learn.studied.some((x) => x.date === d),
        over(min, s.learn.learnGoal),
      ),
      lvl(eat[0] > 0 || eat[1] > 0, over(eat[1], s.food.aims[1])),
      lvl(water > 0 || (s.log.took[d] || []).length > 0, water >= this.waterAim()),
    ]
  }

  firstDay() {
    const s = this.state,
      all = []
    Object.keys(s.data).forEach((k) => {
      if (Object.values(s.data[k].done || {}).some(Boolean)) all.push(k.split('|')[1])
    })
    Object.keys(s.cardio).forEach((d) => {
      if (s.cardio[d].some((c) => c.done)) all.push(d)
    })
    s.sessions.concat(s.learn.studied, s.bw).forEach((x) => all.push(x.date))
    ;['water', 'protein', 'took'].forEach((k) => Object.keys(s.log[k]).forEach((d) => all.push(d)))
    Object.keys(s.food.days).forEach((d) => all.push(d))
    return all.filter((d) => d <= s.today).sort()[0] || s.today
  }

  startEmpty() {
    const s = this.state
    if (!s.sure) return this.setState({ sure: true, emptyNote: '' })
    const old = {}
    ;[
      'plans',
      'active',
      'data',
      'cardio',
      'books',
      'sessions',
      'readBook',
      'readGoal',
      'tracked',
      'manual',
      'skipped',
      'tasks',
      'log',
      'bw',
      'learn',
      'food',
      'health',
      'goals',
      'places',
    ].forEach((k) => {
      old[k] = s[k]
    })
    this.setState({
      old,
      sure: false,
      emptyNote: 'Everything is cleared. You can undo this until you leave the page.',
      plans: [],
      active: '',
      data: {},
      cardio: {},
      books: [],
      sessions: [],
      readBook: '',
      readGoal: { ...s.readGoal, before: 0 },
      tracked: [],
      manual: {},
      skipped: '',
      tasks: [],
      log: { pages: {}, water: {}, protein: {}, took: {} },
      bw: s.bw.slice(-1),
      learn: { ...s.learn, topics: [], tickets: [], studied: [], timer: null, sprints: [], targets: [], busy: [], off: {} },
      food: { ...s.food, days: {}, base: {}, saved: [] },
      health: { ...s.health, supps: [] },
      goals: [],
      places: [],
    })
  }

  // one recipe per graph: v(day) is the amount on that day. mode: 'day' averages every day, 'logged' only days with an entry, 'sum' adds up, 'line' is a reading
  anMetricsOf(area) {
    const s = this.state,
      kg = (v) => big(v) + ' ' + WU(),
      g = this._gymDays,
      food = (i) => (d) => this.foodOn(s.food, d, s.log.protein).eaten[i]
    return {
      Gym: [
        {
          id: 'burn',
          name: 'Calories burned',
          mode: 'day',
          goal: num(s.burnDay),
          unit: 'kcal',
          v: (d) => {
            const b = this.burned(d)
            return b.lift + b.cardio
          },
        },
        { id: 'lift', name: 'Weight lifted', mode: 'sum', unit: WU(), f: kg, v: (d) => (g[d] ? wt(g[d].kg) : 0) },
        { id: 'cardio', name: 'Cardio time', mode: 'sum', unit: '', f: hm, v: (d) => this.burned(d).min },
      ],
      Books: [{ id: 'pages', name: 'Pages read', mode: 'day', goal: num(s.readGoal.day), unit: 'pages', v: (d) => this.pagesOn(d) }],
      Learning: [
        {
          id: 'min',
          name: 'Time studied',
          mode: 'day',
          goal: num(s.learn.learnGoal),
          unit: 'min',
          f: hm,
          v: (d) => this.studiedOn(s.learn.studied, d),
        },
      ],
      Food: [
        { id: 'protein', name: 'Protein', mode: 'logged', goal: num(s.food.aims[1]), unit: 'g', v: food(1) },
        { id: 'kcal', name: 'Calories eaten', mode: 'logged', near: true, goal: num(s.food.aims[0]), unit: 'kcal', v: food(0) },
      ],
      Health: [
        {
          id: 'water',
          name: 'Water',
          mode: 'logged',
          goal: num(this.waterGoal()),
          unit: 'litres',
          f: (v) => Math.round(v * 100) / 100 + ' litres',
          v: (d) => litres(s.log.water[d] || 0),
        },
        {
          id: 'weight',
          name: 'Body weight',
          mode: 'line',
          goal: num(s.health.aimKg) ? wt(num(s.health.aimKg)) : null,
          unit: WU(),
          f: (v) => r1(v) + ' ' + WU(),
          v: (d) => {
            const b = s.bw.find((x) => x.date === d)
            return b ? wt(b.kg) : 0
          },
        },
      ],
    }[area]
  }

  statVals(gym) {
    this._gymDays = gym
    const s = this.state,
      t = s.today,
      area = s.anArea || 'Gym',
      list = this.anMetricsOf(area),
      m = list.find((x) => x.id === s.anMetric) || list[0],
      R = s.anRange || '30',
      memo = {},
      val = (d) => memo[d] ?? (memo[d] = m.v(d) || 0),
      fmt = m.f || ((v) => big(v) + ' ' + m.unit),
      cls = (on) => (on ? 'chip on' : 'chip')
    const mon = this.monday(t),
      month = (k) => {
        const d = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1 + k, 1)
        return iso(d)
      }
    const slots =
      R === '12w'
        ? Array.from({ length: 12 }, (_, i) => {
            const a = addDays(mon, (i - 11) * 7)
            return { a, b: addDays(a, 6), name: 'Week of ' + nice(a), label: i % 3 === 2 ? nice(a) : '' }
          })
        : R === '12m'
          ? Array.from({ length: 12 }, (_, i) => {
              const a = month(i - 11)
              return {
                a,
                b: addDays(month(i - 10), -1),
                name: MON[Number(a.slice(5, 7)) - 1] + ' ' + a.slice(0, 4),
                label: MON[Number(a.slice(5, 7)) - 1],
              }
            })
          : Array.from({ length: Number(R) }, (_, i) => {
              const n = Number(R),
                a = addDays(t, i - n + 1),
                wd = WD[wdIdx(a)]
              return {
                a,
                b: a,
                name: i === n - 1 ? 'Today' : wd + ' ' + nice(a),
                label: n === 7 ? wd : i === n - 1 ? 'Today' : i % 7 === 0 && i < n - 3 ? nice(a) : '',
              }
            })
    const from = slots[0].a,
      span = diff(from, t) + 1,
      all = Array.from({ length: span * 2 }, (_, i) => addDays(t, i - span * 2 + 1)),
      first = all.find((d) => val(d) > 0) || t,
      daily = R === '7' || R === '30'
    // today is still open, so it is left out of averages when there are other days to use
    const calc = (a, b) => {
      let ds = all.filter((d) => d >= a && d <= b && d <= t && (m.mode === 'logged' || m.mode === 'line' ? val(d) > 0 : d >= first))
      if (!ds.length) return 0
      if (m.mode === 'line') return val(ds[ds.length - 1])
      const sum = (q) => q.reduce((x, d) => x + val(d), 0)
      if (m.mode === 'sum') return sum(ds)
      if (ds.length > 1) ds = ds.filter((d) => d !== t)
      return sum(ds) / ds.length
    }
    const inR = all.filter((d) => d >= from),
      logged = inR.filter((d) => val(d) > 0),
      vals = slots.map((x) => (daily ? val(x.a) : calc(x.a, x.b))),
      line = m.mode === 'line',
      good = (v) => !!v && (!m.goal || (m.near ? Math.abs(v - m.goal) <= m.goal * 0.1 : v >= m.goal)),
      seen = vals.filter((v) => v > 0)
    let lo = 0,
      hi = Math.max(m.goal || 0, ...vals, 0.001) * 1.12
    if (line && seen.length) {
      const q = seen.concat(m.goal || []),
        pad = Math.max(1, (Math.max(...q) - Math.min(...q)) * 0.18)
      lo = Math.min(...q) - pad
      hi = Math.max(...q) + pad
    }
    const y = (v) => Math.max(0, ((v - lo) / (hi - lo)) * 100),
      pts = vals
        .map((v, i) => (v ? ((i + 0.5) / vals.length) * 100 + ',' + (100 - y(v)) : ''))
        .filter(Boolean)
        .join(' '),
      at = s.anAt != null && slots[s.anAt] ? s.anAt : -1,
      per = m.mode === 'sum' || line || daily ? '' : ' a day',
      tip = (i) =>
        slots[i].name +
        ': ' +
        (vals[i]
          ? fmt(m.mode === 'sum' || line ? vals[i] : daily ? vals[i] : r1(m.unit === 'min' || m.unit === 'kcal' ? Math.round(vals[i]) : vals[i])) +
            per
          : 'nothing logged')
    const show = (v) => fmt(m.unit === 'litres' ? v : line ? v : Math.round(v)),
      now = calc(from, t),
      was = first <= addDays(from, -span + 1) && !line ? calc(addDays(from, -span), addDays(from, -1)) : 0,
      pct = was ? Math.round((now / was - 1) * 100) : 0,
      wVals = logged.map(val),
      chg = line && wVals.length > 1 ? r1(wVals[wVals.length - 1] - wVals[0]) : null
    const words = { 7: '7 days', 30: '30 days', '12w': '12 weeks', '12m': '12 months' }[R]
    // the weekday that stands out, once there is more than a week to compare
    const wk = WD.map((_, i) => {
        const ds = inR.filter((d) => wdIdx(d) === i && d !== t && (m.mode === 'logged' ? val(d) > 0 : d >= first))
        return ds.length ? ds.reduce((x, d) => x + val(d), 0) / ds.length : 0
      }),
      top = wk.indexOf(Math.max(...wk)),
      LONG = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays']
    const read =
      at >= 0
        ? tip(at) + '.'
        : line || logged.length < 5 || inR.filter((d) => d >= first).length < 10
          ? 'Click the graph to see the numbers.'
          : m.near
            ? 'You eat the most on ' + LONG[top] + ', about ' + show(wk[top]) + '.'
            : 'Your best days are ' + LONG[top] + ', about ' + show(wk[top]) + '.'
    return {
      anTabs: ['Gym', 'Books', 'Learning', 'Food', 'Health'].map((name) => ({
        name,
        on: name === area,
        cls: cls(name === area),
        pick: () => this.setState({ anArea: name, anMetric: '', anAt: null }),
      })),
      anMany: list.length > 1,
      anMetric: m.id,
      anMetrics: list.map(({ id, name }) => ({ id, name })),
      onAnMetric: (e) => this.setState({ anMetric: e.target.value, anAt: null }),
      anRange: R,
      anRanges: [
        ['7', 'Last 7 days'],
        ['30', 'Last 30 days'],
        ['12w', 'Last 12 weeks'],
        ['12m', 'Last 12 months'],
      ].map(([id, name]) => ({ id, name })),
      onAnRange: (e) => this.setState({ anRange: e.target.value, anAt: null }),
      anBig: logged.length ? show(now) : '–',
      anUnit: !logged.length
        ? ''
        : line
          ? 'latest weight'
          : m.mode === 'sum'
            ? 'in the last ' + words
            : m.mode === 'logged'
              ? 'a day, on days you logged'
              : 'a day on average',
      anVs: line
        ? chg === null
          ? ''
          : chg
            ? sign(chg, ' ' + WU()) + ' in this time'
            : 'No change in this time'
        : was
          ? pct
            ? (pct > 0 ? 'Up ' : 'Down ') + Math.abs(pct) + '% on the ' + words + ' before'
            : 'Same as the ' + words + ' before'
          : '',
      anHas: logged.length > 0,
      anNone: !logged.length,
      anName: area,
      anHref: { Gym: 'Gym', Books: 'Reading', Learning: 'Planner', Food: 'Food', Health: 'Health' }[area] + '.dc.html',
      anAria: m.name + ', last ' + words + (m.goal ? ', goal ' + fmt(m.goal) : ''),
      anGoalOn: !!m.goal,
      anGoal: 'Goal ' + fmt(m.goal || 0),
      anGoalAt: y(m.goal || 0) + '%',
      anIsLine: line && seen.length > 1,
      anPts: pts,
      anRead: logged.length ? read : '',
      anKeyTwo: !line,
      anKeyOn: !!m.goal && logged.length > 0,
      anKeyGood: line ? 'Weight' : m.near ? 'Within 10% of goal' : 'Goal met',
      anKeyLow: m.near ? 'Further away' : 'Below goal',
      anBars: vals.map((v, i) => ({
        label: slots[i].label,
        tip: tip(i),
        h: v && !line ? Math.max(2, y(v)) + '%' : '0%',
        dot: y(v) + '%',
        bg: good(v) ? 'var(--acc)' : 'var(--acc2)',
        cls: 'anb' + (line ? ' pt' : '') + (v ? '' : ' no') + (i === at ? ' on' : ''),
        pick: () => this.setState({ anAt: i === at ? null : i }),
      })),
      ...this.statMore(area, inR, from, t),
    }
  }

  statMore(area, days, from, t) {
    const s = this.state,
      inn = (d) => d >= from && d <= t,
      bars = (o, f) => {
        const e = Object.entries(o)
            .filter((x) => x[1] > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5),
          top = e.length ? e[0][1] : 1
        return e.map(([name, v]) => ({ name, text: f(v), bar: true, w: (v / top) * 100 + '%' }))
      },
      done = (anListName, anList, anListEmpty, facts) => ({
        anListName,
        anList,
        anListNone: !anList.length,
        anListEmpty,
        anFacts: facts.map(([value, name]) => ({ value: String(value), name: value === 1 ? name.replace(/^(day|workout|ticket)s/, '$1') : name })),
      })
    const metOf = (id) => {
      const q = this.anMetricsOf(area).find((x) => x.id === id)
      return q.goal
        ? days.filter((d) => {
            const v = q.v(d)
            return v && (q.near ? Math.abs(v - q.goal) <= q.goal * 0.1 : v >= q.goal)
          }).length
        : 0
    }
    if (area === 'Gym') {
      const g = this._gymDays,
        on = days.filter((d) => g[d]),
        h = this.history(),
        lifts = Object.keys(h)
          .map((name) => {
            const k = Object.keys(h[name])
                .filter((d) => d <= t)
                .sort(),
              now = k.filter(inn),
              old = k.filter((d) => d < from)
            if (!now.length) return null
            const best = Math.max(...now.map((d) => h[name][d])),
              base = old.length ? Math.max(...old.map((d) => h[name][d])) : h[name][now[0]]
            return { name, n: now.length, best, up: wtDiff(best, base) }
          })
          .filter(Boolean)
          .sort((a, b) => b.n - a.n || b.best - a.best)
          .slice(0, 5)
      return done(
        'Best lifts',
        lifts.map((x) => ({ name: x.name, text: wtText(x.best) + (x.up > 0 ? ', up ' + x.up : ''), bar: false, w: '0%' })),
        'Tick an exercise with a weight and your best lifts show here.',
        [
          [on.reduce((a, d) => a + (g[d].n || 0), 0), 'workouts finished'],
          [big(wt(on.reduce((a, d) => a + g[d].kg, 0))) + ' ' + WU(), 'lifted in total'],
          [hm(days.reduce((a, d) => a + this.burned(d).min, 0)), 'of cardio'],
          [metOf('burn'), 'days you met your calorie goal'],
        ],
      )
    }
    if (area === 'Books') {
      const o = {},
        ss = s.sessions.filter((x) => inn(x.date))
      ss.forEach((x) => {
        const b = s.books.find((q) => q.id === x.book),
          n = b ? b.title : 'Other'
        o[n] = (o[n] || 0) + this.pagesOf(x)
      })
      const read = new Set(ss.map((x) => x.date)).size
      return done(
        'Pages by book',
        bars(o, (v) => plural(v, 'page')),
        'Log some pages and your books show here.',
        [
          [big(Object.values(o).reduce((a, x) => a + x, 0)), 'pages in total'],
          [read, 'days you read'],
          [metOf('pages'), 'days you met your page goal'],
          [this.booksThisYear() + (num(s.readGoal.year) ? ' of ' + s.readGoal.year : ''), 'books finished this year'],
        ],
      )
    }
    if (area === 'Learning') {
      const o = {},
        ss = s.learn.studied.filter((x) => inn(x.date)),
        sum = ss.reduce((a, x) => a + x.min, 0)
      ss.forEach((x) => {
        const q = s.learn.topics.find((y) => y.id === x.topic),
          n = q ? q.title : 'Other'
        o[n] = (o[n] || 0) + x.min
      })
      const fin = s.learn.tickets.filter((k) => {
        const l = (k.log || []).filter((q) => q.to === 'done').pop()
        return k.status === 'done' && l && inn(iso(new Date(l.at)))
      }).length
      return done('Time by topic', bars(o, hm), 'Log a study session and your topics show here.', [
        [hm(sum), 'studied in total'],
        [ss.length ? hm(Math.round(sum / ss.length)) : '–', 'in a usual session'],
        [fin, 'tickets completed'],
        [metOf('min'), 'days you met your study goal'],
      ])
    }
    if (area === 'Food') {
      const logged = days.filter((d) => {
          const e = this.foodOn(s.food, d, s.log.protein).eaten
          return e[0] > 0 || e[1] > 0
        }),
        use = logged.length > 1 ? logged.filter((d) => d !== t) : logged,
        avg = MACROS.map((_, i) => (use.length ? use.reduce((a, d) => a + this.foodOn(s.food, d, s.log.protein).eaten[i], 0) / use.length : 0)),
        meal = {}
      use.forEach((d) => {
        const f = this.dayFood(s.food, d)
        MEALS.forEach(([k, n]) => {
          meal[n] = (meal[n] || 0) + this.addUp(f[k].filter((x) => x.e))[0]
        })
      })
      const big1 = Object.entries(meal).sort((a, b) => b[1] - a[1])[0]
      return done(
        'Daily average against your goals',
        use.length
          ? MACROS.map(([name, unit], i) => {
              const a = num(s.food.aims[i])
              return {
                name,
                text: big(avg[i]) + (a ? ' of ' + big(a) : '') + ' ' + unit,
                bar: !!a,
                w: a ? Math.min(100, (avg[i] / a) * 100) + '%' : '0%',
              }
            })
          : [],
        'Log a meal and your averages show here.',
        [
          [logged.length, 'days with food logged'],
          [metOf('protein'), 'days you met your protein goal'],
          [metOf('kcal'), 'days within 10% of your calorie goal'],
          [big1 && big1[1] ? big1[0] : '–', 'is your biggest meal'],
        ],
      )
    }
    let due = 0,
      took = 0
    const list = s.health.supps
        .map((x) => {
          const d = days.filter((q) => x.since <= q && x.days.includes(wdIdx(q)) && (q !== t || this.hasTaken(x.name, q))),
            k = d.filter((q) => this.hasTaken(x.name, q)).length
          due += d.length
          took += k
          return { name: x.name, text: k + ' of ' + plural(d.length, 'day'), bar: true, w: d.length ? (k / d.length) * 100 + '%' : '0%', n: d.length }
        })
        .filter((x) => x.n)
        .slice(0, 6),
      last = s.bw[s.bw.length - 1],
      aim = num(s.health.aimKg),
      gap = aim ? Math.abs(wtDiff(last.kg, aim)) : 0
    return done('Supplements taken', list, 'Add a supplement in Health and it shows here.', [
      [metOf('water'), 'days you met your water goal'],
      [due ? Math.round((took / due) * 100) + '%' : '–', 'of supplements taken'],
      [wtText(last.kg), 'weighed on ' + nice(last.date)],
      [
        aim ? (gap ? gap + ' ' + WU() : 'Reached') : '–',
        aim ? (gap ? 'from your goal of ' + wtText(aim) : 'your goal weight') : 'no goal weight set',
      ],
    ])
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} late={late} />
        <div className="pg-Profile main">
          <header>
            <h1 className="h1">{'Profile'}</h1>
          </header>
          <section className="glass card who">
            <label className="face" style={{ backgroundImage: v.mePhoto }}>
              {v.meNone ? (
                <>
                  <b>{v.initials}</b>
                </>
              ) : null}
              <input type="file" accept="image/*" aria-label={v.photoLabel} onChange={v.onPhoto} />
            </label>
            <div className="whoname">
              <input
                className="nm"
                type="text"
                maxLength="40"
                aria-label="Your name"
                placeholder="Add your name"
                value={v.myName}
                onChange={v.onMyName}
              />
              <div className="muted">{v.sinceText}</div>
              <div className="whobtns">
                <label className="btn filebtn">
                  <span>{v.photoLabel}</span>
                  <input type="file" accept="image/*" aria-label={v.photoLabel} onChange={v.onPhoto} />
                </label>
                {v.meHas ? (
                  <>
                    <button className="link" onClick={v.noPhoto}>
                      {'Remove photo'}
                    </button>
                  </>
                ) : null}
              </div>
              <div className="err" role="alert">
                {v.photoErr}
              </div>
            </div>
            <div className="facts">
              <div>
                <b>{v.streak}</b>
                <span className="muted">
                  <span>{v.streakUnit}</span>
                  {' in a row'}
                </span>
              </div>
              <div>
                <b>{v.best}</b>
                <span className="muted">{'longest run of days'}</span>
              </div>
              <div>
                <b>{v.activeDays}</b>
                <span className="muted">{'days with something logged'}</span>
              </div>
            </div>
          </section>
          <section className="glass card anacard" style={{ marginBottom: 'var(--gap)' }}>
            <div className="head">
              <h2 className="h2">{'Analytics'}</h2>
              <div className="end anpick">
                {v.anMany ? (
                  <>
                    <select className="in" aria-label="What to show" value={v.anMetric} onChange={v.onAnMetric}>
                      {v.anMetrics.map((o, i) => (
                        <option key={i} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  </>
                ) : null}
                <select className="in" aria-label="Time range" value={v.anRange} onChange={v.onAnRange}>
                  {v.anRanges.map((o, i) => (
                    <option key={i} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="seg antabs" role="group" aria-label="Activity">
              {v.anTabs.map((m, i) => (
                <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                  {m.name}
                </button>
              ))}
            </div>
            <div className="angrid">
              <div className="anmain">
                <div className="anhead">
                  <b>{v.anBig}</b>
                  <span>{v.anUnit}</span>
                  <em>{v.anVs}</em>
                </div>
                {v.anHas ? (
                  <>
                    <div className="anplot" role="group" aria-label={v.anAria}>
                      {v.anGoalOn ? (
                        <>
                          <div className="angoal" style={{ bottom: v.anGoalAt }}></div>
                        </>
                      ) : null}
                      {v.anIsLine ? (
                        <>
                          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            <polyline
                              points={v.anPts}
                              fill="none"
                              stroke="var(--acc)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </>
                      ) : null}
                      {v.anBars.map((b, i) => (
                        <button key={i} className={b.cls} title={b.tip} aria-label={b.tip} onClick={b.pick}>
                          <u style={{ height: b.h, background: b.bg }}></u>
                          <s style={{ bottom: b.dot }}></s>
                        </button>
                      ))}
                    </div>
                    <div className="anaxis" aria-hidden="true">
                      {v.anBars.map((b, i) => (
                        <span key={i}>
                          <i>{b.label}</i>
                        </span>
                      ))}
                    </div>
                  </>
                ) : null}
                {v.anNone ? (
                  <>
                    <div className="panel anempty">
                      <b>{'Nothing logged in this time'}</b>
                      <Go className="link" href={v.anHref}>
                        {'Open '}
                        <span>{v.anName}</span>
                      </Go>
                    </div>
                  </>
                ) : null}
                <div className="anfoot">
                  <div className="muted anread" role="status">
                    {v.anRead}
                  </div>
                  {v.anKeyOn ? (
                    <>
                      <div className="ankey muted">
                        <span className="kg">{v.anKeyGood}</span>
                        {v.anKeyTwo ? (
                          <>
                            <span className="kl">{v.anKeyLow}</span>
                          </>
                        ) : null}
                        <span className="kd">{v.anGoal}</span>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
              <div className="anside">
                <h3>{v.anListName}</h3>
                {v.anList.map((r, i) => (
                  <div key={i} className="anrow">
                    <div>
                      <span>{r.name}</span>
                      <b>{r.text}</b>
                    </div>
                    {r.bar ? (
                      <>
                        <p>
                          <u style={{ width: r.w }}></u>
                        </p>
                      </>
                    ) : null}
                  </div>
                ))}
                {v.anListNone ? (
                  <>
                    <div className="muted">{v.anListEmpty}</div>
                  </>
                ) : null}
              </div>
            </div>
            <div className="anfacts">
              {v.anFacts.map((f, i) => (
                <div key={i}>
                  <b>{f.value}</b>
                  <span className="muted">{f.name}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
            <div className="head">
              <h2 className="h2">{'Activity'}</h2>
              <div className="seg" style={{ marginLeft: 'auto' }}>
                <button className={v.dayCls} aria-pressed={v.isDays} onClick={v.goDays}>
                  {'30 days'}
                </button>
                <button className={v.weekCls} aria-pressed={v.isWeeks} onClick={v.goWeeks}>
                  {'12 weeks'}
                </button>
              </div>
            </div>
            {v.activity.map((a, i) => (
              <Go key={i} href={a.href} className={`arow row ${a.tone ?? ''}`}>
                <div className="wname">{a.name}</div>
                <div className={v.cellsCls}>
                  {a.cells.map((c, i) => (
                    <i key={i} title={c.title} style={{ boxShadow: c.ring }}>
                      <u style={{ height: c.h, background: c.bg }}></u>
                    </i>
                  ))}
                </div>
                <div className="wval">
                  <b>{a.value}</b>
                  <span className="muted">{a.unit}</span>
                </div>
              </Go>
            ))}
            <div className="arow afoot">
              <span></span>
              <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted">
                <span>{v.fromText}</span>
                <span>{v.toText}</span>
              </div>
              <span></span>
            </div>
            <div className="muted akey">{v.keyText}</div>
          </section>
          <div className="pair">
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'All time'}</h2>
              </div>
              {v.totals.map((t, i) => (
                <Go key={i} href={t.href} className={`trow row ${t.tone ?? ''}`}>
                  <div>
                    <div className="wname">{t.name}</div>
                    <div className="muted">{t.sub}</div>
                  </div>
                  <b>{t.value}</b>
                </Go>
              ))}
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Daily goals'}</h2>
              </div>
              {v.aims.map((g, i) => (
                <label key={i} className={`gline row ${g.tone ?? ''}`}>
                  <span className="wname">{g.name}</span>
                  <input className="in" type="text" inputMode="decimal" value={g.v} onChange={g.on} />
                  <em>{g.unit}</em>
                </label>
              ))}
              {v.moreOpen ? (
                <>
                  <div className="moreaims row">
                    {v.moreAims.map((g, i) => (
                      <label key={i}>
                        <span className="lab">
                          <span>{g.name}</span>
                          {' ('}
                          <span>{g.unit}</span>
                          {')'}
                        </span>
                        <input className="in" type="text" inputMode="decimal" value={g.v} onChange={g.on} />
                      </label>
                    ))}
                  </div>
                  <div className="muted" style={{ marginTop: '12px' }}>
                    {'These start at general adult amounts. Needs differ by age, sex and health, so set your own.'}
                  </div>
                </>
              ) : null}
              <button className="link" style={{ alignSelf: 'flex-start', marginTop: '8px' }} aria-expanded={v.moreOpen} onClick={v.toggleMore}>
                {v.moreLabel}
              </button>
            </section>
          </div>
          <section className="glass card lookcard">
            <div className="head">
              <h2 className="h2">{'Appearance'}</h2>
              <div className="seg end" role="group" aria-label="Light or dark">
                {v.looks.map((l, i) => (
                  <button key={i} className={l.cls} aria-pressed={l.on} onClick={l.pick}>
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="themes">
              {v.themes.map((t, i) => (
                <button key={i} className={t.cls} aria-pressed={t.on} onClick={t.pick}>
                  <div className="tpic" style={{ background: t.page }}>
                    <u style={{ background: t.card }}>
                      <i style={{ background: t.acc, width: '85%' }}></i>
                      <i style={{ background: t.mid, width: '55%' }}></i>
                    </u>
                    <s style={{ background: t.acc }}></s>
                    <s style={{ background: t.acc2 }}></s>
                  </div>
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
          </section>
          <div className="pair">
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Settings'}</h2>
              </div>
              <div className="sline row">
                <div>
                  <b>{'Weight in'}</b>
                  <span className="muted">{'Used for lifts and body weight on every page'}</span>
                </div>
                <div className="seg">
                  <button className={v.kgCls} aria-pressed={v.isKg} onClick={v.useKg}>
                    {'kg'}
                  </button>
                  <button className={v.lbCls} aria-pressed={v.isLb} onClick={v.useLb}>
                    {'lb'}
                  </button>
                </div>
              </div>
              <div className="sline row">
                <div>
                  <b>{'Weekly weigh-in question'}</b>
                  <span className="muted">{'Asks for your weight at the start of each week'}</span>
                </div>
                <button
                  className={v.weekly.cls}
                  role="switch"
                  aria-checked={v.weekly.on}
                  aria-label="Weekly weigh-in question"
                  onClick={v.weekly.flip}
                >
                  <i></i>
                </button>
              </div>
              <h3 className="sub">{'Show on Overview'}</h3>
              {v.parts.map((p, i) => (
                <div key={i} className="sline row">
                  <div>
                    <b>{p.name}</b>
                  </div>
                  <button className={p.cls} role="switch" aria-checked={p.on} aria-label={p.aria} onClick={p.flip}>
                    <i></i>
                  </button>
                </div>
              ))}
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'Start empty'}</h2>
              </div>
              <div className="muted" style={{ fontSize: 'var(--t2)', marginBottom: '14px' }}>
                {'Clears every workout, book, topic, meal, supplement, goal, place and task, so each page is ready for your own.'}
              </div>
              <div className="muted" style={{ fontSize: 'var(--t2)', marginBottom: '22px' }}>
                {'Keeps your name, photo, settings, daily goals, own foods and latest weigh-in.'}
              </div>
              <div className="bottom" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <button className="btn" onClick={v.startEmpty}>
                  {v.emptyLabel}
                </button>
                {v.sure ? (
                  <>
                    <button className="link" onClick={v.keepAll}>
                      {'Keep everything'}
                    </button>
                  </>
                ) : null}
                {v.canUndo ? (
                  <>
                    <button className="link" onClick={v.undoEmpty}>
                      {'Undo'}
                    </button>
                  </>
                ) : null}
              </div>
              <div className="muted" role="status" style={{ marginTop: '12px' }}>
                {v.emptyNote}
              </div>
            </section>
            <Account />
          </div>
        </div>
      </>
    )
  }
}
