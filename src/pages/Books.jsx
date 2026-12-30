import { Go } from '../app/Go'
import { nid, num, niceY, plural, WD, parse, wdIdx, iso, addDays, nice, COVERS, ART, diff, goalText, big } from '../design/core'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Books.css?inline'

export default class Books extends Shared {
  static stores = { main: null }
  constructor(props) {
    super(props)
    const v = this.common(this.fromStore())
    this.state = { ...v, ...this.freshUi(v.today) }
  }
  mounted() {
    this._away = (e) => {
      if ((this.state.cal || this.state.menu) && !(e.target.closest && e.target.closest('.dfield'))) this.setState({ cal: null, menu: false })
    }
    document.addEventListener('mousedown', this._away)
  }
  unmounted() {
    document.removeEventListener('mousedown', this._away)
  }

  setLog(p) {
    this.setState((s) => ({ lf: { ...s.lf, ...p }, lErr: '' }))
  }

  pageVals() {
    const s = this.state,
      b = s.books.find((x) => x.id === s.focus)
    const addQuote = () => {
      const t = s.newQuote.trim()
      if (t) {
        this.setBook(b.id, {
          quotes: b.quotes.concat([{ id: nid(), text: t, page: String(num(s.quotePage) || ''), thought: s.quoteThought.trim(), date: s.today }]),
        })
        this.setState({ newQuote: '', quotePage: '', quoteThought: '' })
      }
    }
    return {
      ...this.logVals(),
      ...this.calVals(),
      ...this.weekCard(),
      ...this.shelfVals(),
      ...this.logList(),
      ...this.bookForm(),
      hasFocus: !!b,
      closeNotes: () => this.setState({ focus: null }),
      fTitle: b ? b.title : '',
      notes: b ? b.notes : '',
      onNotes: (e) => this.setBook(b.id, { notes: e.target.value }),
      quotes: b
        ? b.quotes.map((q) => ({
            text: q.text,
            thought: q.thought,
            hasThought: !!q.thought,
            about: (num(q.page) ? 'Page ' + q.page + ', ' : '') + 'saved ' + niceY(q.date),
            remove: () => this.setBook(b.id, { quotes: b.quotes.filter((x) => x.id !== q.id) }),
          }))
        : [],
      newQuote: s.newQuote,
      quoteMore: !!s.newQuote.trim(),
      quotePage: s.quotePage,
      onQuotePage: (e) => this.setState({ quotePage: e.target.value }),
      quoteThought: s.quoteThought,
      onQuoteThought: (e) => this.setState({ quoteThought: e.target.value }),
      onQuote: (e) => this.setState({ newQuote: e.target.value }),
      onQuoteKey: (e) => {
        if (e.key === 'Enter') addQuote()
      },
      addQuote,
      stars: !b
        ? []
        : [1, 2, 3, 4, 5].map((n) => ({
            on: !!b && n <= b.rating,
            cls: b && n <= b.rating ? 'star on' : 'star',
            aria: plural(n, 'star'),
            pick: () => this.setBook(b.id, { rating: b.rating === n ? 0 : n }),
          })),
    }
  }

  calVals() {
    const s = this.state,
      c = s.cal,
      f = s.lf,
      out = {
        calOpen: !!c,
        toggleCal: () => this.setState({ cal: c ? null : f.date.slice(0, 8) + '01', menu: false }),
        dateText: f.date === s.today ? 'Today' : niceY(f.date),
        dateAria: 'Date, ' + niceY(f.date),
        weekdays: WD.map((l) => ({ l })),
        calDays: [],
      }
    if (!c) return out
    const m = parse(c),
      lead = wdIdx(c),
      len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      move = (by) => () => this.setState({ cal: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) })
    const pick = (d) => {
      this.setLog({ date: d })
      this.setState({ cal: null })
    }
    return {
      ...out,
      calMonth: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      calPrev: move(-1),
      calNext: move(1),
      calKey: (e) => {
        if (e.key === 'Escape') this.setState({ cal: null })
      },
      calToday: () => pick(s.today),
      calNote: 'When did you read?',
      calDays: Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, i) => {
        const d = addDays(c, i - lead),
          on = d === f.date
        return {
          n: parse(d).getDate(),
          on,
          off: d > s.today,
          aria: niceY(d),
          pick: () => pick(d),
          cls: 'pd' + (d.slice(0, 7) !== c.slice(0, 7) ? ' out' : '') + (d === s.today ? ' now' : '') + (on ? ' sel' : ''),
        }
      }),
    }
  }

  freshUi(today) {
    return {
      lf: this.blankLog(today),
      bf: null,
      bErr: '',
      bSure: false,
      msg: '',
      lErr: '',
      lOpen: false,
      q: {},
      qu: {},
      qErr: {},
      before: null,
      cal: null,
      menu: false,
      tab: 'want',
      more: false,
      wk0: this.monday(today),
      focus: null,
      newQuote: '',
      quotePage: '',
      quoteThought: '',
    }
  }

  blankLog(date) {
    return { id: '', unit: (this.state && this.state.lf && this.state.lf.unit) || 'pages', n: '', now: null, date, note: '', total: '' }
  }

  logBook() {
    const s = this.state,
      x = s.lf.id && s.sessions.find((q) => q.id === s.lf.id)
    return (x && s.books.find((b) => b.id === x.book)) || this.currentBook()
  }

  setBook(id, p) {
    this.setState((s) => ({ books: s.books.map((b) => (b.id === id ? { ...b, ...p } : b)) }))
  }

  saveLog(f = this.state.lf, b0 = this.logBook(), quick = false) {
    const s = this.state,
      one = f.unit === 'pages' ? 'page' : 'chapter',
      fail = (t) => this.setState(quick ? { qErr: { [b0.id]: t } } : { lErr: t })
    const total = num(b0[f.unit]) || Math.round(num(f.total) || 0),
      n = Math.round(num(f.n) || 0)
    if (!total) return fail('Enter how many ' + f.unit + ' the book has.')
    if (!n)
      return fail(
        f.now
          ? num(f.now)
            ? 'You were already on ' + one + ' ' + this.at(b0, f.unit, f.id || 'none') + '. To go back, edit the entry in your log.'
            : 'Enter the ' + one + ' you are on.'
          : 'Enter how many ' + f.unit + ' you read.',
      )
    const b = { ...b0, [f.unit]: String(total) },
      cur = this.at(b, f.unit, f.id || 'none')
    if (cur + n > total) return fail('That goes past the end. This book has ' + plural(total, one) + '.')
    const item = { id: f.id || nid(), book: b.id, date: f.date, unit: f.unit, n, note: f.note.trim() }
    const sessions = f.id ? s.sessions.map((x) => (x.id === f.id ? item : x)) : s.sessions.concat([item])
    const books = this.settle(
        s.books.map((x) => (x.id === b.id ? b : x)),
        sessions,
      ),
      done = books.find((x) => x.id === b.id).status === 'done'
    this.setState({
      sessions,
      books,
      lf: this.blankLog(s.today),
      wk0: this.monday(f.date),
      lErr: '',
      lOpen: false,
      q: { ...s.q, [b.id]: '' },
      qErr: {},
      focus: done ? b.id : s.focus,
      tab: done ? 'done' : s.tab,
      msg: done
        ? 'You finished ' + b.title + '. Rate it below.'
        : f.id
          ? 'Entry updated.'
          : 'Logged ' + plural(n, one) + ' of ' + b.title + (f.date === s.today ? ' for today.' : ' for ' + nice(f.date) + '.'),
      before: { sessions: s.sessions, books: s.books },
    })
  }

  deleteLog() {
    const s = this.state,
      sessions = s.sessions.filter((x) => x.id !== s.lf.id)
    this.setState({
      sessions,
      books: this.settle(s.books, sessions),
      lf: this.blankLog(s.today),
      msg: 'Entry deleted.',
      lErr: '',
      lOpen: false,
      before: { sessions: s.sessions, books: s.books },
    })
  }

  openBook(b) {
    this.setState({
      bErr: '',
      bSure: false,
      bf: b ? { ...b } : { id: '', title: '', author: '', pages: '', chapters: '', at: '', shelf: 'reading', img: '' },
    })
    setTimeout(() => {
      const el = document.getElementById('bookform')
      if (el) el.scrollIntoView({ block: 'nearest' })
    }, 0)
  }

  saveBook() {
    const s = this.state,
      f = s.bf,
      title = f.title.trim(),
      whole = (v) => (num(v) ? String(Math.round(num(v))) : ''),
      pages = whole(f.pages),
      chapters = whole(f.chapters),
      unit = pages ? 'pages' : 'chapters'
    const fail = (bErr) => this.setState({ bErr })
    if (!title) return fail('Give the book a title.')
    if (!pages && !chapters) return fail('Enter how many pages or chapters it has.')
    if (f.id) {
      const old = s.books.find((b) => b.id === f.id),
        next = { ...old, title, author: f.author.trim(), pages, chapters, img: f.img || '' }
      if ((old.base && !num(next[old.baseUnit])) || s.sessions.some((x) => x.book === f.id && !num(next[x.unit])))
        return fail('You have reading logged in ' + (pages ? 'chapters' : 'pages') + ', so keep that number.')
      if (old.status === 'done') next.forced = true
      else if (this.rawFrac(next, s.sessions) > 1.001) return fail('You have already logged more than that.')
      this.setState({
        books: this.settle(
          s.books.map((b) => (b.id === f.id ? next : b)),
          s.sessions,
        ),
        bf: null,
      })
      return
    }
    const base = Math.round(num(f.at) || 0),
      total = num(pages || chapters)
    if (base >= total) return fail('Your current ' + (pages ? 'page' : 'chapter') + ' should be before the last one.')
    const b = {
      id: nid(),
      title,
      author: f.author.trim(),
      pages,
      chapters,
      base,
      baseUnit: unit,
      status: f.shelf,
      finished: '',
      forced: false,
      rating: 0,
      quotes: [],
      notes: '',
      img: f.img || '',
      cover: s.books.length % COVERS.length,
    }
    this.setState({
      books: s.books.concat([b]),
      bf: null,
      tab: f.shelf === 'want' ? 'want' : s.tab,
      ...(f.shelf === 'reading' ? { readBook: b.id, lf: { ...this.blankLog(s.today), unit } } : {}),
    })
  }

  finishBook() {
    const s = this.state
    this.setBook(s.bf.id, { status: 'done', forced: true, finished: s.today })
    this.setState({ bf: null, tab: 'done', focus: s.bf.id })
  }

  deleteBook() {
    const s = this.state
    if (!s.bSure) {
      this.setState({ bSure: true })
      return
    }
    this.setState({
      books: s.books.filter((b) => b.id !== s.bf.id),
      sessions: s.sessions.filter((x) => x.book !== s.bf.id),
      bf: null,
      focus: null,
      before: null,
      msg: '',
      lf: this.blankLog(s.today),
    })
  }

  pickBook(b) {
    this.setState((s) => ({
      readBook: b.id,
      focus: b.id,
      menu: false,
      msg: '',
      before: null,
      lf: { ...this.blankLog(s.today), unit: num(b[s.lf.unit]) ? s.lf.unit : num(b.pages) ? 'pages' : 'chapters' },
    }))
  }

  openNotes(b) {
    this.setState({ focus: b.id, newQuote: '' })
    setTimeout(() => {
      const el = document.getElementById('booknotes')
      if (el) el.scrollIntoView({ block: 'nearest' })
    }, 0)
  }

  coverBg(b) {
    return b.img ? 'center / cover no-repeat url("' + b.img + '")' : ART[b.cover % ART.length] + ', ' + COVERS[b.cover]
  }

  card(b) {
    const s = this.state,
      both = num(b.pages) && num(b.chapters),
      unit = s.qu[b.id] || (num(b.pages) ? 'pages' : 'chapters'),
      one = unit === 'pages' ? 'page' : 'chapter',
      cur = this.at(b, unit),
      v = s.q[b.id] || ''
    const recent =
        s.sessions.filter((x) => x.book === b.id && diff(x.date, s.today) < 14).reduce((a, x) => a + (num(b[x.unit]) ? x.n / num(b[x.unit]) : 0), 0) /
        14,
      days = recent ? Math.ceil((1 - this.frac(b)) / recent) : 0
    const save = () =>
      this.saveLog(
        { id: '', unit, n: String(Math.max(0, Math.round(num(v) || 0) - cur) || ''), now: v || ' ', date: s.today, note: '', total: '' },
        b,
        true,
      )
    return {
      title: b.title,
      author: b.author,
      bg: this.coverBg(b),
      words: b.img ? 'none' : 'flex',
      where: (unit === 'pages' ? 'Page ' : 'Chapter ') + cur + ' of ' + b[unit],
      pct: Math.round(this.frac(b) * 100) + '%',
      pace: days && days < 100 ? 'About ' + plural(days, 'day') + ' left' : 'No recent reading',
      label: "I'm on " + one,
      aria: b.title + ', ' + one + ' you are on',
      v,
      hint: '',
      onV: (e) => {
        const t = e.target.value
        this.setState((q) => ({ q: { ...q.q, [b.id]: t }, qErr: {}, msg: '', before: null }))
      },
      onKey: (e) => {
        if (e.key === 'Enter') save()
      },
      save,
      err: s.qErr[b.id] || '',
      swap: () => this.setState({ qu: { ...s.qu, [b.id]: unit === 'pages' ? 'chapters' : 'pages' }, q: { ...s.q, [b.id]: '' }, qErr: {} }),
      swapLabel: 'Log ' + (unit === 'pages' ? 'chapters' : 'pages'),
      swapShow: both ? 'visible' : 'hidden',
      edit: () => this.openBook(b),
      pick: () => this.openNotes(b),
    }
  }

  logVals() {
    const s = this.state,
      f = s.lf,
      b = this.logBook(),
      reading = s.books.filter((x) => x.status === 'reading')
    const base = {
      hasBook: !!b,
      noBook: !b,
      logTitle: f.id ? 'Edit entry' : 'Log another day',
      lOpen: s.lOpen && !!b,
      lErr: s.lErr,
      menuBooks: [],
      units: [],
      quicks: [],
      msg: s.msg,
      canUndo: !!s.before,
      undo: () => this.setState({ ...s.before, before: null, msg: 'Undone.' }),
      lEditing: !!f.id,
      openLog: () => this.setState({ lOpen: true, lErr: '', msg: '', before: null }),
      hasCards: reading.length > 0,
      cards: reading.map((x) => this.card(x)),
    }
    if (!b) return base
    const cur = this.at(b, f.unit, f.id || 'none'),
      total = num(b[f.unit]),
      one = f.unit === 'pages' ? 'page' : 'chapter',
      left = total ? total - cur : 0
    const add = (k) => () => this.setLog({ n: String((num(f.n) || 0) + k), now: null })
    return {
      ...base,
      curTitle: b.title,
      menuOpen: s.menu,
      menuAria: 'Book, ' + b.title,
      toggleMenu: () => this.setState({ menu: !s.menu, cal: null }),
      menuKey: (e) => {
        if (e.key === 'Escape') this.setState({ menu: false })
      },
      menuBooks: reading.map((x) => ({
        title: x.title,
        where: this.where(x),
        on: x.id === b.id,
        mark: x.id === b.id ? '✓' : '',
        pick: () => this.pickBook(x),
      })),
      units: [
        ['Pages', 'pages'],
        ['Chapters', 'chapters'],
      ].map(([name, k]) => ({
        name,
        on: f.unit === k,
        cls: f.unit === k ? 'chip on' : 'chip',
        pick: () => this.setLog({ unit: k, n: '', now: null }),
      })),
      needTotal: !total,
      totalLabel: 'How many ' + f.unit + ' does this book have?',
      lTotal: f.total,
      onLTotal: (e) => this.setLog({ total: e.target.value }),
      nLabel: (f.unit === 'pages' ? 'Pages' : 'Chapters') + ' read',
      nowLabel: 'Now on ' + one,
      nowHint: 'Was ' + cur,
      lN: f.n,
      lNow: f.now ?? (num(f.n) ? String(cur + Math.round(num(f.n))) : ''),
      onLN: (e) => this.setLog({ n: e.target.value, now: null }),
      onLNow: (e) => {
        const v = e.target.value,
          d = Math.round((num(v) || 0) - cur)
        this.setLog({ now: v, n: d > 0 ? String(d) : '' })
      },
      quicks: (f.unit === 'pages' ? [5, 10, 25] : [1, 2, 3])
        .map((k) => ({ name: '+' + k, pick: add(k) }))
        .concat(left > 0 ? [{ name: 'Finished the book', pick: () => this.setLog({ n: String(left), now: null }) }] : []),
      lNote: f.note,
      onLNote: (e) => this.setLog({ note: e.target.value }),
      onLKey: (e) => {
        if (e.key === 'Enter') this.saveLog()
      },
      saveLog: () => this.saveLog(),
      saveLabel: f.id ? 'Save entry' : 'Log reading',
      cancelLog: () => this.setState({ lf: this.blankLog(s.today), lOpen: false, lErr: '', cal: null }),
      deleteLog: () => this.deleteLog(),
      editBook: () => this.openBook(b),
    }
  }

  weekCard() {
    const s = this.state,
      days = WD.map((_, i) => addDays(s.wk0, i)),
      v = days.map((d) => this.pagesOn(d)),
      ch = days.map((d) => s.sessions.reduce((a, x) => a + (x.date === d && x.unit === 'chapters' ? x.n : 0), 0))
    const goal = num(s.readGoal.day),
      top = Math.max(goal || 0, 20, ...v),
      total = v.reduce((a, x) => a + x, 0),
      now = this.monday(s.today),
      hit = v.filter((x) => goal && x >= goal).length,
      read = new Set(s.sessions.map((x) => x.date))
    let d = read.has(s.today) ? s.today : addDays(s.today, -1),
      run = 0
    while (read.has(d)) {
      run++
      d = addDays(d, -1)
    }
    return {
      weekTitle: s.wk0 === now ? 'This week' : nice(s.wk0) + ' to ' + nice(days[6]),
      weekPrev: () => this.setState({ wk0: addDays(s.wk0, -7) }),
      weekNext: () => this.setState({ wk0: addDays(s.wk0, 7) }),
      weekLast: s.wk0 >= now,
      weekPages: plural(total, 'page'),
      hitText: 'Goal met' + (hit ? ', ' + plural(hit, 'day') : ''),
      goalText: goalText(s.readGoal.day, 'pages'),
      yearNote: num(s.readGoal.year) ? 'this year, goal ' + num(s.readGoal.year) : 'this year',
      streak: plural(run, 'day'),
      monthPages: big(s.sessions.reduce((a, x) => a + (x.date.slice(0, 7) === s.today.slice(0, 7) ? this.pagesOf(x) : 0), 0)),
      yearBooks: plural(this.booksThisYear(), 'book'),
      bars: days.map((x, i) => ({
        label: WD[i],
        total: v[i] ? String(v[i]) : ch[i] ? ch[i] + ' ch' : '',
        h: v[i] ? (v[i] / top) * 100 + '%' : ch[i] ? '25%' : '0%',
        bg: goal && v[i] >= goal ? 'var(--acc)' : 'var(--acc2)',
        off: x > s.today,
        ring: s.lOpen && x === s.lf.date ? 'inset 0 0 0 1.5px #554c5b' : 'none',
        color: x === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)',
        weight: x === s.today ? 700 : 500,
        aria: WD[i] + ' ' + nice(x) + ': ' + plural(v[i], 'page') + '. Log for this day',
        pick: () => this.setState({ lf: this.blankLog(x), lOpen: true, lErr: '', msg: '', before: null }),
      })),
    }
  }

  shelfVals() {
    const s = this.state,
      list = s.books.filter((b) => b.status === s.tab)
    if (s.tab === 'done') list.sort((a, b) => (a.finished < b.finished ? 1 : -1))
    return {
      tabs: [
        ['Want to read', 'want'],
        ['Finished', 'done'],
      ].map(([n, k]) => ({
        name: n + ' ' + s.books.filter((b) => b.status === k).length,
        on: s.tab === k,
        cls: s.tab === k ? 'chip on' : 'chip',
        pick: () => this.setState({ tab: k }),
      })),
      shelfEmpty: !list.length,
      emptyText: s.tab === 'want' ? 'Nothing waiting. Add books you want to read next.' : 'Books you finish will show up here.',
      shelf: list.map((b) => ({
        title: b.title,
        author: b.author,
        bg: this.coverBg(b),
        words: b.img ? 'none' : 'flex',
        aria: 'Edit ' + b.title,
        edit: () => this.openBook(b),
        pick: () => this.openNotes(b),
        sub: s.tab === 'want' ? (num(b.pages) ? b.pages + ' pages' : b.chapters + ' chapters') : 'Finished ' + nice(b.finished),
        rated: s.tab === 'done' ? '★'.repeat(b.rating) + '☆'.repeat(5 - b.rating) : '',
        ratedShow: s.tab === 'done' ? 'block' : 'none',
        startShow: s.tab === 'want' ? 'block' : 'none',
        start: () => {
          this.setBook(b.id, { status: 'reading' })
          this.setState({ readBook: b.id, msg: b.title + ' is in Reading now.', before: null })
        },
      })),
    }
  }

  logList() {
    const s = this.state,
      order = s.sessions.map((x, i) => ({ x, i })).sort((a, b) => (a.x.date === b.x.date ? a.i - b.i : a.x.date < b.x.date ? -1 : 1)),
      at = {}
    const all = order
      .map(({ x }) => {
        const b = s.books.find((q) => q.id === x.book),
          t = b && num(b[x.unit]),
          one = x.unit === 'pages' ? 'page' : 'chapter'
        if (b) {
          if (at[b.id] == null) at[b.id] = num(b[b.baseUnit]) ? b.base / num(b[b.baseUnit]) : 0
          if (t) at[b.id] += x.n / t
        }
        return {
          date: x.date === s.today ? 'Today' : nice(x.date),
          title: b ? b.title : 'No book chosen',
          sub: [b && t && 'To ' + one + ' ' + Math.round(at[b.id] * t), x.note].filter(Boolean).join('. '),
          amount: plural(x.n, one),
          aria: 'Edit entry, ' + nice(x.date),
          edit: () => {
            if (!b) return
            this.setState({
              lf: { id: x.id, unit: x.unit, n: String(x.n), now: null, date: x.date, note: x.note, total: '' },
              lOpen: true,
              lErr: '',
              msg: '',
              before: null,
              cal: null,
              menu: false,
            })
            setTimeout(() => {
              const c = document.getElementById('logcard')
              if (c) c.scrollIntoView({ block: 'nearest' })
            }, 0)
          },
        }
      })
      .reverse()
    return {
      entries: s.more ? all : all.slice(0, 5),
      noEntries: !all.length,
      canMore: all.length > 5,
      moreLabel: s.more ? 'Show less' : 'Show all ' + all.length,
      toggleMore: () => this.setState({ more: !s.more }),
    }
  }

  bookForm() {
    const s = this.state,
      f = s.bf || { title: '', author: '', pages: '', chapters: '', at: '' },
      set = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ bErr: '', bf: { ...q.bf, [k]: v } }))
      }
    return {
      bOpen: !!s.bf,
      bNew: !f.id,
      bEditing: !!f.id,
      bTitleText: f.id ? 'Edit book' : 'Add a book',
      bTitle: f.title,
      onBTitle: set('title'),
      bAuthor: f.author,
      onBAuthor: set('author'),
      bPages: f.pages,
      onBPages: set('pages'),
      bChapters: f.chapters,
      onBChapters: set('chapters'),
      bAt: f.at || '',
      onBAt: set('at'),
      bAtLabel: num(f.chapters) && !num(f.pages) ? 'Already on chapter' : 'Already on page',
      bShelves: [
        ['Reading now', 'reading'],
        ['Want to read', 'want'],
      ].map(([name, k]) => ({
        name,
        on: f.shelf === k,
        cls: f.shelf === k ? 'chip on' : 'chip',
        pick: () => this.setState({ bf: { ...f, shelf: k } }),
      })),
      bPhotoLabel: f.img ? 'Change cover' : 'Add cover photo',
      bHasImg: !!f.img,
      bNoImg: () => this.setState({ bf: { ...f, img: '' } }),
      onBPhoto: (e) =>
        this.image(
          e,
          420,
          (img) => this.setState((q) => (q.bf ? { bErr: '', bf: { ...q.bf, img } } : {})),
          () => this.setState({ bErr: 'That photo could not be opened. Try a JPG or PNG.' }),
        ),
      bCanFinish: !!f.id && f.status !== 'done',
      bFinish: () => this.finishBook(),
      bDelete: () => this.deleteBook(),
      bDeleteLabel: s.bSure ? 'Click again to delete the book and its log' : 'Delete book',
      bError: s.bErr,
      bCancel: () => this.setState({ bf: null }),
      bSave: () => this.saveBook(),
      bSaveLabel: f.id ? 'Save changes' : 'Add book',
      onBKey: (e) => {
        if (e.key === 'Enter') this.saveBook()
      },
      newBook: () => this.openBook(null),
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} />
        <div className="pg-Reading main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px', marginBottom: '20px' }}>
            <h1 className="h1">{'Books'}</h1>
            <button className="btn btn-main end" onClick={v.newBook}>
              {'+ Add a book'}
            </button>
          </header>
          {v.bOpen ? (
            <>
              <section className="glass card" id="bookform" style={{ marginBottom: 'var(--gap)' }}>
                <div className="head">
                  <h2 className="h2">{v.bTitleText}</h2>
                </div>
                <div className="bform">
                  <label>
                    <span className="lab">{'Title'}</span>
                    <input className="in" type="text" value={v.bTitle} onChange={v.onBTitle} onKeyDown={v.onBKey} />
                  </label>{' '}
                  <label>
                    <span className="lab">{'Author'}</span>
                    <input className="in" type="text" placeholder="Optional" value={v.bAuthor} onChange={v.onBAuthor} onKeyDown={v.onBKey} />
                  </label>{' '}
                  <label>
                    <span className="lab">{'Pages'}</span>
                    <input className="in" type="text" inputMode="numeric" value={v.bPages} onChange={v.onBPages} onKeyDown={v.onBKey} />
                  </label>{' '}
                  <label>
                    <span className="lab">{'Chapters'}</span>
                    <input className="in" type="text" inputMode="numeric" value={v.bChapters} onChange={v.onBChapters} onKeyDown={v.onBKey} />
                  </label>
                  {v.bNew ? (
                    <>
                      <label>
                        <span className="lab">{v.bAtLabel}</span>
                        <input className="in" type="text" inputMode="numeric" placeholder="0" value={v.bAt} onChange={v.onBAt} onKeyDown={v.onBKey} />
                      </label>
                    </>
                  ) : null}
                </div>
                <div className="muted" style={{ marginTop: '8px' }}>
                  {"Fill in pages, chapters or both. That's how progress is worked out."}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
                  {v.bNew ? (
                    <>
                      {v.bShelves.map((m, i) => (
                        <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                          {m.name}
                        </button>
                      ))}
                    </>
                  ) : null}
                  <label className="btn pick">
                    <span>{v.bPhotoLabel}</span>
                    <input type="file" accept="image/*" onChange={v.onBPhoto} />
                  </label>
                  {v.bHasImg ? (
                    <>
                      <button className="link" onClick={v.bNoImg}>
                        {'Remove cover'}
                      </button>
                    </>
                  ) : null}
                  {v.bCanFinish ? (
                    <>
                      <button className="btn" onClick={v.bFinish}>
                        {'Mark as finished'}
                      </button>
                    </>
                  ) : null}
                  {v.bEditing ? (
                    <>
                      <button className="link danger" onClick={v.bDelete}>
                        {v.bDeleteLabel}
                      </button>
                    </>
                  ) : null}
                  <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                    {v.bError}
                  </span>{' '}
                  <button className="btn end" onClick={v.bCancel}>
                    {'Cancel'}
                  </button>
                  <button className="btn btn-main" onClick={v.bSave}>
                    {v.bSaveLabel}
                  </button>
                </div>
              </section>
            </>
          ) : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', minHeight: '42px', marginBottom: '10px' }}>
            <h2 className="h2">{'Reading now'}</h2>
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
            {v.hasCards ? (
              <>
                <button className="link end" onClick={v.openLog}>
                  {'Log another day'}
                </button>
              </>
            ) : null}
          </div>
          {v.noBook ? (
            <>
              <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
                <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {"You're not reading anything right now. Add a book, or start one from your shelf below."}
                </div>
              </section>
            </>
          ) : null}
          <div className="trio">
            {v.cards.map((b, i) => (
              <section key={i} className="glass card bk">
                <div className="bktop">
                  <button className="cover bigc" style={{ background: b.bg }} aria-label={b.title} onClick={b.pick}>
                    <span style={{ display: b.words }}>{b.title}</span>
                    <small style={{ display: b.words }}>{b.author}</small>
                  </button>
                  <div className="bkinfo">
                    <h3>{b.title}</h3>
                    <div className="muted">{b.author}</div>
                    <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: 'var(--t1)', marginBottom: '8px' }}>
                        <span>{b.where}</span>
                        <b style={{ fontWeight: '600' }}>{b.pct}</b>
                      </div>
                      <div className="track">
                        <div style={{ width: b.pct, background: 'var(--acc)' }}></div>
                      </div>
                      <div className="muted" style={{ marginTop: '7px' }}>
                        {b.pace}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="qrow">
                  <label className="qin">
                    <span>{b.label}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={b.aria}
                      placeholder={b.hint}
                      value={b.v}
                      onChange={b.onV}
                      onKeyDown={b.onKey}
                    />
                  </label>
                  <button className="btn btn-main" onClick={b.save}>
                    {'Save'}
                  </button>
                </div>
                <div style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>{b.err}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '-10px' }}>
                  <button className="link" style={{ visibility: b.swapShow }} onClick={b.swap}>
                    {b.swapLabel}
                  </button>
                  <span>
                    <button className="link" style={{ marginRight: '12px' }} onClick={b.pick}>
                      {'Notes'}
                    </button>
                    <button className="link" onClick={b.edit}>
                      {'Edit'}
                    </button>
                  </span>
                </div>
              </section>
            ))}
          </div>
          {v.lOpen ? (
            <>
              <section className="glass card" id="logcard" style={{ marginBottom: 'var(--gap)' }}>
                <div className="head">
                  <h2 className="h2">{v.logTitle}</h2>
                  {v.units.map((m, i) => (
                    <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                      {m.name}
                    </button>
                  ))}
                </div>
                <div className="logform">
                  <div>
                    <span className="lab">{'Book'}</span>
                    <div className="dfield pmenu" onKeyDown={v.menuKey}>
                      <button className="in dbtn" aria-haspopup="true" aria-expanded={v.menuOpen} aria-label={v.menuAria} onClick={v.toggleMenu}>
                        <b style={{ fontSize: 'var(--t2)', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.curTitle}</b>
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
                      {v.menuOpen ? (
                        <>
                          <div className="pop plist">
                            {v.menuBooks.map((b, i) => (
                              <button key={i} className="pitem" aria-pressed={b.on} onClick={b.pick}>
                                <span style={{ flex: '1', minWidth: '0' }}>
                                  <b>{b.title}</b>
                                  <span className="muted">{b.where}</span>
                                </span>
                                <span style={{ color: 'var(--x1e1622)' }}>{b.mark}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {v.needTotal ? (
                    <>
                      <label>
                        <span className="lab">{v.totalLabel}</span>
                        <input className="in" type="text" inputMode="numeric" value={v.lTotal} onChange={v.onLTotal} />
                      </label>
                    </>
                  ) : null}
                  <label>
                    <span className="lab">{v.nLabel}</span>
                    <input className="in" type="text" inputMode="numeric" value={v.lN} onChange={v.onLN} onKeyDown={v.onLKey} />
                  </label>{' '}
                  <label>
                    <span className="lab">{v.nowLabel}</span>
                    <input
                      className="in"
                      type="text"
                      inputMode="numeric"
                      placeholder={v.nowHint}
                      value={v.lNow}
                      onChange={v.onLNow}
                      onKeyDown={v.onLKey}
                    />
                  </label>
                  <div className="dfield">
                    <span className="lab">{'Date'}</span>
                    <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.calOpen} aria-label={v.dateAria} onClick={v.toggleCal}>
                      <span>{v.dateText}</span>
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
                    {v.calOpen ? (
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
                  <label className="full">
                    <span className="lab">{'Note'}</span>
                    <input className="in" type="text" placeholder="Optional" value={v.lNote} onChange={v.onLNote} onKeyDown={v.onLKey} />
                  </label>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
                  {v.quicks.map((m, i) => (
                    <button key={i} className="chip" onClick={m.pick}>
                      {m.name}
                    </button>
                  ))}
                  {v.lEditing ? (
                    <>
                      <button className="link danger" onClick={v.deleteLog}>
                        {'Delete entry'}
                      </button>
                    </>
                  ) : null}
                  <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                    {v.lErr}
                  </span>
                  <button className="btn end" onClick={v.cancelLog}>
                    {'Cancel'}
                  </button>
                  <button className="btn btn-main" onClick={v.saveLog}>
                    {v.saveLabel}
                  </button>
                </div>
              </section>
            </>
          ) : null}
          {v.hasFocus ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }} id="booknotes">
                <h2 className="h2">{v.fTitle}</h2>
                <button className="link end" onClick={v.closeNotes}>
                  {'Close'}
                </button>
              </div>
              <div className="pair">
                <section className="glass card">
                  <div className="head" style={{ marginBottom: '8px' }}>
                    <h2 className="h2">{'Favorite lines'}</h2>
                  </div>
                  {v.quotes.map((q, i) => (
                    <div key={i} className="quote row">
                      <div style={{ flex: '1', minWidth: '0' }}>
                        <p>{q.text}</p>
                        {q.hasThought ? <div style={{ fontSize: 'var(--t2)', marginTop: '6px', overflowWrap: 'anywhere' }}>{q.thought}</div> : null}
                        <div className="muted" style={{ marginTop: '4px' }}>
                          {q.about}
                        </div>
                      </div>
                      <button className="icon" aria-label="Remove this line" title="Remove" onClick={q.remove}>
                        {'✕'}
                      </button>
                    </div>
                  ))}
                  <div className="bottom" style={{ paddingTop: '12px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        className="in"
                        type="text"
                        aria-label="New favorite line"
                        placeholder="Add a line worth keeping"
                        value={v.newQuote}
                        onChange={v.onQuote}
                        onKeyDown={v.onQuoteKey}
                      />
                      <button className="btn" onClick={v.addQuote}>
                        {'Add'}
                      </button>
                    </div>
                    {v.quoteMore ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                        <label style={{ flex: '0 1 100px' }}>
                          <span className="lab">{'Page'}</span>
                          <input
                            className="in"
                            type="text"
                            inputMode="numeric"
                            placeholder="Optional"
                            value={v.quotePage}
                            onChange={v.onQuotePage}
                            onKeyDown={v.onQuoteKey}
                          />
                        </label>
                        <label style={{ flex: '1 1 200px' }}>
                          <span className="lab">{'Your thought'}</span>
                          <input
                            className="in"
                            type="text"
                            placeholder="Optional"
                            value={v.quoteThought}
                            onChange={v.onQuoteThought}
                            onKeyDown={v.onQuoteKey}
                          />
                        </label>
                      </div>
                    ) : null}
                  </div>
                </section>
                <section className="glass card">
                  <div className="head" style={{ marginBottom: '12px' }}>
                    <h2 className="h2">{'Notes'}</h2>
                    <div className="stars end" role="group" aria-label="Your rating">
                      {v.stars.map((t, i) => (
                        <button key={i} className={t.cls} aria-label={t.aria} aria-pressed={t.on} onClick={t.pick}>
                          {'★'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    className="in"
                    aria-label="Notes"
                    placeholder="What's standing out so far?"
                    value={v.notes}
                    onChange={v.onNotes}
                  ></textarea>
                </section>
              </div>
            </>
          ) : null}
          <div className="pair flip">
            <section className="glass card">
              <div className="head" style={{ marginBottom: '10px' }}>
                <h2 className="h2">{'Reading log'}</h2>
                {v.canMore ? (
                  <>
                    <button className="link end" onClick={v.toggleMore}>
                      {v.moreLabel}
                    </button>
                  </>
                ) : null}
              </div>
              {v.entries.map((x, i) => (
                <div key={i} className="srow row">
                  <span className="muted">{x.date}</span>
                  <div style={{ minWidth: '0' }}>
                    <b>{x.title}</b>
                    <span className="muted" style={{ display: 'block', overflowWrap: 'anywhere' }}>
                      {x.sub}
                    </span>
                  </div>
                  <span style={{ fontWeight: '600', whiteSpace: 'nowrap' }}>{x.amount}</span>{' '}
                  <button className="icon" aria-label={x.aria} title="Edit entry" onClick={x.edit}>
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
              {v.noEntries ? (
                <>
                  <div className="muted row" style={{ paddingTop: '14px', fontSize: 'var(--t2)' }}>
                    {'Nothing logged yet. Your first entry will show up here.'}
                  </div>
                </>
              ) : null}
            </section>
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{v.weekTitle}</h2>
                <button className="icon end" aria-label="Previous week" title="Previous week" onClick={v.weekPrev}>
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
                <button className="icon" aria-label="Next week" title="Next week" disabled={v.weekLast} onClick={v.weekNext}>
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
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', marginBottom: '16px' }}>
                <span style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15' }}>{v.weekPages}</span>{' '}
                <Go className="aimlink end" href="/profile" title="Change this in Profile">
                  {v.goalText}
                </Go>
              </div>
              <div className="bars">
                {v.bars.map((b, i) => (
                  <button key={i} className="bar" aria-label={b.aria} title={b.aria} disabled={b.off} onClick={b.pick}>
                    <span className="bn">{b.total}</span>
                    <span className="bt" style={{ boxShadow: b.ring }}>
                      <i style={{ height: b.h, background: b.bg }}></i>
                    </span>
                    <span style={{ fontSize: 'var(--t1)', color: b.color, fontWeight: b.weight }}>{b.label}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 22px', padding: '14px 0 16px', fontSize: 'var(--t1)' }}>
                <span className="key">
                  <i style={{ background: 'var(--acc)' }}></i>
                  <span>{v.hitText}</span>
                </span>
                <span className="key">
                  <i style={{ background: 'var(--acc2)' }}></i>
                  {'Under goal'}
                </span>
              </div>
              <div className="stats row">
                <div>
                  <b>{v.streak}</b>
                  <span className="muted">{'in a row'}</span>
                </div>
                <div>
                  <b>{v.monthPages}</b>
                  <span className="muted">{'pages this month'}</span>
                </div>
                <div>
                  <b>{v.yearBooks}</b>
                  <span className="muted">{v.yearNote}</span>
                </div>
              </div>
            </section>
          </div>
          <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
            <div className="head">
              <h2 className="h2" style={{ marginRight: '8px' }}>
                {'Your shelf'}
              </h2>
              {v.tabs.map((m, i) => (
                <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                  {m.name}
                </button>
              ))}
            </div>
            <div className="shelf">
              {v.shelf.map((b, i) => (
                <div key={i}>
                  <button className="cover shelfc" style={{ background: b.bg }} aria-label={b.title} onClick={b.pick}>
                    <span style={{ display: b.words }}>{b.title}</span>
                    <small style={{ display: b.words }}>{b.author}</small>
                  </button>
                  <div className="muted" style={{ marginTop: '10px' }}>
                    {b.sub}
                  </div>
                  <div style={{ display: b.ratedShow, color: 'var(--x1e1622)', letterSpacing: '2px', fontSize: 'var(--t2)' }}>{b.rated}</div>
                  <button className="btn" style={{ display: b.startShow, width: '100%', marginTop: '8px' }} onClick={b.start}>
                    {'Start'}
                  </button>
                  <button className="link" style={{ padding: '8px 0' }} aria-label={b.aria} onClick={b.edit}>
                    {'Edit'}
                  </button>
                </div>
              ))}
            </div>
            {v.shelfEmpty ? (
              <>
                <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {v.emptyText}
                </div>
              </>
            ) : null}
          </section>
        </div>
      </>
    )
  }
}
