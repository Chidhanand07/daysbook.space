import { Go } from '../app/Go'
import { MEALS, nid, big, r1, WD, addDays, litres, wdIdx, wtText, num, hm, parse, me, plural, nice } from '../design/core'
import { FOODS } from '../design/foods'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Overview.css?inline'

export default class Overview extends Shared {
  static stores = { main: null, learn: 'learn', food: 'food', health: 'health', goals: null }
  constructor(props) {
    super(props)
    this.state = { ...this.common(this.fromStore()), before: null, newTask: '', slot: '', eat: '', hour: new Date().getHours(), focus: null }
  }
  mounted() {
    this._clock = setInterval(() => {
      const hour = new Date().getHours()
      if (hour !== this.state.hour) this.setState({ hour, slot: '' })
    }, 30000)
  }
  unmounted() {
    clearInterval(this._clock)
  }

  mealNow() {
    const h = this.state.hour
    return h < 4 ? 'd' : h < 11 ? 'b' : h < 16 ? 'l' : h < 18 ? 's' : 'd'
  }

  setMeal(k, fn) {
    this.setState((s) => ({
      before: null,
      food: { ...s.food, days: { ...s.food.days, [s.today]: { ...this.dayFood(s.food, s.today), [k]: fn(this.dayFood(s.food, s.today)[k]) } } },
    }))
  }

  mealVals() {
    const s = this.state,
      now = this.mealNow(),
      k = s.slot || now,
      day = this.dayFood(s.food, s.today),
      items = day[k],
      v = this.addUp(items),
      done = items.filter((x) => x.e).length,
      name = MEALS.find((x) => x[0] === k)[1],
      q = s.eat.trim().toLowerCase()
    const known = s.food.custom.concat(FOODS),
      put = (list) => {
        this.setMeal(k, (l) => l.concat(list.map((x) => ({ id: nid(), n: x.n, s: x.s, v: x.v, q: x.q || 1, e: true }))))
        this.setState({ eat: '' })
      },
      found = q
        ? known
            .filter((x) => x.n.toLowerCase().includes(q))
            .sort((a, b) => a.n.toLowerCase().indexOf(q) - b.n.toLowerCase().indexOf(q))
            .slice(0, 4)
        : []
    const pills = this.due(s.today).filter((x) => ({ b: 'b', l: 'l', s: '', d: 'dn' })[k].includes(x.when))
    return {
      mealName: name,
      mealNote: k === now ? 'Now, ' + { b: 'until 11 am', l: '11 am to 4 pm', s: '4 to 6 pm', d: 'from 6 pm' }[k] : 'Today',
      mealSum: items.length ? big(v[0]) + ' kcal, ' + r1(v[1]) + ' g protein' : '',
      mealDone: items.length ? done + ' of ' + items.length + ' eaten' : '',
      mealTabs: ['b', 'l', 's', 'd'].map((x) => ({
        name: MEALS.find((y) => y[0] === x)[1],
        on: x === k,
        cls: x === k ? 'chip on' : 'chip',
        pick: () => this.setState({ slot: x === now ? '' : x, eat: '' }),
      })),
      mealItems: items.map((x) => ({
        name: x.n,
        sub: (x.q !== 1 ? x.q + ' × ' : '') + x.s,
        num: Math.round(x.v[0] * x.q) + ' kcal',
        on: x.e,
        tickCls: x.e ? 'tick on' : 'tick',
        nameCls: x.e ? 'exname done' : 'exname',
        aria: 'Mark ' + x.n + ' eaten',
        toggle: () => this.setMeal(k, (l) => l.map((y) => (y.id === x.id ? { ...y, e: !y.e } : y))),
      })),
      mealEmpty: !items.length,
      mealEmptyText: 'Nothing planned for ' + name.toLowerCase() + '. Type what you had, or pick a saved meal.',
      mealSaved: items.length
        ? []
        : s.food.saved
            .filter((x) => x.slot === k)
            .slice(0, 3)
            .map((x) => ({ name: x.name, add: () => put(x.items) })),
      eat: s.eat,
      eatAria: 'Add food to ' + name.toLowerCase(),
      onEat: (e) => this.setState({ eat: e.target.value }),
      onEatKey: (e) => {
        if (e.key === 'Enter' && found[0]) put([found[0]])
        if (e.key === 'Escape') this.setState({ eat: '' })
      },
      eatFound: found.map((x) => ({ name: x.n, sub: x.s + ', ' + Math.round(x.v[0]) + ' kcal', add: () => put([x]) })),
      eatNone: !!q && !found.length,
      hasPills: pills.length > 0,
      pills: pills.map((x) => {
        const on = this.hasTaken(x.name, s.today)
        return {
          name: x.name,
          sub: [x.dose, x.when === 'n' && 'before bed'].filter(Boolean).join(', '),
          on,
          tickCls: on ? 'tick on' : 'tick',
          nameCls: on ? 'exname done' : 'exname',
          aria: 'Mark ' + x.name + ' taken',
          toggle: () => this.take(x.name, s.today),
        }
      }),
    }
  }

  goalVals() {
    const s = this.state,
      all = s.goals.map((g) => ({ g, x: this.info(g) })),
      on = all.filter((q) => !q.x.reached && !q.x.wait && !(q.g.shelf === 'year' && q.x.left < 0)),
      next = all.filter((q) => q.x.wait).length,
      order = { short: 0, year: 1, long: 2 }
    const pick = on
      .slice()
      .sort((a, b) => order[a.g.shelf] - order[b.g.shelf] || (a.g.due || '9').localeCompare(b.g.due || '9'))
      .slice(0, 3)
    return {
      goalsNote: on.length ? on.length + ' in progress' + (next ? ', ' + next + ' start later' : '') : 'No goals in progress',
      goalRows: pick.map((q) => {
        const r = this.rowOf(q.g, q.x)
        return { name: q.g.name, pct: r.pct, sub: r.value + ', ' + q.x.status }
      }),
      noGoals: !pick.length,
    }
  }

  plan() {
    const s = this.state,
      on = s.plans.filter((p) => s.today >= p.start && s.today <= this.end(p))
    return on.find((p) => p.id === s.active) || on[0] || null
  }

  addTask() {
    const label = this.state.newTask.trim()
    if (label) this.setState({ before: null, tasks: this.state.tasks.concat([{ id: nid(), label, done: false }]), newTask: '' })
  }

  weekVals(p) {
    const s = this.state,
      mon = this.monday(s.today),
      days = WD.map((_, i) => addDays(mon, i))
    const ring = (d) => (d === s.today ? 'inset 0 0 0 2px var(--acc)' : 'none')
    const logRow = (key, goal, bg, unit) =>
      days.map((d, i) => {
        const show = (x) => (key === 'water' ? litres(x) : x)
        const v =
            key === 'learn'
              ? this.studiedOn(s.learn.studied, d)
              : key === 'pages'
                ? this.pagesOn(d)
                : key === 'protein'
                  ? Math.round(this.foodOn(s.food, d, s.log.protein).eaten[1])
                  : s.log[key][d],
          future = d > s.today
        return {
          ring: ring(d),
          h: future ? '0%' : Math.min(100, ((v || 0) / goal) * 100) + '%',
          bg,
          text: future ? '' : String(show(v || 0)),
          ink: 'var(--x1c1420)',
          title: WD[i] + ': ' + (future ? 'not yet' : show(v || 0) + ' ' + unit),
        }
      })
    const sum = (k) =>
        days.reduce(
          (a, d) =>
            a +
            (k === 'learn'
              ? this.studiedOn(s.learn.studied, d)
              : k === 'pages'
                ? this.pagesOn(d)
                : k === 'protein'
                  ? this.foodOn(s.food, d, s.log.protein).eaten[1]
                  : s.log[k][d] || 0),
          0,
        ),
      n = wdIdx(s.today) + 1
    let done = 0,
      planned = 0
    const gym = days.map((d, i) => {
      const q = s.plans.find((x) => p && x.id === p.id && d >= x.start && d <= this.end(x)) || s.plans.find((x) => d >= x.start && d <= this.end(x))
      const w = q && this.dayFor(q, d),
        base = { ring: ring(d), h: '0%', bg: 'var(--acc2)', ink: 'var(--x554c5b)' }
      if (!w || !w.exercises.length) return { ...base, text: w ? 'Rest' : '', title: WD[i] + ': ' + (w ? 'rest day' : 'no plan') }
      planned++
      const r = this.rec(q, d),
        k = w.exercises.filter((e) => (r.done || {})[e.id]).length,
        all = k === w.exercises.length
      if (all) done++
      return {
        ...base,
        h: (k / w.exercises.length) * 100 + '%',
        ink: all || k ? 'var(--x1c1420)' : 'var(--x554c5b)',
        text: all ? '✓' : k || d === s.today ? k + '/' + w.exercises.length : d < s.today ? '✕' : '',
        title: WD[i] + ': ' + w.name + (all ? ', done' : k ? ', ' + k + ' of ' + w.exercises.length : d < s.today ? ', missed' : ', planned'),
      }
    })
    const due = this.due(s.today),
      aimW = this.waterAim(),
      last = s.bw[s.bw.length - 1],
      book = this.currentBook()
    return {
      weekHead: days.map((d, i) => ({ label: WD[i], color: d === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)', weight: d === s.today ? 700 : 500 })),
      week: [
        {
          name: 'Gym',
          tone: 'c-Gym',
          href: '/gym',
          detail:
            wtText(last.kg) +
            ', ' +
            big(
              days.reduce((a, d) => {
                const x = this.burned(d)
                return a + x.lift + x.cardio
              }, 0),
            ) +
            ' kcal burned',
          cells: gym,
          value: done + ' of ' + planned,
          unit: 'workouts',
        },
        {
          name: 'Books',
          tone: 'c-Reading',
          href: '/books',
          detail: book ? book.title + ', ' + this.where(book).split(', ')[0].toLowerCase() : 'No book on the go',
          cells: logRow('pages', num(s.readGoal.day) || 30, 'var(--acc2)', 'pages'),
          value: String(sum('pages')),
          unit: 'pages',
        },
        {
          name: 'Learning',
          tone: 'c-Learning',
          href: '/learning',
          detail: 'Minutes, goal ' + (num(s.learn.learnGoal) || 30) + ' a day',
          cells: logRow('learn', num(s.learn.learnGoal) || 30, 'var(--acc2)', 'minutes'),
          value: hm(sum('learn')),
          unit: 'studied',
        },
        {
          name: 'Food',
          tone: 'c-Food',
          href: '/food',
          detail: 'Protein in grams, goal ' + (num(s.food.aims[1]) || 140) + ' a day',
          cells: logRow('protein', num(s.food.aims[1]) || 140, 'var(--acc2)', 'g protein'),
          value: Math.round(sum('protein') / n) + ' g',
          unit: 'daily average',
        },
        {
          name: 'Health',
          tone: 'c-Health',
          href: '/health',
          detail:
            'Water in litres, goal ' +
            litres(aimW) +
            ' a day' +
            (due.length ? '. Supplements ' + due.filter((x) => this.hasTaken(x.name, s.today)).length + ' of ' + due.length : ''),
          cells: logRow('water', aimW, 'var(--acc2)', 'litres'),
          value: litres(sum('water') / n) + ' L',
          unit: 'daily average',
        },
      ],
    }
  }

  pageVals() {
    const s = this.state,
      p = this.plan(),
      w = this.workoutVals(this.history()),
      cv = this.cardioVals(s.today),
      cN = cv.cardio.length,
      cDone = cv.cardio.filter((c) => c.done).length,
      dt = parse(s.today)
    const shown = (k) => !me().hide.includes(k),
      tasksOn = shown('tasks') ? s.tasks : [],
      first = me().name.trim().split(' ')[0],
      exN = w.rows.length,
      exDone = w.rows.filter((r) => r.done).length,
      tN = tasksOn.length,
      tDone = tasksOn.filter((t) => t.done).length
    const exLeft = exN - exDone,
      tLeft = tN - tDone,
      left = [
        exLeft && plural(exLeft, 'exercise'),
        cN - cDone && (cN - cDone === 1 ? 'cardio' : cN - cDone + ' cardio sessions'),
        tLeft && plural(tLeft, 'task'),
      ].filter(Boolean)
    let nextLine = 'Nothing planned today. Add an exercise if you want to train anyway.'
    if (p && w.dayRest)
      for (let i = 1; i < 8; i++) {
        const d = addDays(s.today, i)
        if (d > this.end(p)) break
        const x = this.dayFor(p, d)
        if (x.exercises.length) {
          nextLine = 'Recover today. Next up is ' + x.name + (i === 1 ? ' tomorrow.' : ' on ' + nice(d) + '.')
          break
        }
      }
    const hr = s.hour,
      hi = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (first ? ', ' + first : '') + '.'
    return {
      ...this.sharedVals(),
      ...w,
      ...cv,
      ...this.weekVals(p),
      ...this.mealVals(),
      ...this.goalVals(),
      showMeal: shown('meal'),
      showSide: shown('meal') || shown('tasks'),
      showTasks: shown('tasks'),
      showWeek: shown('week'),
      showGoals: shown('goals'),
      showWeekCard: shown('week') || shown('goals'),
      pairCls: shown('meal') || shown('tasks') ? 'pair' : 'pair solo',
      hasPlan: !!p,
      noPlan: !p,
      nextLine,
      weekdayLine: dt.toLocaleDateString('en-GB', { weekday: 'long' }),
      dateShort: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      leftLine:
        hi +
        ' ' +
        (left.length
          ? (left.slice(0, -1).join(', ') + (left.length > 1 ? ' and ' : '') + left[left.length - 1]).replace(/^c/, 'C') + ' left today.'
          : exN + cN + tN
            ? 'Everything is done for today.'
            : 'Nothing planned yet. Add a task or plan a workout to get going.'),
      doneLine: exN + cN + tN ? exDone + cDone + tDone + ' of ' + (exN + cN + tN) : '–',
      donePct: exN + cN + tN ? ((exDone + cDone + tDone) / (exN + cN + tN)) * 100 + '%' : '0%',
      taskCount: tN ? tDone + ' of ' + tN + ' done' : '',
      noTasks: !tN,
      tasks: s.tasks.map((t) => ({
        ...t,
        tickCls: t.done ? 'tick on' : 'tick',
        color: t.done ? 'var(--x554c5b)' : 'var(--x1c1420)',
        aria: 'Mark ' + t.label + ' done',
        removeAria: 'Remove ' + t.label,
        toggle: () => this.setState((q) => ({ before: null, tasks: q.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })),
        remove: () => this.setState((q) => ({ before: null, tasks: q.tasks.filter((x) => x.id !== t.id) })),
      })),
      newTask: s.newTask,
      onNewTask: (e) => this.setState({ newTask: e.target.value }),
      onTaskKey: (e) => {
        if (e.key === 'Enter') this.addTask()
      },
      addTask: () => this.addTask(),
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} />
        <div className="pg-Main main">
          <header>
            <div className="hdr">
              <div>
                <h1 className="h1">{v.weekdayLine}</h1>
                <div style={{ fontSize: 'var(--t4)', letterSpacing: '-.02em', marginTop: '20px' }}>{v.dateShort}</div>
                <div className="muted" style={{ fontSize: 'var(--t2)', marginTop: '4px' }}>
                  {v.leftLine}
                </div>
              </div>
              <div className="prog">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
                  <span className="muted">{'Done today'}</span>
                  <b style={{ fontSize: 'var(--t5)', fontWeight: '500', letterSpacing: '-.03em', lineHeight: '1' }}>{v.doneLine}</b>
                </div>
                <div className="track">
                  <div style={{ width: v.donePct }}></div>
                </div>
              </div>
            </div>
          </header>
          {v.askWeek ? (
            <>
              <div className="glass checkin">
                <div style={{ flex: '1 1 240px' }}>
                  <h2 className="h2" style={{ fontSize: 'var(--t3)' }}>
                    {"New week. What's your weight and height?"}
                  </h2>
                  <div className="muted">{v.weekNote}</div>
                </div>
                <label style={{ flex: '0 1 110px' }}>
                  <span className="lab">
                    {'Weight ('}
                    <span>{v.wu}</span>
                    {')'}
                  </span>
                  <input className="in" type="text" inputMode="decimal" value={v.wKg} onChange={v.onWKg} onKeyDown={v.onWKey} />
                </label>{' '}
                <label style={{ flex: '0 1 110px' }}>
                  <span className="lab">{'Height (cm)'}</span>
                  <input className="in" type="text" inputMode="decimal" value={v.wCm} onChange={v.onWCm} onKeyDown={v.onWKey} />
                </label>{' '}
                <button className="btn btn-main" onClick={v.saveWeek}>
                  {'Save'}
                </button>{' '}
                <button className="link" onClick={v.skipWeek}>
                  {'Not now'}
                </button>
              </div>
            </>
          ) : null}
          <div className={v.pairCls}>
            <section className="glass card c-Gym">
              <div className="wo">
                {v.hasPlan ? (
                  <>
                    <div className="head">
                      <div>
                        <div className="muted">{"Today's workout"}</div>
                        <h2 className="h2" style={{ fontSize: 'var(--t4)' }}>
                          {v.dayName}
                        </h2>
                      </div>
                      <span className="end" style={{ fontSize: 'var(--t2)', fontWeight: '600', color: 'var(--x271f2c)' }}>
                        {v.dayCount}
                      </span>
                    </div>
                    {v.dayRest ? (
                      <>
                        <div className="muted" style={{ fontSize: 'var(--t2)', padding: '4px 0 14px' }}>
                          {v.nextLine}
                        </div>
                      </>
                    ) : null}
                    {v.hasRows ? (
                      <>
                        <div className="track" style={{ marginBottom: '16px' }}>
                          <div style={{ width: v.dayPct }}></div>
                        </div>
                        <div className="exrow exhead">
                          <span></span>
                          <span>{'Exercise'}</span>
                          <span className="lastcol">{'Last time'}</span>
                          <span style={{ textAlign: 'center' }}>
                            {'Weight ('}
                            <span>{v.wu}</span>
                            {')'}
                          </span>
                          <span></span>
                        </div>
                      </>
                    ) : null}
                    {v.rows.map((r, i) => (
                      <div key={i} className="row">
                        <div className="exrow">
                          <button className={r.tickCls} aria-label={r.tickAria} aria-pressed={r.done} onClick={r.toggle}>
                            <span>{'✓'}</span>
                          </button>{' '}
                          <button className={r.nameCls} onClick={r.open} aria-expanded={r.isOpen}>
                            <b>{r.name}</b>
                            <span className="muted">
                              <span>{r.sub}</span>
                              <span className="lastin">{r.lastInline}</span>
                            </span>
                          </button>{' '}
                          <span className="muted lastcol" style={{ fontSize: 'var(--t2)' }}>
                            {r.last}
                          </span>
                          <div className="step">
                            <button aria-label={r.lessAria} onClick={r.less}>
                              {'−'}
                            </button>
                            <input type="text" inputMode="decimal" placeholder="–" aria-label={r.kgAria} value={r.kg} onChange={r.onKg} />
                            <button aria-label={r.moreKgAria} onClick={r.more}>
                              {'+'}
                            </button>
                          </div>
                          <button className="icon" aria-label={r.editAria} title="Edit exercise" onClick={r.open}>
                            <svg
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M4 20h4L19 9l-4-4L4 16z" />
                            </svg>
                          </button>
                        </div>
                        {r.isOpen ? (
                          <>
                            <div className="panel" style={{ margin: '0 0 14px' }}>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fit,minmax(96px,1fr))',
                                  gap: '10px',
                                  marginBottom: '10px',
                                }}
                              >
                                {r.fields.map((f, i) => (
                                  <label key={i}>
                                    <span className="lab">{f.label}</span>
                                    <input className="in" type="text" value={f.value} onChange={f.set} />
                                  </label>
                                ))}
                              </div>
                              <label>
                                <span className="lab">{'Note'}</span>
                                <input className="in" type="text" placeholder="Form cue, machine setting" value={r.note} onChange={r.onNote} />
                              </label>
                              {v.showScope ? (
                                <>
                                  <label
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '10px',
                                      marginTop: '12px',
                                      fontSize: 'var(--t1)',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={v.scopeAll}
                                      onChange={v.toggleScope}
                                      style={{ width: '18px', height: '18px', accentColor: 'var(--x1e1622)' }}
                                    />
                                    <span>{v.scopeLabel}</span>
                                  </label>
                                </>
                              ) : null}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: '8px' }}>
                                <button className="link" onClick={r.track}>
                                  {r.trackLabel}
                                </button>{' '}
                                <button className="link danger" onClick={r.remove}>
                                  {'Remove exercise'}
                                </button>{' '}
                                <button className="btn end" onClick={r.open}>
                                  {'Done'}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                    ))}
                    {v.addOpen ? (
                      <>
                        <div className="panel" style={{ marginTop: '6px' }}>
                          <div className="addrow">
                            <label>
                              <span className="lab">{'Exercise'}</span>
                              <input className="in" type="text" value={v.nName} onChange={v.onNName} onKeyDown={v.onNKey} />
                            </label>{' '}
                            <label>
                              <span className="lab">{'Sets'}</span>
                              <input
                                className="in"
                                type="text"
                                inputMode="numeric"
                                placeholder="3"
                                value={v.nSets}
                                onChange={v.onNSets}
                                onKeyDown={v.onNKey}
                              />
                            </label>{' '}
                            <label>
                              <span className="lab">{'Reps'}</span>
                              <input className="in" type="text" placeholder="10" value={v.nReps} onChange={v.onNReps} onKeyDown={v.onNKey} />
                            </label>{' '}
                            <label>
                              <span className="lab">
                                {'Weight ('}
                                <span>{v.wu}</span>
                                {')'}
                              </span>
                              <input className="in" type="text" inputMode="decimal" value={v.nKg} onChange={v.onNKg} onKeyDown={v.onNKey} />
                            </label>
                          </div>
                          {v.showScope ? (
                            <>
                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  marginTop: '12px',
                                  fontSize: 'var(--t1)',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={v.scopeAll}
                                  onChange={v.toggleScope}
                                  style={{ width: '18px', height: '18px', accentColor: 'var(--x1e1622)' }}
                                />
                                <span>{v.scopeLabel}</span>
                              </label>
                            </>
                          ) : null}
                          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                            <button className="btn btn-main" onClick={v.addExercise}>
                              {'Add exercise'}
                            </button>
                            <button className="btn" onClick={v.toggleAddEx}>
                              {'Close'}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : null}
                    {v.hasCardio ? (
                      <>
                        <div style={{ fontSize: 'var(--t1)', color: 'var(--x554c5b)', padding: '14px 0 8px' }} className="row">
                          {'Cardio'}
                        </div>
                        {v.cardio.map((c, i) => (
                          <div key={i} className="row crow">
                            <button className={c.tickCls} aria-label={c.tickAria} aria-pressed={c.done} onClick={c.toggle}>
                              <span>{'✓'}</span>
                            </button>{' '}
                            <button className={c.nameCls} onClick={c.edit}>
                              <b>{c.name}</b>
                              <span className="muted">{c.sub}</span>
                            </button>{' '}
                            <label className="kc">
                              <input type="text" inputMode="numeric" aria-label={c.kcalAria} value={c.kcal} onChange={c.onKcal} />
                              <span>{'kcal'}</span>
                            </label>{' '}
                            <button className="icon" aria-label={c.editAria} title="Edit cardio" onClick={c.edit}>
                              <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M4 20h4L19 9l-4-4L4 16z" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </>
                    ) : null}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginTop: 'auto', paddingTop: '12px' }}>
                      {v.addClosed ? (
                        <>
                          <button className="btn" onClick={v.toggleAddEx}>
                            {'+ Add exercise'}
                          </button>
                        </>
                      ) : null}
                      <Go
                        href="/gym"
                        className="end"
                        style={{ fontSize: 'var(--t1)', fontWeight: '500', padding: '10px 0', color: 'var(--x2e2634)' }}
                      >
                        {'Calendar and plan'}
                      </Go>
                    </div>
                  </>
                ) : null}
                {v.noPlan ? (
                  <>
                    <h2 className="h2" style={{ marginBottom: '6px' }}>
                      {'No workout planned today'}
                    </h2>
                    <div className="muted" style={{ fontSize: 'var(--t2)', marginBottom: '16px' }}>
                      {"Create a plan in Gym and each day's workout will show up here."}
                    </div>
                    <Go href="/gym" className="btn btn-main" style={{ display: 'inline-block', alignSelf: 'flex-start', justifySelf: 'start', lineHeight: '22px', color: 'var(--xeae7ec)' }}>
                      {'Go to Gym'}
                    </Go>
                  </>
                ) : null}
              </div>
            </section>
            {v.showSide ? (
              <>
                <div className="stack">
                  {v.showMeal ? (
                    <>
                      <section className="glass card c-Food">
                        <div className="head">
                          <div>
                            <div className="muted">{v.mealNote}</div>
                            <h2 className="h2" style={{ fontSize: 'var(--t4)' }}>
                              {v.mealName}
                            </h2>
                          </div>
                          <span className="end" style={{ fontSize: 'var(--t2)', fontWeight: '600', color: 'var(--x271f2c)' }}>
                            {v.mealDone}
                          </span>
                        </div>
                        <div className="mtabs">
                          {v.mealTabs.map((m, i) => (
                            <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                              {m.name}
                            </button>
                          ))}
                        </div>
                        {v.mealItems.map((f, i) => (
                          <div key={i} className="mitem row">
                            <button className={f.tickCls} aria-label={f.aria} aria-pressed={f.on} onClick={f.toggle}>
                              <span>{'✓'}</span>
                            </button>
                            <button className={f.nameCls} onClick={f.toggle}>
                              <b>{f.name}</b>
                              <em>{f.sub}</em>
                            </button>
                            <strong>{f.num}</strong>
                          </div>
                        ))}
                        {v.mealEmpty ? (
                          <>
                            <div className="muted row" style={{ padding: '14px 0 4px' }}>
                              {v.mealEmptyText}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '8px 0' }}>
                              {v.mealSaved.map((v, i) => (
                                <button key={i} className="chip" onClick={v.add}>
                                  {'+ '}
                                  <span>{v.name}</span>
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                        {v.pills.map((f, i) => (
                          <div key={i} className="mitem row c-Health">
                            <button className={f.tickCls} aria-label={f.aria} aria-pressed={f.on} onClick={f.toggle}>
                              <span>{'✓'}</span>
                            </button>
                            <button className={f.nameCls} onClick={f.toggle}>
                              <b>{f.name}</b>
                              <em>{f.sub}</em>
                            </button>
                            <strong>{'supplement'}</strong>
                          </div>
                        ))}
                        <div className="row" style={{ paddingTop: '14px' }}>
                          <input
                            className="in"
                            type="text"
                            aria-label={v.eatAria}
                            placeholder="Add a food, e.g. banana"
                            value={v.eat}
                            onChange={v.onEat}
                            onKeyDown={v.onEatKey}
                          />
                          {v.eatFound.map((f, i) => (
                            <button key={i} className="mfound" onClick={f.add}>
                              <b>{f.name}</b>
                              <em>{f.sub}</em>
                            </button>
                          ))}
                          {v.eatNone ? (
                            <>
                              <div className="muted" style={{ padding: '10px 4px 0' }}>
                                {'Not in the list yet. '}
                                <Go href="/food">{'Add it in Food'}</Go>
                              </div>
                            </>
                          ) : null}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: 'auto', paddingTop: '16px' }}>
                          <span className="muted">{v.mealSum}</span>
                          <Go href="/food" className="link end">
                            {'Open Food'}
                          </Go>
                        </div>
                      </section>
                    </>
                  ) : null}
                  {v.showTasks ? (
                    <>
                      <section className="glass card tcard">
                        <div className="head">
                          <h2 className="h2">{'Tasks'}</h2>
                          <span className="muted">{v.taskCount}</span>
                          <div className="tadd">
                            <input
                              className="in"
                              type="text"
                              aria-label="New task"
                              placeholder="Add a task"
                              value={v.newTask}
                              onChange={v.onNewTask}
                              onKeyDown={v.onTaskKey}
                            />{' '}
                            <button className="btn" onClick={v.addTask}>
                              {'Add'}
                            </button>
                          </div>
                        </div>
                        <div className="tgrid">
                          {v.tasks.map((t, i) => (
                            <div key={i} className="row" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 0' }}>
                              <button className={t.tickCls} aria-label={t.aria} aria-pressed={t.done} onClick={t.toggle}>
                                <span>{'✓'}</span>
                              </button>{' '}
                              <span style={{ flex: '1', minWidth: '0', overflowWrap: 'anywhere', fontSize: 'var(--t2)', color: t.color }}>
                                {t.label}
                              </span>{' '}
                              <button className="icon" aria-label={t.removeAria} onClick={t.remove}>
                                {'✕'}
                              </button>
                            </div>
                          ))}
                        </div>
                        {v.noTasks ? (
                          <>
                            <div className="muted" style={{ paddingBottom: '12px' }}>
                              {'Nothing to do yet. Add your first task.'}
                            </div>
                          </>
                        ) : null}
                      </section>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
          {v.showWeekCard ? (
            <>
              <section className={'glass card c-Week' + (v.showWeek ? '' : ' nodays')} style={{ marginBottom: 'var(--gap)' }}>
                {v.showWeek ? (
                  <>
                    <div>
                      <div className="wrow whead" style={{ padding: '0 0 10px' }}>
                        <h2 className="h2">{'This week'}</h2>
                        <div className="wdays">
                          {v.weekHead.map((w, i) => (
                            <div key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', fontWeight: w.weight, color: w.color }}>
                              {w.label}
                            </div>
                          ))}
                        </div>
                        <span></span>
                      </div>
                      {v.week.map((w, i) => (
                        <Go key={i} href={w.href} className={`wrow row ${w.tone ?? ''}`}>
                          <div>
                            <div className="wname">{w.name}</div>
                            <div className="muted">{w.detail}</div>
                          </div>
                          <div className="wdays">
                            {w.cells.map((c, i) => (
                              <div key={i} className="wcell" title={c.title} style={{ boxShadow: c.ring }}>
                                <i style={{ height: c.h, background: c.bg }}></i>
                                <span style={{ color: c.ink }}>{c.text}</span>
                              </div>
                            ))}
                          </div>
                          <div className="wval">
                            <b>{w.value}</b>
                            <span className="muted">{w.unit}</span>
                          </div>
                        </Go>
                      ))}
                    </div>
                  </>
                ) : null}
                {v.showGoals ? (
                  <>
                    <Go href="/goals" className="wrow row grow c-Goals" style={{ paddingBottom: '0' }}>
                      <div>
                        <div className="wname">{'Goals'}</div>
                        <div className="muted">{v.goalsNote}</div>
                      </div>
                      <div className="ovgoals">
                        {v.goalRows.map((g, i) => (
                          <div key={i}>
                            <div className="og">
                              <span>{g.name}</span>
                              <b>{g.pct}</b>
                            </div>
                            <div className="track">
                              <div style={{ width: g.pct }}></div>
                            </div>
                            <div className="muted" style={{ marginTop: '7px' }}>
                              {g.sub}
                            </div>
                          </div>
                        ))}
                        {v.noGoals ? (
                          <>
                            <span className="muted">{'Set your first goal'}</span>
                          </>
                        ) : null}
                      </div>
                    </Go>
                  </>
                ) : null}
              </section>
            </>
          ) : null}
          {/* on large screens Goals has a card of its own instead of a row in This week */}
          {v.showGoals ? (
            <section className="glass card c-Goalcard">
              <div className="head">
                <h2 className="h2">{'Goals'}</h2>
                <span className="muted">{v.goalsNote}</span>
              </div>
              <div className="ovgoals">
                {v.goalRows.map((g, i) => (
                  <div key={i}>
                    <div className="og">
                      <span>{g.name}</span>
                      <b>{g.pct}</b>
                    </div>
                    <div className="track">
                      <div style={{ width: g.pct }}></div>
                    </div>
                    <div className="muted" style={{ marginTop: '7px' }}>
                      {g.sub}
                    </div>
                  </div>
                ))}
                {v.noGoals ? <span className="muted">{'Set your first goal and its progress shows here.'}</span> : null}
              </div>
              <Go href="/goals" className="link golink">
                {'Open Goals'}
              </Go>
            </section>
          ) : null}
        </div>
      </>
    )
  }
}
