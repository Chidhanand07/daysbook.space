// Topics, tickets, study time and planning, used by the calendar and the topics page
import { iso, niceY, WD, parse, wdIdx, addDays, num, nid, hm, diff, nice, pad, STEPS, HUES, plural } from '../design/core'
import { go } from '../app/Go'
import { Shared } from './Shared'
export class LearnBase extends Shared {
  static stores = { learn: null }
  constructor(props) {
    super(props)
    const today = iso(new Date())
    this.state = { today, now: Date.now(), ...this.fromStore(), ...this.freshUi(today) }
  }
  mounted() {
    this._away = (e) => {
      if (this.state.cal && !(e.target.closest && e.target.closest('.dfield'))) this.setState({ cal: null })
    }
    this._esc = (e) => {
      if (e.key !== 'Escape') return
      if (this.state.cal) this.setState({ cal: null })
      else if (this.state.tk) this.setState({ tk: null })
      else if (this.state.lOpen) this.closeLog()
    }
    document.addEventListener('mousedown', this._away)
    document.addEventListener('keydown', this._esc)
    let n = 0
    this._tick = setInterval(() => {
      n++
      if ((this.state.timer && this.state.timer.on) || n % 60 === 0) this.setState({ now: Date.now() })
    }, 1000)
  }
  unmounted() {
    clearInterval(this._tick)
    clearTimeout(this._land)
    clearTimeout(this._hush)
    document.removeEventListener('mousedown', this._away)
    document.removeEventListener('keydown', this._esc)
  }
  calVals() {
    const s = this.state,
      c = s.cal,
      tk = s.tk,
      isP = !!tk && s.calFor === 'plan' && !!tk.plan,
      val = tk ? (isP ? tk.plan.date : tk.due) : s.lf.date,
      out = {
        calOpen: !!c,
        toggleCal: () => this.setState({ cal: c ? null : (val || s.today).slice(0, 8) + '01' }),
        dateText: tk ? (tk.due ? (tk.due === s.today ? 'Today' : niceY(tk.due)) : 'No due date') : val === s.today ? 'Today' : niceY(val),
        dateAria: tk ? 'Due date, ' + (tk.due ? niceY(tk.due) : 'none') : 'Date, ' + niceY(val),
        weekdays: WD.map((l) => ({ l })),
        calDays: [],
        hasDue: !!(tk && tk.due),
        clearDue: () => this.setState({ tk: { ...tk, due: '' }, cal: null }),
        calNote: isP ? 'When will you work on it?' : tk ? 'When should it be done?' : 'When was it?',
      }
    if (!c) return out
    const m = parse(c),
      lead = wdIdx(c),
      len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      go = (by) => () => this.setState({ cal: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) })
    const pick = (d) => {
      if (isP) this.setState((q) => ({ tk: { ...q.tk, plan: this.planFor(q.tk.plan.on, d, q.tk.plan.at, q.tk.plan.len) }, cal: null }))
      else if (tk) this.setState((q) => ({ tk: { ...q.tk, due: d }, cal: null }))
      else {
        this.setLog({ date: d })
        this.setState({ cal: null })
      }
    }
    return {
      ...out,
      calMonth: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      calPrev: go(-1),
      calNext: go(1),
      calKey: () => {},
      calToday: () => pick(s.today),
      calDays: Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, i) => {
        const d = addDays(c, i - lead),
          on = d === val
        return {
          n: parse(d).getDate(),
          on,
          off: !tk && d > s.today,
          aria: niceY(d),
          pick: () => pick(d),
          cls: 'pd' + (d.slice(0, 7) !== c.slice(0, 7) ? ' out' : '') + (d === s.today ? ' now' : '') + (on ? ' sel' : ''),
        }
      }),
    }
  }

  freshUi(today) {
    return {
      nk: null,
      pd: today,
      hideT: [],
      gh: null,
      rs: null,
      mm: null,
      calFor: 'due',
      lf: this.blankLog(today, ''),
      lOpen: false,
      lErr: '',
      msg: '',
      before: null,
      cal: null,
      tf: null,
      tErr: '',
      tSure: false,
      tab: 'now',
      more: false,
      wk0: this.monday(today),
      focus: null,
      ln: '',
      lu: '',
      linkErr: '',
      rSure: false,
      view: 'board',
      scope: 'one',
      mon: today.slice(0, 8) + '01',
      dayOn: '',
      tk: null,
      kErr: '',
      kSure: false,
      quickT: '',
      over: '',
      doneSure: false,
      allDone: false,
    }
  }

  blankLog(date, topic) {
    return { id: '', topic, ticket: '', min: '', date, note: '' }
  }

  saveLog() {
    const s = this.state,
      f = s.lf,
      fail = (lErr) => this.setState({ lErr }),
      min = Math.round(num(f.min) || 0),
      old = s.studied.find((x) => x.id === f.id)
    if (!s.topics.some((x) => x.id === f.topic)) return fail('Pick what you studied.')
    if (!min) return fail('Enter how many minutes.')
    if (min > 1440) return fail('That is more than a day. Check the minutes.')
    const item = { id: f.id || nid(), topic: f.topic, ticket: f.ticket || '', date: f.date, min, lessons: old ? old.lessons : 0, note: f.note.trim() }
    this.setState((q) => ({
      before: this.undoable(q),
      studied: f.id ? q.studied.map((x) => (x.id === f.id ? item : x)) : q.studied.concat([item]),
      msg: f.id ? 'Session updated.' : 'Logged ' + hm(min) + '.',
      timer: q.timer && q.timer.done ? null : q.timer,
      wk0: this.monday(f.date),
      lOpen: false,
      lErr: '',
      cal: null,
      lf: this.blankLog(q.today, ''),
    }))
  }

  // time
  dur(ms) {
    const m = Math.max(0, Math.round(ms / 6e4))
    if (!m) return 'under 1 min'
    if (m < 1440) return hm(m)
    const h = Math.round(m / 60)
    return Math.floor(h / 24) + ' d' + (h % 24 ? ' ' + (h % 24) + ' h' : '')
  }

  stamp(ms) {
    const d = new Date(ms),
      k = iso(d),
      n = diff(k, this.state.today)
    return (n === 0 ? 'Today' : n === 1 ? 'Yesterday' : nice(k)) + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
  }

  low(ms) {
    return this.stamp(ms).replace(/^[TY]/, (c) => c.toLowerCase())
  }

  spans(k) {
    return k.log.map((x, i) => ({ to: x.to, from: x.at, till: k.log[i + 1] ? k.log[i + 1].at : 0 })).filter((x) => x.to === 'doing')
  }

  busy(k) {
    return this.spans(k).reduce((a, x) => a + (x.till || Date.now()) - x.from, 0)
  }

  lastMove(k, to) {
    return k.log.reduce((a, x) => (x.to === to ? x.at : a), 0)
  }

  keyOf(k) {
    const t = this.state.topics.find((x) => x.id === k.topic)
    return (t ? t.code : 'T') + '-' + k.n
  }

  // tickets
  undoable(s) {
    return { tickets: s.tickets, studied: s.studied, topics: s.topics, timer: s.timer }
  }

  move(id, to) {
    this.setState((s) => {
      const k = s.tickets.find((x) => x.id === id)
      if (!k || k.status === to) return { over: '' }
      const at = Date.now(),
        tm = s.timer,
        mine = to !== 'doing' && tm && tm.ticket === id,
        min = mine ? Math.max(1, Math.round(this.spent(tm) / 6e4)) : 0
      return {
        before: this.undoable(s),
        over: '',
        msg:
          this.keyOf(k) + ' moved to ' + STEPS[to] + ' at ' + this.stamp(at).split(', ')[1] + '.' + (min ? ' The timer added ' + min + ' min.' : ''),
        timer: mine ? null : tm,
        studied: mine ? s.studied.concat([{ id: nid(), topic: k.topic, ticket: id, date: iso(new Date()), min, lessons: 0, note: '' }]) : s.studied,
        tickets: s.tickets.map((x) => (x.id === id ? { ...x, status: to, log: x.log.concat([{ to, at }]) } : x)),
        topics: to === 'doing' ? s.topics.map((t) => (t.id === k.topic && t.status === 'later' ? { ...t, status: 'now' } : t)) : s.topics,
        ...(to === 'doing' && s.topics.some((t) => t.id === k.topic && t.status === 'later') ? { tab: 'now' } : {}),
      }
    })
  }

  addTicket(topic, p) {
    const title = p.title.trim()
    if (!title) return false
    this.setState((s) => {
      const t = s.topics.find((x) => x.id === topic),
        n = (t.seq || 0) + 1,
        at = Date.now(),
        to = p.status || 'todo'
      return {
        before: this.undoable(s),
        msg: t.code + '-' + n + ' created.',
        topics: s.topics.map((x) => (x.id === topic ? { ...x, seq: n, status: to === 'doing' && x.status === 'later' ? 'now' : x.status } : x)),
        tickets: s.tickets.concat([
          {
            id: nid(),
            n,
            topic,
            title,
            note: (p.note || '').trim(),
            due: p.due || '',
            plan: p.plan || null,
            status: to,
            log: [{ to: 'todo', at }].concat(to === 'todo' ? [] : [{ to, at }]),
          },
        ]),
      }
    })
    return true
  }

  openTicket(k, topic, due, plan) {
    if (!k && !topic) {
      this.openTopicFirst()
      return
    }
    this.setState({
      tk: k
        ? { id: k.id, topic: k.topic, title: k.title, note: k.note, due: k.due, plan: k.plan || null }
        : { id: '', topic, title: '', note: '', due: due || '', status: 'todo', plan: plan || null },
      kErr: '',
      kSure: false,
      cal: null,
    })
    setTimeout(() => {
      const el = document.getElementById('ktitle')
      if (el && !k) el.focus()
    }, 60)
  }

  saveTicket() {
    const f = this.state.tk
    if (!f.title.trim()) {
      this.setState({ kErr: 'Give the ticket a title.' })
      return
    }
    if (f.id)
      this.setState((s) => ({
        tickets: s.tickets.map((x) => (x.id === f.id ? { ...x, title: f.title.trim(), note: f.note.trim(), due: f.due, plan: f.plan || null } : x)),
      }))
    else this.addTicket(f.topic, f)
    this.setState({ tk: null })
  }

  dropOn(e, fn) {
    e.preventDefault()
    const id = this._drag || (e.dataTransfer && e.dataTransfer.getData('text/plain'))
    this._drag = null
    if (id) fn(id)
    this.setState({ over: '' })
  }

  dragVals(k) {
    return {
      drag: (e) => {
        this._drag = k.id
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', k.id)
          e.dataTransfer.effectAllowed = 'move'
        }
      },
      dragEnd: () => {
        this._drag = null
        this.setState({ over: '' })
      },
    }
  }

  overVals(key, fn) {
    return {
      dragOver: (e) => {
        if (!this._drag) return
        e.preventDefault()
        if (this.state.over !== key) this.setState({ over: key })
      },
      drop: (e) => this.dropOn(e, fn),
    }
  }

  setTopic(id, p) {
    this.setState((s) => ({ topics: s.topics.map((t) => (t.id === id ? { ...t, ...p } : t)) }))
  }

  addTime(topic, ticket, min) {
    this.setState((s) => ({
      before: this.undoable(s),
      msg: 'Added ' + min + ' min.',
      studied: s.studied.concat([{ id: nid(), topic, ticket, date: s.today, min, lessons: 0, note: '' }]),
    }))
  }

  openLog(p) {
    this.setState((s) => ({ lf: { ...this.blankLog(s.today, ''), ...p }, lOpen: true, tk: null, lErr: '', msg: '', before: null, cal: null }))
  }

  spent(t = this.state.timer) {
    return t ? t.acc + (t.on ? Math.max(0, Date.now() - t.start) : 0) : 0
  }

  startTimer(topic, ticket) {
    this.setState({ timer: { topic, ticket: ticket || '', start: Date.now(), acc: 0, on: true }, now: Date.now(), msg: '', before: null })
  }

  pauseTimer() {
    const t = this.state.timer
    this.setState({ now: Date.now(), timer: t.on ? { ...t, acc: this.spent(t), on: false } : { ...t, start: Date.now(), on: true } })
  }

  stopTimer() {
    const t = this.state.timer,
      ms = this.spent(t)
    this.setState({ timer: { ...t, acc: ms, on: false, done: true } })
    this.openLog({ topic: t.topic, ticket: t.ticket || '', min: String(Math.max(1, Math.round(ms / 60000))) })
  }

  closeLog() {
    const s = this.state
    this.setState({
      lOpen: false,
      lErr: '',
      cal: null,
      lf: this.blankLog(s.today, ''),
      timer: s.timer && s.timer.done ? { ...s.timer, done: false } : s.timer,
    })
  }

  // topics
  hue(t) {
    return HUES[Math.max(0, this.state.topics.indexOf(t)) % HUES.length]
  }

  openTopic(t) {
    this.setState({
      tErr: '',
      tSure: false,
      tf: t ? { ...t } : { id: '', title: '', source: '', status: 'now', why: '', week: '', link: '', notes: '' },
    })
    setTimeout(() => {
      const el = document.getElementById('topicform')
      if (el) el.scrollIntoView({ block: 'nearest' })
    }, 0)
  }

  cleanLink(v) {
    let url = v.trim(),
      host = ''
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url
    try {
      host = new URL(url).hostname
    } catch (e) {}
    return host.includes('.') ? { url, host } : null
  }

  saveTopic() {
    const s = this.state,
      f = s.tf,
      title = f.title.trim(),
      fail = (tErr) => this.setState({ tErr })
    if (!title) return fail('Give it a name.')
    const typed = !f.id && (f.link || '').trim(),
      link = typed ? this.cleanLink(typed) : null
    if (typed && !link) return fail('That does not look like a link.')
    let week = f.week || ''
    if (f.own != null) {
      const minutes = Math.round(Number(String(f.own).trim().replace(',', '.')) * 60)
      if (!(minutes >= 1 && minutes <= 168 * 60)) return fail('Enter the hours each week, from a few minutes (0.1) up to 168.')
      week = String(minutes)
    }
    const more = { title, source: f.source.trim(), why: (f.why || '').trim(), week }
    const t = f.id
      ? { ...s.topics.find((q) => q.id === f.id), ...more }
      : {
          id: nid(),
          ...more,
          code: this.codeFor(
            title,
            s.topics.map((q) => q.code),
          ),
          seq: 0,
          total: '',
          base: 0,
          status: f.status,
          finished: '',
          forced: false,
          notes: (f.notes || '').trim(),
          links: link ? [{ id: nid(), name: more.source || link.host, url: link.url }] : [],
        }
    this.setState((q) => ({
      topics: f.id ? q.topics.map((x) => (x.id === f.id ? t : x)) : q.topics.concat([t]),
      tf: null,
      focus: t.id,
      tab: t.status,
    }))
  }

  studiedFor(id) {
    return this.state.studied.reduce((a, x) => a + (x.ticket === id ? x.min : 0), 0)
  }

  boardVals(sel) {
    if (!sel) return { cols: [] }
    const s = this.state,
      mine = s.tickets.filter((k) => k.topic === sel.id),
      tm = s.timer
    const card = (k) => {
      const late = k.due && k.status !== 'done' && k.due < s.today,
        mins = this.studiedFor(k.id),
        run = tm && tm.ticket === k.id
      return {
        ...this.dragVals(k),
        key: this.keyOf(k),
        title: k.title,
        cls: 'tkt ' + k.status,
        open: () => this.openTicket(k),
        aria: 'Open ' + this.keyOf(k) + ', ' + k.title,
        due: k.due && k.status !== 'done' ? (late ? 'Overdue, ' + nice(k.due) : k.due === s.today ? 'Due today' : 'Due ' + nice(k.due)) : '',
        ...this.noteVals(k),
        planned: k.plan && k.status !== 'done' ? (this.missed(k) ? 'Missed, was ' : 'Planned ') + this.planText(k.plan) : '',
        planShow: k.plan && k.status !== 'done' ? 'block' : 'none',
        dueCls: late ? 'due late' : 'due',
        dueShow: k.due && k.status !== 'done' ? 'inline' : 'none',
        when:
          k.status === 'doing'
            ? 'Started ' + this.low(this.lastMove(k, 'doing'))
            : k.status === 'done'
              ? 'Completed ' + this.low(this.lastMove(k, 'done'))
              : '',
        whenShow: k.status === 'todo' ? 'none' : 'block',
        took:
          k.status === 'todo'
            ? ''
            : (k.status === 'doing'
                ? 'In progress for ' + this.dur(this.busy(k))
                : this.busy(k)
                  ? 'Took ' + this.dur(this.busy(k))
                  : 'Never in progress') + (mins ? ', ' + hm(mins) + ' studied' : ''),
        todo: k.status === 'todo',
        doing: k.status === 'doing',
        done: k.status === 'done',
        start: () => this.move(k.id, 'doing'),
        finish: () => this.move(k.id, 'done'),
        back: () => this.move(k.id, 'todo'),
        reopen: () => this.move(k.id, 'doing'),
        canTime: k.status === 'doing' && !tm,
        running: !!run,
        time: () => this.startTimer(k.topic, k.id),
      }
    }
    const rank = {
      todo: (a, b) => ((a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : a.n - b.n),
      doing: (a, b) => this.lastMove(a, 'doing') - this.lastMove(b, 'doing'),
      done: (a, b) => this.lastMove(b, 'done') - this.lastMove(a, 'done'),
    }
    const EMPTY = {
      todo: 'Nothing waiting. Add the next thing to learn.',
      doing: 'Start a ticket or drag one here.',
      done: 'Completed tickets show up here.',
    }
    return {
      cols: Object.keys(STEPS).map((id) => {
        const all = mine.filter((k) => k.status === id).sort(rank[id]),
          cut = id === 'done' && !s.allDone && all.length > 4
        return {
          ...this.overVals(id, (x) => this.move(x, id)),
          name: STEPS[id],
          cls: 'bcol ' + id + (s.over === id ? ' over' : ''),
          count: String(all.length),
          cards: (cut ? all.slice(0, 4) : all).map(card),
          empty: !all.length,
          emptyText: EMPTY[id],
          isTodo: id === 'todo',
          more: id === 'done' && all.length > 4,
          moreLabel: s.allDone ? 'Show fewer' : 'Show all ' + all.length,
          toggle: () => this.setState({ allDone: !s.allDone }),
        }
      }),
      quickT: s.quickT,
      onQuickT: (e) => this.setState({ quickT: e.target.value }),
      onQuickKey: (e) => {
        if (e.key === 'Enter' && this.addTicket(sel.id, { title: this.state.quickT })) this.setState({ quickT: '' })
      },
    }
  }

  editNote(k) {
    this.setState({ nk: { id: k.id, text: k.note || '' } })
    setTimeout(() => {
      const el = document.getElementById('knote')
      if (el) {
        el.focus()
        el.setSelectionRange(el.value.length, el.value.length)
      }
    }, 40)
  }

  saveNote() {
    this.setState((s) => {
      if (!s.nk) return {}
      const k = s.tickets.find((x) => x.id === s.nk.id),
        text = s.nk.text.trim()
      return !k || text === (k.note || '')
        ? { nk: null }
        : {
            nk: null,
            before: this.undoable(s),
            msg: 'Note saved on ' + this.keyOf(k) + '.',
            tickets: s.tickets.map((x) => (x.id === k.id ? { ...x, note: text } : x)),
          }
    })
  }

  noteVals(k) {
    const nk = this.state.nk,
      on = !!nk && nk.id === k.id
    return {
      still: on ? 'false' : 'true',
      noteOn: on,
      noteText: k.note || '',
      hasNote: !on && !!k.note,
      noNote: !on && !k.note,
      noteAria: 'Edit note on ' + k.title,
      noteAdd: 'Add a note to ' + k.title,
      editNote: () => this.editNote(k),
      noteVal: on ? nk.text : '',
      onNote: (e) => this.setState({ nk: { id: k.id, text: e.target.value } }),
      noteKey: (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          this.setState({ nk: null })
        } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) this.saveNote()
      },
      noteSave: () => this.saveNote(),
      hold: (e) => e.preventDefault(),
    }
  }

  planFor(on, date, at, len) {
    return {
      on,
      date: on === 'week' ? this.monday(date) : on === 'month' ? date.slice(0, 8) + '01' : date,
      ...(on === 'time' ? { at, len: len || 60 } : {}),
    }
  }

  clock(m) {
    return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60)
  }

  planEnd(p) {
    if (p.on === 'week') return addDays(p.date, 6)
    if (p.on === 'month') {
      const d = parse(p.date)
      return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))
    }
    return p.date
  }

  planText(p) {
    if (!p) return ''
    const t = this.state.today,
      day = p.date === t ? 'today' : p.date === addDays(t, 1) ? 'tomorrow' : WD[wdIdx(p.date)] + ' ' + nice(p.date)
    return p.on === 'time'
      ? day + ', ' + this.clock(p.at)
      : p.on === 'day'
        ? day
        : p.on === 'week'
          ? p.date === this.monday(t)
            ? 'this week'
            : 'week of ' + nice(p.date)
          : parse(p.date).toLocaleDateString('en-GB', { month: 'long' })
  }

  missed(k) {
    return !!k.plan && k.status !== 'done' && this.planEnd(k.plan) < this.state.today
  }

  pull(move, up) {
    const end = (e) => {
      document.removeEventListener('mousemove', move)
      document.removeEventListener('mouseup', end)
      up(e)
    }
    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', end)
  }

  sweep(e, d) {
    if (e.button || (e.target !== e.currentTarget && e.target.className !== 'nowl')) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect(),
      y = e.clientY,
      a = this.at(r, y - (r.height / 1440) * 15, 30)
    let g = { d, at: Math.min(a, 1410), len: 60 },
      far = false
    this.pull(
      (q) => {
        if (!far && Math.abs(q.clientY - y) < 6) return
        far = true
        const b = this.at(r, q.clientY, 15),
          at = Math.min(a, b),
          len = Math.max(15, Math.abs(b - a))
        if (at !== g.at || len !== g.len || !this.state.gh) {
          g = { d, at, len }
          this.setState({ gh: g })
        }
      },
      () => {
        this.setState({ gh: null })
        this.openTicket(null, this.newIn(), '', this.planFor('time', d, g.at, Math.min(g.len, 1440 - g.at)))
      },
    )
  }

  stretch(e, k) {
    if (e.button) return
    e.preventDefault()
    e.stopPropagation()
    const r = e.currentTarget.closest('.tcol').getBoundingClientRect(),
      p = k.plan
    let len = p.len
    this.pull(
      (q) => {
        const n = Math.max(15, this.at(r, q.clientY, 15) - p.at)
        if (n !== len) {
          len = n
          this.setState({ rs: { id: k.id, len } })
        }
      },
      () => {
        this.setState({ rs: null })
        if (len !== p.len) this.setPlan(k.id, { ...p, len })
      },
    )
  }

  hover(e, d) {
    if (!this._drag) return
    e.preventDefault()
    const k = this.state.tickets.find((x) => x.id === this._drag),
      at = Math.min(1425, this.at(e.currentTarget.getBoundingClientRect(), e.clientY - (this._grab || 0), 15)),
      len = (k && k.plan && k.plan.len) || 60,
      g = this.state.gh
    if (!g || g.d !== d || g.at !== at) this.setState({ gh: { d, at, len }, over: '' })
  }

  land() {
    const s = this.state,
      v = (s.planView || 'week') + (s.planView === 'day' ? s.pd : ''),
      box = document.getElementById('hours')
    if (box && this._seen !== v) {
      this._seen = v
      const now = new Date(),
        h = box.querySelector('.tcols').getBoundingClientRect().height / (box.getBoundingClientRect().width / box.offsetWidth || 1)
      box.scrollTop = Math.max(0, (Math.max(7, Math.min(now.getHours() - 2, 15)) / 24) * h)
      const t = [...box.querySelectorAll('.nowl')].find((x) => x.offsetParent),
        c = t && t.closest('.tcol')
      if (c && box.scrollWidth > box.clientWidth + 4)
        box.scrollLeft = Math.max(0, c.getBoundingClientRect().left - box.getBoundingClientRect().left - 56)
    }
    if (!box) this._seen = ''
  }

  hotkey(e) {
    const s = this.state
    if (s.tk || s.lOpen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
    const v = this.planVals(),
      k = { d: v.pviews[0].pick, w: v.pviews[1].pick, m: v.pviews[2].pick, t: v.pNow, n: v.pAdd, ArrowLeft: v.pPrev, ArrowRight: v.pNext }[e.key]
    if (k) {
      e.preventDefault()
      k()
    }
  }

  setPlan(id, plan) {
    this.setState((s) => {
      const k = s.tickets.find((x) => x.id === id)
      if (!k) return { over: '' }
      return {
        before: this.undoable(s),
        over: '',
        msg: this.keyOf(k) + (plan ? ' planned for ' + this.planText(plan) + '.' : ' is no longer planned.'),
        tickets: s.tickets.map((x) => (x.id === id ? { ...x, plan: plan || null } : x)),
      }
    })
  }

  grab(k) {
    const d = this.dragVals(k)
    return {
      drag: (e) => {
        const r = e.currentTarget.getBoundingClientRect()
        this._grab = k.plan && k.plan.on === 'time' && e.currentTarget.dataset.block ? e.clientY - r.top : 0
        d.drag(e)
        e.stopPropagation()
      },
      dragEnd: d.dragEnd,
    }
  }

  minuteAt(e, from, to, snap, off) {
    const r = e.currentTarget.getBoundingClientRect(),
      m = from + ((e.clientY - off - r.top) / r.height) * (to - from)
    return Math.max(from, Math.min(to - snap, Math.round(m / snap) * snap))
  }

  lanes(list) {
    const out = []
    let group = [],
      end = -1
    const flush = () => {
      const cols = []
      group.forEach((x) => {
        let c = cols.findIndex((q) => q <= x.p.at)
        if (c < 0) {
          c = cols.length
          cols.push(0)
        }
        cols[c] = x.p.at + Math.max(30, x.p.len)
        x.c = c
      })
      group.forEach((x) => out.push({ ...x, n: cols.length }))
      group = []
    }
    list
      .sort((a, b) => a.p.at - b.p.at || b.p.len - a.p.len)
      .forEach((x) => {
        if (group.length && x.p.at >= end) {
          flush()
          end = -1
        }
        group.push(x)
        end = Math.max(end, x.p.at + Math.max(30, x.p.len))
      })
    flush()
    return out
  }

  planVals() {
    const s = this.state,
      v = s.planView || 'week',
      a = s.pd,
      mon = this.monday(a),
      first = a.slice(0, 8) + '01',
      m = parse(first),
      shown = (id) => !s.hideT.includes(id),
      mine = s.tickets.filter((k) => shown(k.topic))
    const go = (by) => () =>
      this.setState({ pd: v === 'day' ? addDays(a, by) : v === 'week' ? addDays(a, by * 7) : iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) })
    const days = v === 'day' ? [a] : Array.from({ length: 7 }, (_, i) => addDays(mon, i)),
      tp = (k) => s.topics.find((t) => t.id === k.topic),
      doneOn = (k) => (k.status === 'done' ? iso(new Date(this.lastMove(k, 'done'))) : '')
    const item = (k, kind) => {
      const t = tp(k),
        late = this.missed(k),
        step = k.status === 'todo' ? 'Start' : k.status === 'doing' ? 'Complete' : 'Completed'
      return {
        ...this.grab(k),
        key: this.keyOf(k),
        title: k.title,
        hue: t ? this.hue(t) : 'var(--x554c5b)',
        cls: 'ev ' + (kind === 'due' ? 'due' + (k.due < s.today ? ' late' : '') : k.status + (late ? ' missed' : '')),
        open: (e) => {
          e.stopPropagation()
          this.openTicket(k)
        },
        aria: 'Open ' + this.keyOf(k) + ', ' + k.title,
        tag: kind === 'due' ? 'Due' : '',
        tagShow: kind === 'due' ? 'inline' : 'none',
        go: (e) => {
          e.stopPropagation()
          if (k.status !== 'done') this.move(k.id, k.status === 'todo' ? 'doing' : 'done')
        },
        goAria: k.status === 'done' ? this.keyOf(k) + ' is completed' : step + ' ' + this.keyOf(k),
        goTip: step,
        goCls: 'evgo ' + k.status,
        goShow: kind === 'due' ? 'none' : 'grid',
        tick: k.status === 'todo' ? '' : '✓',
      }
    }
    const loose = (d) =>
      mine
        .filter((k) => (k.plan && k.plan.on === 'day' && k.plan.date === d) || (!k.plan && doneOn(k) === d))
        .map((k) => item(k))
        .concat(
          mine
            .filter((k) => k.due === d && k.status !== 'done' && !(k.plan && k.plan.on !== 'week' && k.plan.on !== 'month' && k.plan.date === d))
            .map((k) => item(k, 'due')),
        )
    const timed = (d) => mine.filter((k) => k.plan && k.plan.on === 'time' && k.plan.date === d).map((k) => ({ k, p: k.plan }))
    const from = 0,
      to = 1440,
      span = to - from,
      now = new Date(),
      nowM = now.getHours() * 60 + now.getMinutes()
    const drop = (key, plan) => this.overVals(key, (id) => this.setPlan(id, plan)),
      keep = (id) => {
        const k = s.tickets.find((x) => x.id === id)
        return k && k.plan && k.plan.len ? k.plan.len : 60
      }
    const cols = days.map((d) => ({
      dragOver: (e) => this.hover(e, d),
      drop: (e) => {
        const at = this.minuteAt(e, from, to, 15, this._grab || 0)
        this.dropOn(e, (id) => this.setPlan(id, this.planFor('time', d, at, keep(id))))
        this.setState({ gh: null })
      },
      sweep: (e) => this.sweep(e, d),
      ghShow: s.gh && s.gh.d === d ? 'block' : 'none',
      ghTop: s.gh ? (s.gh.at / span) * 100 + '%' : '0',
      ghH: s.gh ? (Math.min(s.gh.len, 1440 - s.gh.at) / span) * 100 + '%' : '0',
      ghText: s.gh ? this.clock(s.gh.at) + '–' + this.clock(s.gh.at + s.gh.len) : '',
      cls: 'tcol' + (d === s.today ? ' now' : '') + '',
      nowShow: d === s.today && nowM >= from ? 'block' : 'none',
      nowTop: ((nowM - from) / span) * 100 + '%',
      evs: this.lanes(timed(d).map((x) => (s.rs && s.rs.id === x.k.id ? { ...x, p: { ...x.p, len: s.rs.len } } : x))).map(({ k, p, c, n }) => ({
        ...item(k),
        stretch: (e) => this.stretch(e, k),
        top: ((p.at - from) / span) * 100 + '%',
        h: (Math.min(Math.max(p.len, 30), to - p.at) / span) * 100 + '%',
        left: (c / n) * 100 + '%',
        w: 100 / n + '%',
        time: this.clock(p.at) + '–' + this.clock(p.at + p.len),
        size: p.len < 60 ? 'evin tiny' : p.len < 90 ? 'evin line' : 'evin',
      })),
    }))
    const lead = wdIdx(first),
      len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      end = v === 'day' ? a : v === 'week' ? addDays(mon, 6) : addDays(first, len - 1),
      start = v === 'day' ? a : v === 'week' ? mon : first
    const inRange = mine.filter(
        (k) =>
          k.plan &&
          k.plan.date <= end &&
          this.planEnd(k.plan) >= start &&
          (v === 'month' || k.plan.on !== 'month') &&
          (v !== 'day' || k.plan.on !== 'week'),
      ),
      mins = inRange.reduce((q, k) => q + (k.plan.len || 0), 0),
      dn = inRange.filter((k) => k.status === 'done').length
    const tray = v === 'day' ? null : { on: v, date: start },
      trayList = tray ? mine.filter((k) => k.plan && k.plan.on === v && k.plan.date === start) : [],
      wait = mine
        .filter((k) => k.status !== 'done' && (!k.plan || this.missed(k)))
        .sort((x, y) => this.missed(y) - this.missed(x) || ((x.due || '9') < (y.due || '9') ? -1 : 1))
    return {
      pviews: [
        ['Day', 'day'],
        ['Week', 'week'],
        ['Month', 'month'],
      ].map(([name, k]) => ({ name, on: v === k, cls: v === k ? 'chip on' : 'chip', pick: () => this.setState({ planView: k }) })),
      pPrev: go(-1),
      pNext: go(1),
      pNow: () => this.setState({ pd: s.today }),
      prevAria: 'Previous ' + v,
      nextAria: 'Next ' + v,
      pTitle:
        v === 'day'
          ? (a === s.today ? 'Today, ' : WD[wdIdx(a)] + ' ') + niceY(a)
          : v === 'week'
            ? nice(mon) + ' to ' + niceY(addDays(mon, 6))
            : m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      pSum: inRange.length
        ? plural(inRange.length, 'ticket') + ' planned' + (mins ? ', ' + hm(mins) : '') + (dn ? ', ' + dn + ' completed' : '')
        : 'Nothing planned yet',
      isGrid: v !== 'month',
      isMonth: v === 'month',
      gridCls: v === 'day' ? 'tgrid2 one' : 'tgrid2',
      pAdd: () =>
        this.openTicket(
          null,
          this.newIn(),
          '',
          this.planFor(v === 'month' ? 'month' : 'day', v === 'day' ? a : s.today >= start && s.today <= end ? s.today : start),
        ),
      hours: Array.from({ length: 24 }, (_, i) => ({ t: i ? this.clock(i * 60) : '' })),
      gridH: (span / 60) * 52 + 'px',
      cols,
      heads: days.map((d) => ({
        ...drop('d' + d, this.planFor('day', d)),
        name: WD[wdIdx(d)],
        n: parse(d).getDate(),
        cls: 'dhead' + (d === s.today ? ' now' : '') + (s.over === 'd' + d ? ' over' : ''),
        open: () => this.setState({ pd: d, planView: 'day' }),
        aria: 'Open ' + niceY(d),
        load: (() => {
          const q = timed(d).reduce((x, y) => x + y.p.len, 0)
          return q ? hm(q) : ''
        })(),
        evs: loose(d),
        add: () => this.openTicket(null, this.newIn(), '', this.planFor('day', d)),
        addAria: 'Add a ticket on ' + niceY(d),
      })),
      hasTray: !!tray,
      trayName: v === 'week' ? 'Any day this week' : 'Any day this month',
      trayCls: 'tray' + (s.over === 'tray' ? ' over' : ''),
      ...(tray ? { trayOver: drop('tray', tray).dragOver, trayDrop: drop('tray', tray).drop } : { trayOver: () => {}, trayDrop: () => {} }),
      tray: trayList.map((k) => item(k)),
      trayNone: !trayList.length,
      trayHint: 'Drop a ticket here if you have not picked a day yet.',
      wds: WD.map((l) => ({ l })),
      cells:
        v !== 'month'
          ? []
          : Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, i) => {
              const d = addDays(first, i - lead),
                ev = timed(d)
                  .sort((x, y) => x.p.at - y.p.at)
                  .map(({ k, p }) => ({ ...item(k), time: this.clock(p.at), timeShow: 'inline' }))
                  .concat(loose(d).map((x) => ({ ...x, time: x.tag, timeShow: x.tag ? 'inline' : 'none' }))),
                st = s.studied.reduce((q, x) => q + (x.date === d && shown(x.topic) ? x.min : 0), 0)
              return {
                ...this.overVals('m' + d, (id) => {
                  const k = s.tickets.find((x) => x.id === id),
                    p = k && k.plan
                  this.setPlan(id, p && p.on === 'time' ? { ...p, date: d } : this.planFor('day', d))
                }),
                n: parse(d).getDate(),
                min: st ? hm(st) : '',
                cls:
                  'mcell' + (d.slice(0, 7) !== first.slice(0, 7) ? ' out' : '') + (d === s.today ? ' now' : '') + (s.over === 'm' + d ? ' over' : ''),
                pick: () => this.setState({ pd: d, planView: 'day' }),
                aria: niceY(d) + ', ' + plural(ev.length, 'ticket') + '. Open day',
                evs: ev.slice(0, 4),
                rest: ev.length > 4 ? '+' + (ev.length - 4) + ' more' : '',
                restShow: ev.length > 4 ? 'block' : 'none',
              }
            }),
      ...this.railVals(mine, shown),
      railOpen: s.planRail !== false,
      railCls: 'pwrap' + (s.planRail === false ? ' full' : ''),
      flipRail: () => this.setState({ planRail: s.planRail === false }),
      railLabel: s.planRail === false ? 'Show side panel' : 'Hide side panel',
      isDay: v === 'day',
      ...this.dayVals(a, mine),
      waitCls: 'wait' + (s.over === 'wait' ? ' over' : ''),
      waitOver: this.overVals('wait', () => {}).dragOver,
      waitDrop: (e) =>
        this.dropOn(e, (id) => {
          const k = s.tickets.find((x) => x.id === id)
          if (k && k.plan) this.setPlan(id, null)
        }),
      waitN: String(wait.length),
      waitNone: !wait.length,
      waitHint: s.tickets.length ? 'Every open ticket has a place on your calendar.' : 'Create a ticket to start planning.',
      wait: wait.map((k) => ({
        ...item(k),
        sub: this.missed(k)
          ? 'Missed, was ' + this.planText(k.plan)
          : k.due
            ? (k.due < s.today ? 'Overdue, ' : 'Due ') + nice(k.due)
            : k.status === 'doing'
              ? 'In progress'
              : 'No due date',
        subCls: this.missed(k) || (k.due && k.due < s.today) ? 'due late' : 'due',
        cls: 'wcard ' + k.status,
        today: (e) => {
          e.stopPropagation()
          this.setPlan(k.id, this.planFor('day', s.today))
        },
      })),
    }
  }

  railVals(mine, shown) {
    const s = this.state,
      c = s.mm || s.pd.slice(0, 8) + '01',
      m = parse(c),
      lead = wdIdx(c),
      v = s.planView || 'week',
      mon = this.monday(s.pd),
      go = (by) => () => this.setState({ mm: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) }),
      busy = new Set(
        mine.flatMap((k) =>
          (k.plan && (k.plan.on === 'time' || k.plan.on === 'day') ? [k.plan.date] : []).concat(k.due && k.status !== 'done' ? [k.due] : []),
        ),
      )
    return {
      mmTitle: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      mmPrev: go(-1),
      mmNext: go(1),
      mmHead: WD.map((l) => ({ l: l[0] })),
      mmDays: Array.from({ length: 42 }, (_, i) => {
        const d = addDays(c, i - lead),
          on = v === 'day' ? d === s.pd : v === 'week' ? d >= mon && d <= addDays(mon, 6) : d.slice(0, 7) === s.pd.slice(0, 7)
        return {
          n: parse(d).getDate(),
          cls:
            'mmd' +
            (on ? ' on' : '') +
            (d === s.today ? ' now' : '') +
            (d.slice(0, 7) !== c.slice(0, 7) ? ' out' : '') +
            (busy.has(d) ? ' busy' : ''),
          aria: niceY(d) + (busy.has(d) ? ', has tickets' : ''),
          pick: () => this.setState({ pd: d, mm: null }),
        }
      }),
      tlist: s.topics
        .filter((t) => t.status !== 'done')
        .map((t) => {
          const on = shown(t.id),
            n = s.tickets.filter((k) => k.topic === t.id && k.status !== 'done').length
          return {
            title: t.title,
            on,
            n: String(n),
            cls: on ? 'tpick on' : 'tpick',
            box: on ? this.hue(t) : 'transparent',
            line: this.hue(t),
            flip: () => this.setState((q) => ({ hideT: on ? q.hideT.concat([t.id]) : q.hideT.filter((x) => x !== t.id) })),
          }
        }),
      someHidden: !!s.hideT.length,
      showAll: () => this.setState({ hideT: [] }),
    }
  }

  dayVals(a, mine) {
    const s = this.state,
      list = mine.filter((k) => k.plan && (k.plan.on === 'time' || k.plan.on === 'day') && k.plan.date === a),
      st = s.studied.filter((x) => x.date === a).reduce((q, x) => q + x.min, 0),
      end = addDays(a, 7),
      due = mine
        .filter((k) => k.due && k.status !== 'done' && k.due <= end)
        .sort((x, y) => (x.due < y.due ? -1 : 1))
        .slice(0, 6),
      sum = list.reduce((q, k) => q + (k.plan.len || 0), 0)
    return {
      dayFacts: [
        ['Planned', sum ? hm(sum) : 'None'],
        ['Completed', list.filter((k) => k.status === 'done').length + ' of ' + list.length],
        ['Studied', st ? hm(st) : 'None'],
      ].map(([l, v]) => ({ l, v })),
      dayDue: due.map((k) => ({
        title: k.title,
        sub: (k.due < s.today ? 'Overdue, ' : '') + (k.due === s.today ? 'Today' : nice(k.due)),
        cls: k.due < s.today ? 'due late' : 'due',
        hue: this.hue(s.topics.find((t) => t.id === k.topic)),
        open: () => this.openTicket(k),
      })),
      dueNone: !due.length,
    }
  }

  newIn() {
    const s = this.state,
      live = s.topics.filter((t) => t.status !== 'done')
    const seen = live.filter((t) => !s.hideT.includes(t.id))
    return (seen.find((t) => t.id === s.focus) || seen[0] || live[0] || s.topics[0] || {}).id
  }

  dialogPlan() {
    const f = this.state.tk
    if (!f) return { kWhen: [], kLens: [], kTopics: [] }
    const p = f.plan,
      base = (p && p.date) || this.state.today,
      put = (plan) => this.setState((q) => ({ tk: { ...q.tk, plan }, cal: null, kErr: '' })),
      on = p ? p.on : ''
    return {
      kTopics: this.state.topics.map((t) => ({ id: t.id, title: t.title })),
      kTopicId: f.topic,
      onKTopic: (e) => {
        const topic = e.target.value
        this.setState((q) => ({ tk: { ...q.tk, topic } }))
      },
      kNew: !f.id,
      kWhen: [
        ['Not planned', ''],
        ['At a time', 'time'],
        ['A day', 'day'],
        ['A week', 'week'],
        ['A month', 'month'],
      ].map(([name, k]) => ({
        name,
        on: on === k,
        cls: on === k ? 'chip on' : 'chip',
        pick: () => put(k ? this.planFor(k, base < this.state.today && !p ? this.state.today : base, (p && p.at) || 1080, p && p.len) : null),
      })),
      kPlanned: !!p,
      kTimed: on === 'time',
      kAt: on === 'time' ? this.clock(p.at) : '',
      onKAt: (e) => {
        const [h, m] = e.target.value.split(':').map(Number)
        if (h >= 0 && m >= 0) put({ ...p, at: h * 60 + m })
      },
      kLens:
        on === 'time'
          ? [...new Set([30, 45, 60, 90, 120, p.len])]
              .sort((x, y) => x - y)
              .map((n) => ({ name: hm(n), on: p.len === n, cls: p.len === n ? 'chip on' : 'chip', pick: () => put({ ...p, len: n }) }))
          : [],
      planLabel: on === 'week' ? 'Which week?' : on === 'month' ? 'Which month?' : 'Which day?',
      planDate: p
        ? on === 'week'
          ? 'Week of ' + niceY(p.date)
          : on === 'month'
            ? parse(p.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
            : p.date === this.state.today
              ? 'Today'
              : WD[wdIdx(p.date)] + ' ' + niceY(p.date)
        : '',
      planOpen: !!this.state.cal && this.state.calFor === 'plan',
      dueOpen: !!this.state.cal && this.state.calFor !== 'plan',
      togglePlan: () => this.setState({ calFor: 'plan', cal: this.state.cal && this.state.calFor === 'plan' ? null : base.slice(0, 8) + '01' }),
      toggleDue: () =>
        this.setState({ calFor: 'due', cal: this.state.cal && this.state.calFor !== 'plan' ? null : (f.due || this.state.today).slice(0, 8) + '01' }),
    }
  }

  openTopicFirst() {
    this.setState({ tk: null })
    go('/learning/topics')
  }

  ticketVals() {
    const s = this.state,
      f = s.tk,
      out = { kOpen: !!f && !s.lOpen }
    if (!f) return { ...out, kHist: [], kSteps: [] }
    const k = s.tickets.find((x) => x.id === f.id),
      set = (n) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ kErr: '', tk: { ...q.tk, [n]: v } }))
      },
      st = k ? k.status : f.status,
      tp = s.topics.find((t) => t.id === f.topic),
      mins = k ? this.studiedFor(k.id) : 0
    return {
      ...out,
      kHead: k ? this.keyOf(k) : 'New ticket',
      kTopic: tp ? tp.title : '',
      kTitle: f.title,
      onKTitle: set('title'),
      kNote: f.note,
      onKNote: set('note'),
      onKKey: (e) => {
        if (e.key === 'Enter') this.saveTicket()
      },
      kErr: s.kErr,
      kSave: () => this.saveTicket(),
      kSaveLabel: k ? 'Save' : 'Create ticket',
      kClose: () => this.setState({ tk: null, cal: null }),
      kShade: (e) => {
        if (e.target === e.currentTarget) this.setState({ tk: null, cal: null })
      },
      kSteps: Object.keys(STEPS).map((id) => ({
        name: STEPS[id],
        on: st === id,
        cls: st === id ? 'chip on' : 'chip',
        pick: () => (k ? this.move(k.id, id) : this.setState((q) => ({ tk: { ...q.tk, status: id } }))),
      })),
      kIs: !!k,
      kBusy: k && this.busy(k) ? this.dur(this.busy(k)) : 'Not started',
      kMins: mins ? hm(mins) : 'None yet',
      k15: () => this.addTime(k.topic, k.id, 15),
      k30: () => this.addTime(k.topic, k.id, 30),
      kLog: () => this.openLog({ topic: k.topic, ticket: k.id }),
      kHist: k
        ? k.log
            .map((x, i) => ({
              what: i ? 'Moved to ' + STEPS[x.to] : 'Created',
              at: this.stamp(x.at),
              cls: 'hdot ' + (i ? x.to : ''),
              stay: x.to === 'doing' ? 'for ' + this.dur((k.log[i + 1] ? k.log[i + 1].at : Date.now()) - x.at) : '',
            }))
            .reverse()
        : [],
      kDelete: () =>
        s.kSure
          ? this.setState((q) => ({
              before: this.undoable(q),
              msg: this.keyOf(k) + ' deleted.',
              tickets: q.tickets.filter((x) => x.id !== k.id),
              studied: q.studied.map((x) => (x.ticket === k.id ? { ...x, ticket: '' } : x)),
              timer: q.timer && q.timer.ticket === k.id ? { ...q.timer, ticket: '' } : q.timer,
              tk: null,
            }))
          : this.setState({ kSure: true }),
      kDelLabel: s.kSure ? 'Click again to delete' : 'Delete',
    }
  }

  topicVals(sel) {
    if (!sel) return { hasTopic: false }
    const s = this.state,
      t = sel,
      mine = s.tickets.filter((k) => k.topic === t.id),
      done = mine.filter((k) => k.status === 'done').length,
      open = mine.length - done,
      sess = s.studied.filter((x) => x.topic === t.id),
      mon = this.monday(s.today),
      sum = (l) => l.reduce((a, x) => a + x.min, 0),
      week = sum(sess.filter((x) => x.date >= mon)),
      tm = s.timer,
      tk = tm && s.tickets.find((x) => x.id === tm.ticket),
      tt = tm && s.topics.find((x) => x.id === tm.topic),
      sec = Math.floor(this.spent(tm) / 1000),
      hrs = Math.floor(sec / 3600),
      fin = t.status === 'done'
    return {
      hasTopic: true,
      tpTitle: t.title,
      tpSource: [t.source, t.why].filter(Boolean).join('. ') || 'No source added',
      tpEdit: () => this.openTopic(t),
      tpMain: mine.length ? done + ' of ' + plural(mine.length, 'ticket') + ' completed' : 'No tickets yet',
      tpW: mine.length ? (done / mine.length) * 100 + '%' : '0%',
      tpTime: hm(week) + (num(t.week) ? ' of ' + hm(num(t.week)) : '') + ' this week, ' + hm(sum(sess)) + ' in total',
      tpHint: fin
        ? 'You completed this topic on ' + nice(t.finished) + '.'
        : s.doneSure
          ? plural(open, 'ticket') + ' still open. Click again to complete the topic anyway.'
          : mine.length && !open
            ? 'Every ticket is completed. The topic stays open until you mark it completed.'
            : '',
      tpHintShow: fin || s.doneSure || (mine.length && !open) ? 'block' : 'none',
      tpLive: !fin,
      tpDone: fin,
      finLabel: s.doneSure ? 'Yes, complete it' : 'Mark topic completed',
      finCls: !fin && mine.length && !open ? 'btn btn-main' : 'btn',
      finTopic: () =>
        open && !s.doneSure
          ? this.setState({ doneSure: true })
          : this.setState((q) => ({
              before: this.undoable(q),
              msg: t.title + ' is completed.',
              doneSure: false,
              tab: 'done',
              focus: t.id,
              topics: q.topics.map((x) => (x.id === t.id ? { ...x, status: 'done', finished: q.today } : x)),
            })),
      openAgain: () =>
        this.setState((q) => ({
          before: this.undoable(q),
          msg: t.title + ' is open again.',
          tab: 'now',
          focus: t.id,
          topics: q.topics.map((x) => (x.id === t.id ? { ...x, status: 'now', finished: '' } : x)),
        })),
      newTicket: () => this.openTicket(null, t.id),
      timerRun: !!tm && !tm.done,
      clock: tm ? (hrs ? hrs + ':' : '') + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60) : '',
      clockNote: tm ? (tm.on ? 'Studying ' : 'Paused, ') + (tk ? this.keyOf(tk) + ' ' + tk.title : tt ? tt.title : '') : '',
      pause: () => this.pauseTimer(),
      pauseLabel: tm && tm.on ? 'Pause' : 'Resume',
      stop: () => this.stopTimer(),
      dropTimer: () => this.setState({ timer: null }),
    }
  }

  // minutes for a height on the page, snapped
  at(r, y, snap) {
    return Math.max(0, Math.min(1440, Math.round((((y - r.top) / r.height) * 1440) / snap) * snap))
  }

  settle() {
    clearTimeout(this._land)
    this._land = setTimeout(() => this.land(), 40)
    const s = this.state
    const m = s.msg + (s.before ? s.before.tickets.length : '')
    if (m !== this._note) {
      this._note = m
      clearTimeout(this._hush)
      if (s.msg) this._hush = setTimeout(() => this.setState({ msg: '', before: null }), 8000)
    }
  }

  // sessions and timer
  setLog(p) {
    this.setState((s) => ({ lf: { ...s.lf, ...p }, lErr: '' }))
  }
}
