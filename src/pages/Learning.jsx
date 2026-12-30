import { Go } from '../app/Go'
import { WD, addDays, num, nid, iso, nice, hm, goalText, plural } from '../design/core'
import { LearnBase } from '../design/LearnBase'
import { Styles } from '../design/Styles'
import styles from './Learning.css?inline'
import late from './Learning.late.css?inline'

export default class Learning extends LearnBase {
  mounted() {
    super.mounted()
    this._keys = (e) => this.hotkey(e)
    document.addEventListener('keydown', this._keys)
    this._first = setTimeout(() => this.settle(), 60)
  }
  updated() {
    this.settle()
  }
  unmounted() {
    super.unmounted()
    clearTimeout(this._first)
    document.removeEventListener('keydown', this._keys)
  }

  pageVals() {
    const s = this.state,
      f = s.lf,
      tf = s.tf || { title: '', source: '', status: 'now' },
      now = s.topics.filter((t) => t.status === 'now'),
      chip = (name, on, pick) => ({ name, on, cls: on ? 'chip on' : 'chip', pick }),
      setT = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ tErr: '', tf: { ...q.tf, [k]: v } }))
      }
    const days = WD.map((_, i) => addDays(s.wk0, i)),
      v = days.map((d) => this.studiedOn(s.studied, d)),
      goal = num(s.learnGoal),
      top = Math.max(goal || 0, 30, ...v),
      cur = this.monday(s.today),
      on = new Set(s.studied.map((x) => x.date)),
      month = s.studied.filter((x) => x.date.slice(0, 7) === s.today.slice(0, 7))
    let d = on.has(s.today) ? s.today : addDays(s.today, -1),
      run = 0
    while (on.has(d)) {
      run++
      d = addDays(d, -1)
    }
    const list = s.topics.filter((t) => t.status === s.tab),
      last = (t) => s.studied.reduce((m, x) => (x.topic === t.id && x.date > m ? x.date : m), ''),
      sel = s.topics.find((t) => t.id === s.focus) || now.slice().sort((a, b) => (last(a) < last(b) ? 1 : -1))[0] || s.topics[0]
    const all = s.studied
        .map((x, i) => ({ x, i }))
        .sort((a, b) => (a.x.date === b.x.date ? b.i - a.i : a.x.date < b.x.date ? 1 : -1))
        .map((q) => q.x),
      pickTab = (k) => {
        const first = s.topics.find((t) => t.status === k)
        this.setState({ tab: k, doneSure: false, ...(first ? { focus: first.id } : {}) })
      }
    const addLink = () => {
      if (!s.lu.trim()) {
        this.setState({ linkErr: 'Paste a link first.' })
        return
      }
      const link = this.cleanLink(s.lu)
      if (!link) {
        this.setState({ linkErr: 'That does not look like a link.' })
        return
      }
      this.setTopic(sel.id, { links: sel.links.concat([{ id: nid(), name: s.ln.trim() || link.host, url: link.url }]) })
      this.setState({ ln: '', lu: '', linkErr: '' })
    }
    const lt = s.topics.find((t) => t.id === f.topic),
      pickable = s.tickets.filter((k) => k.topic === f.topic && (k.status === 'doing' || k.id === f.ticket)),
      doneMonth = s.tickets.filter((k) => k.status === 'done' && iso(new Date(this.lastMove(k, 'done'))).slice(0, 7) === s.today.slice(0, 7)).length
    return {
      ...this.calVals(),
      ...this.topicVals(sel),
      ...this.boardVals(sel),
      ...this.ticketVals(),
      ...this.dialogPlan(),
      ...this.planVals(),
      msgInline: s.msg ? 'inline' : 'none',
      noTopic: !sel,
      msg: s.msg,
      msgShow: s.msg ? 'flex' : 'none',
      canUndo: !!s.before,
      undo: () =>
        this.setState((q) => {
          const t = q.before && q.before.topics.find((x) => x.id === q.focus)
          return { ...q.before, before: null, msg: 'Undone.', doneSure: false, tab: t ? t.status : q.tab }
        }),
      newTopic: () => this.openTopic(null),
      tOpen: !!s.tf,
      tNew: !tf.id,
      tEditing: !!tf.id,
      tHead: tf.id ? 'Edit topic' : 'Add something to learn',
      tTitle: tf.title,
      onTTitle: setT('title'),
      tSource: tf.source,
      onTSource: setT('source'),
      tWhy: tf.why || '',
      onTWhy: setT('why'),
      tLink: tf.link || '',
      onTLink: setT('link'),
      tNotes: tf.notes || '',
      onTNotes: setT('notes'),
      tWeeks: [
        ['No target', ''],
        ['1 h', '60'],
        ['2 h', '120'],
        ['3 h', '180'],
        ['5 h', '300'],
      ].map(([n, k]) => chip(n, (tf.week || '') === k, () => this.setState({ tf: { ...tf, week: k } }))),
      onTKey: (e) => {
        if (e.key === 'Enter') this.saveTopic()
      },
      tShelves: [
        ['Learning now', 'now'],
        ['Want to learn', 'later'],
      ].map(([n, k]) => chip(n, tf.status === k, () => this.setState({ tf: { ...tf, status: k } }))),
      tDelete: () =>
        s.tSure
          ? this.setState((q) => ({
              topics: q.topics.filter((t) => t.id !== tf.id),
              tickets: q.tickets.filter((k) => k.topic !== tf.id),
              studied: q.studied.filter((x) => x.topic !== tf.id),
              tf: null,
              focus: null,
              before: this.undoable(q),
              msg: tf.title + ' deleted.',
              timer: q.timer && q.timer.topic === tf.id ? null : q.timer,
            }))
          : this.setState({ tSure: true }),
      tDeleteLabel: s.tSure ? 'Click again to delete it with its tickets' : 'Delete',
      tErr: s.tErr,
      tCancel: () => this.setState({ tf: null }),
      tSave: () => this.saveTopic(),
      tSaveLabel: tf.id ? 'Save changes' : 'Add topic',
      lOpen: s.lOpen,
      lShade: (e) => {
        if (e.target === e.currentTarget) this.closeLog()
      },
      logTitle: f.id ? 'Edit session' : s.timer && s.timer.done ? 'Nice work. What did you cover?' : 'Log a session',
      lTopic: lt ? lt.title : '',
      lMin: f.min,
      onLMin: (e) => this.setLog({ min: e.target.value }),
      lNote: f.note,
      onLNote: (e) => this.setLog({ note: e.target.value }),
      onLKey: (e) => {
        if (e.key === 'Enter') this.saveLog()
      },
      lMins: [15, 30, 45, 60].map((m) => chip(m + ' min', f.min === String(m), () => this.setLog({ min: String(m) }))),
      lErr: s.lErr,
      lEditing: !!f.id,
      lHasK: !!pickable.length,
      lTickets: pickable.map((k) =>
        chip(this.keyOf(k) + ' ' + k.title, f.ticket === k.id, () => this.setLog({ ticket: f.ticket === k.id ? '' : k.id })),
      ),
      deleteLog: () =>
        this.setState((q) => ({
          before: this.undoable(q),
          msg: 'Session deleted.',
          studied: q.studied.filter((x) => x.id !== f.id),
          lOpen: false,
          lf: this.blankLog(q.today, ''),
        })),
      cancelLog: () => this.closeLog(),
      saveLog: () => this.saveLog(),
      saveLabel: f.id ? 'Save session' : 'Log session',
      logDay: () => this.openLog({ topic: sel ? sel.id : '' }),
      weekTitle: s.wk0 === cur ? 'This week' : nice(s.wk0) + ' to ' + nice(days[6]),
      weekPrev: () => this.setState({ wk0: addDays(s.wk0, -7) }),
      weekNext: () => this.setState({ wk0: addDays(s.wk0, 7) }),
      weekLast: s.wk0 >= cur,
      weekTotal: hm(v.reduce((a, x) => a + x, 0)),
      goalText: goalText(s.learnGoal, 'min'),
      streak: plural(run, 'day'),
      monthTime: hm(month.reduce((a, x) => a + x.min, 0)),
      monthDone: plural(doneMonth, 'ticket'),
      goalLine: goal ? (goal / top) * 100 + '%' : '0%',
      goalShow: goal ? 'block' : 'none',
      keys: s.topics
        .filter((t) => s.studied.some((x) => x.topic === t.id && x.min && days.includes(x.date)))
        .map((t) => ({ name: t.title, bg: this.hue(t) })),
      bars: days.map((x, i) => ({
        label: WD[i],
        total: v[i] ? String(v[i]) : '',
        off: x > s.today,
        color: x === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)',
        weight: x === s.today ? 700 : 500,
        aria: WD[i] + ' ' + nice(x) + ': ' + v[i] + ' minutes. Log for this day',
        pick: () => this.openLog({ date: x, topic: sel ? sel.id : '' }),
        parts: s.topics.map((t) => ({
          h: (s.studied.reduce((a, q) => a + (q.topic === t.id && q.date === x ? q.min : 0), 0) / top) * 100 + '%',
          bg: this.hue(t),
        })),
      })),
      entries: (s.more ? all : (all.some((x) => x.note) ? all.filter((x) => x.note) : all).slice(0, 4)).map((x) => {
        const t = s.topics.find((q) => q.id === x.topic),
          k = s.tickets.find((q) => q.id === x.ticket)
        return {
          date: x.date === s.today ? 'Today' : nice(x.date),
          title: k ? this.keyOf(k) + ' ' + k.title : t ? t.title : 'Topic',
          hue: t ? this.hue(t) : 'var(--x554c5b)',
          note: x.note,
          noteShow: x.note ? 'block' : 'none',
          amount: hm(x.min),
          aria: 'Edit session, ' + nice(x.date),
          edit: () => this.openLog({ ...x, min: String(x.min) }),
        }
      }),
      noEntries: !all.length,
      canMore: all.length > 4 || all.some((x) => !x.note),
      moreLabel: s.more ? 'Show less' : 'All ' + plural(all.length, 'session'),
      toggleMore: () => this.setState({ more: !s.more }),
      tabs: [
        ['Learning', 'now'],
        ['Next', 'later'],
        ['Completed', 'done'],
      ].map(([n, k]) => chip(n + ' ' + s.topics.filter((t) => t.status === k).length, s.tab === k, () => pickTab(k))),
      listEmpty: !list.length,
      emptyText:
        s.tab === 'now'
          ? 'Nothing on the go. Add a topic or start one from Next.'
          : s.tab === 'later'
            ? 'Nothing waiting. Add things you want to learn next.'
            : 'Topics you mark completed show up here.',
      topicRows: list.map((t) => {
        const mine = s.tickets.filter((k) => k.topic === t.id),
          n = mine.filter((k) => k.status === 'done').length,
          act = mine.filter((k) => k.status === 'doing').length,
          isOn = sel && sel.id === t.id
        return {
          title: t.title,
          hue: this.hue(t),
          on: isOn,
          cls: isOn ? 'trow on' : 'trow',
          sub:
            t.status === 'done'
              ? 'Completed ' + nice(t.finished)
              : !mine.length
                ? 'No tickets yet'
                : n + ' of ' + mine.length + ' done' + (act ? ', ' + act + ' in progress' : ''),
          right: mine.length ? Math.round((n / mine.length) * 100) + '%' : '',
          w: mine.length ? (n / mine.length) * 100 + '%' : '0%',
          pick: () => this.setState({ focus: t.id, linkErr: '', msg: '', before: null, doneSure: false, allDone: false, quickT: '' }),
        }
      }),
      hasFocus: !!sel,
      fTitle: sel ? sel.title : '',
      notes: sel ? sel.notes : '',
      onNotes: (e) => this.setTopic(sel.id, { notes: e.target.value }),
      links: sel
        ? sel.links
            .filter((l) => /^https?:\/\//i.test(l.url))
            .map((l) => ({ ...l, aria: 'Remove ' + l.name, remove: () => this.setTopic(sel.id, { links: sel.links.filter((q) => q.id !== l.id) }) }))
        : [],
      ln: s.ln,
      lu: s.lu,
      onLn: (e) => this.setState({ ln: e.target.value, linkErr: '' }),
      onLu: (e) => this.setState({ lu: e.target.value, linkErr: '' }),
      onLinkKey: (e) => {
        if (e.key === 'Enter') addLink()
      },
      addLink,
      linkErr: s.linkErr,
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} late={late} />
        <div className="pg-Planner main wide">
          <header className="phead">
            <h1 className="h1">{'Learning'}</h1>
            <nav className="lswitch" aria-label="Learning views">
              <span className="chip on" aria-current="page" style={{ display: 'inline-flex', alignItems: 'center' }}>
                {'Calendar'}
              </span>
              <Go className="chip" href="/learning/topics">
                {'Board'}
              </Go>
            </nav>
            <div className="pnav">
              <button className="icon" aria-label={v.prevAria} onClick={v.pPrev}>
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
              <button className="icon" aria-label={v.nextAria} onClick={v.pNext}>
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
              <h2>{v.pTitle}</h2>
              <button className="chip" onClick={v.pNow}>
                {'Today'}
              </button>
            </div>
            <div className="pend">
              <div className="seg3" role="group" aria-label="Show">
                {v.pviews.map((m, i) => (
                  <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                    {m.name}
                  </button>
                ))}
              </div>
              <button className="btn btn-main" onClick={v.pAdd}>
                {'+ Create ticket'}
              </button>
            </div>
          </header>
          <div className={v.railCls}>
            {v.railOpen ? (
              <>
                <aside className="glass card rail">
                  <div className="mmbar">
                    <b>{v.mmTitle}</b>
                    <button className="icon end" aria-label="Previous month" onClick={v.mmPrev}>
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
                    <button className="icon" aria-label="Next month" onClick={v.mmNext}>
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
                  <div className="mmgrid">
                    {v.mmHead.map((w, i) => (
                      <span key={i}>{w.l}</span>
                    ))}
                    {v.mmDays.map((d, i) => (
                      <button key={i} className={d.cls} aria-label={d.aria} onClick={d.pick}>
                        {d.n}
                      </button>
                    ))}
                  </div>
                  <div className={v.waitCls} onDragOver={v.waitOver} onDrop={v.waitDrop}>
                    <div className="rhead">
                      <h3>{'To plan'}</h3>
                      <span>{v.waitN}</span>
                    </div>
                    <div className="wlist">
                      {v.wait.map((k, i) => (
                        <article key={i} className={k.cls} draggable="true" onDragStart={k.drag} onDragEnd={k.dragEnd}>
                          <i style={{ background: k.hue }}></i>
                          <button className="kopen" aria-label={k.aria} onClick={k.open}>
                            {k.title}
                          </button>
                          <div className="kmeta">
                            <span className={k.subCls}>{k.sub}</span>
                            <button className="link end" onClick={k.today}>
                              {'Plan today'}
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                    {v.waitNone ? (
                      <>
                        <p>{v.waitHint}</p>
                      </>
                    ) : null}
                  </div>
                  <div className="rhead">
                    <h3>{'Topics'}</h3>
                    {v.someHidden ? (
                      <>
                        <button className="link" onClick={v.showAll}>
                          {'Show all'}
                        </button>
                      </>
                    ) : null}
                  </div>
                  {v.tlist.map((t, i) => (
                    <button key={i} className={t.cls} role="checkbox" aria-checked={t.on} onClick={t.flip}>
                      <i style={{ background: t.box, boxShadow: `inset 0 0 0 2px ${t.line ?? ''}` }}></i>
                      <span>{t.title}</span>
                      <em>{t.n}</em>
                    </button>
                  ))}
                </aside>
              </>
            ) : null}
            <section className="glass card pcal">
              {v.timerRun ? (
                <>
                  <div className="timer" style={{ marginBottom: '10px' }}>
                    <div className="clock">{v.clock}</div>
                    <div className="cnote">{v.clockNote}</div>
                    <div className="tbtns">
                      <button className="link" onClick={v.dropTimer}>
                        {'Discard'}
                      </button>
                      <button className="btn" onClick={v.pause}>
                        {v.pauseLabel}
                      </button>
                      <button className="btn btn-main" onClick={v.stop}>
                        {'Finish'}
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
              {v.hasTray ? (
                <>
                  <div className={v.trayCls} onDragOver={v.trayOver} onDrop={v.trayDrop}>
                    <b>{v.trayName}</b>
                    {v.tray.map((e, i) => (
                      <div key={i} className={e.cls} draggable="true" onDragStart={e.drag} onDragEnd={e.dragEnd}>
                        <i style={{ background: e.hue }}></i>
                        <button className="evin line" aria-label={e.aria} onClick={e.open}>
                          <b>{e.title}</b>
                        </button>
                        <button className={e.goCls} aria-label={e.goAria} title={e.goTip} onClick={e.go} style={{ display: e.goShow }}>
                          {e.tick}
                        </button>
                      </div>
                    ))}
                    {v.trayNone ? (
                      <>
                        <span>{v.trayHint}</span>
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
              {v.isGrid ? (
                <>
                  <div className="daywrap">
                    <div className="tscroll" id="hours">
                      <div className={v.gridCls}>
                        <div className="alab">{'Any time'}</div>
                        <div className="dheads">
                          {v.heads.map((d, i) => (
                            <div key={i} className={d.cls} onDragOver={d.dragOver} onDrop={d.drop}>
                              <div className="dtop">
                                <button className="dname" aria-label={d.aria} onClick={d.open}>
                                  <span>{d.name}</span> <b>{d.n}</b>
                                </button>
                                <span className="dload">{d.load}</span>
                                <button className="dadd" aria-label={d.addAria} onClick={d.add}>
                                  {'+'}
                                </button>
                              </div>
                              {d.evs.map((e, i) => (
                                <div key={i} className={e.cls} draggable="true" onDragStart={e.drag} onDragEnd={e.dragEnd}>
                                  <i style={{ background: e.hue }}></i>
                                  <em className="tg" style={{ display: e.tagShow }}>
                                    {e.tag}
                                  </em>
                                  <button className="evin line" aria-label={e.aria} onClick={e.open}>
                                    <b>{e.title}</b>
                                  </button>
                                  <button className={e.goCls} aria-label={e.goAria} title={e.goTip} onClick={e.go} style={{ display: e.goShow }}>
                                    {e.tick}
                                  </button>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                        <div className="hrs" style={{ height: v.gridH }}>
                          {v.hours.map((h, i) => (
                            <span key={i}>{h.t}</span>
                          ))}
                        </div>
                        <div className="tcols" style={{ height: v.gridH }}>
                          {v.cols.map((c, i) => (
                            <div key={i} className={c.cls} onDragOver={c.dragOver} onDrop={c.drop} onMouseDown={c.sweep}>
                              <div className="ghost" style={{ display: c.ghShow, top: c.ghTop, height: c.ghH }}>
                                {c.ghText}
                              </div>
                              <div className="nowl" style={{ display: c.nowShow, top: c.nowTop }}></div>
                              {c.evs.map((e, i) => (
                                <div key={i} className="evbox" style={{ top: e.top, height: e.h, left: e.left, width: e.w }}>
                                  <div className={e.cls} data-block="1" draggable="true" onDragStart={e.drag} onDragEnd={e.dragEnd}>
                                    <i style={{ background: e.hue }}></i>
                                    <button className={e.size} aria-label={e.aria} onClick={e.open}>
                                      <b>{e.title}</b>
                                      <em>{e.time}</em>
                                    </button>
                                    <button className={e.goCls} aria-label={e.goAria} title={e.goTip} onClick={e.go} style={{ display: e.goShow }}>
                                      {e.tick}
                                    </button>
                                    <div className="pullb" title="Drag to change how long" onMouseDown={e.stretch}></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    {v.isDay ? (
                      <>
                        <aside className="dside">
                          <div className="dfacts">
                            {v.dayFacts.map((f, i) => (
                              <div key={i}>
                                <span>{f.l}</span>
                                <b>{f.v}</b>
                              </div>
                            ))}
                          </div>
                          <h3>{'Due in the next 7 days'}</h3>
                          {v.dayDue.map((k, i) => (
                            <button key={i} className="dueb" onClick={k.open}>
                              <i style={{ background: k.hue }}></i>
                              <b>{k.title}</b>
                              <span className={k.cls}>{k.sub}</span>
                            </button>
                          ))}
                          {v.dueNone ? (
                            <>
                              <p>{'Nothing is due.'}</p>
                            </>
                          ) : null}
                        </aside>
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
              {v.isMonth ? (
                <>
                  <div className="mwrap">
                    <div className="mhead">
                      {v.wds.map((w, i) => (
                        <span key={i}>{w.l}</span>
                      ))}
                    </div>
                    <div className="mcells">
                      {v.cells.map((d, i) => (
                        <div key={i} className={d.cls} onClick={d.pick} onDragOver={d.dragOver} onDrop={d.drop}>
                          <button className="mnum" aria-label={d.aria} onClick={d.pick}>
                            <b>{d.n}</b>
                            <em>{d.min}</em>
                          </button>
                          {d.evs.map((e, i) => (
                            <div key={i} className={e.cls} draggable="true" onDragStart={e.drag} onDragEnd={e.dragEnd}>
                              <i style={{ background: e.hue }}></i>
                              <button className="evin" aria-label={e.aria} onClick={e.open}>
                                <em style={{ display: e.timeShow }}>{e.time}</em>
                                <b>{e.title}</b>
                              </button>
                            </div>
                          ))}
                          <span className="mrest" style={{ display: d.restShow }}>
                            {d.rest}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
              <div className="pkeys">
                <button className="link" onClick={v.flipRail}>
                  {v.railLabel}
                </button>
                <span>
                  <i className="todo"></i>
                  {'To do'}
                </span>
                <span>
                  <i className="doing"></i>
                  {'In progress'}
                </span>
                <span>
                  <i className="done"></i>
                  {'Completed'}
                </span>
                <span>
                  <i className="due"></i>
                  {'Due'}
                </span>
                <span className="end psum">{v.pSum}</span>
              </div>
            </section>
          </div>
          <div role="status" className="toast" style={{ display: v.msgShow }}>
            <span>{v.msg}</span>
            {v.canUndo ? (
              <>
                <button className="link" onClick={v.undo}>
                  {'Undo'}
                </button>
              </>
            ) : null}
          </div>
          {v.kOpen ? (
            <>
              <div className="shade" onMouseDown={v.kShade}>
                <section className="dlg" role="dialog" aria-modal="true" aria-label={v.kHead}>
                  <div className="head">
                    <h2 className="h2">{v.kHead}</h2>
                    <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                      {v.kTopic}
                    </span>
                    <button className="icon end" aria-label="Close" onClick={v.kClose}>
                      {'✕'}
                    </button>
                  </div>
                  <div className="dcols2">
                    <div>
                      {v.kNew ? (
                        <>
                          <label>
                            <span className="lab">{'Topic'}</span>
                            <select className="in" value={v.kTopicId} onChange={v.onKTopic}>
                              {v.kTopics.map((o, i) => (
                                <option key={i} value={o.id}>
                                  {o.title}
                                </option>
                              ))}
                            </select>
                          </label>
                        </>
                      ) : null}
                      <label>
                        <span className="lab">{'Title'}</span>
                        <input
                          id="ktitle"
                          className="in"
                          type="text"
                          placeholder="What will you learn?"
                          value={v.kTitle}
                          onChange={v.onKTitle}
                          onKeyDown={v.onKKey}
                        />
                      </label>{' '}
                      <label>
                        <span className="lab">{'Notes'}</span>
                        <textarea
                          className="in"
                          placeholder="What to cover, what to remember, how you will know you have learned it"
                          value={v.kNote}
                          onChange={v.onKNote}
                        ></textarea>
                      </label>
                      <div className="kplan">
                        <span className="lab">{'Plan it for'}</span>
                        <div className="ksteps">
                          {v.kWhen.map((m, i) => (
                            <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                              {m.name}
                            </button>
                          ))}
                        </div>
                        {v.kPlanned ? (
                          <>
                            <div className="kprow">
                              <div className="dfield">
                                <span className="lab">{v.planLabel}</span>
                                <button
                                  className="in dbtn"
                                  aria-haspopup="dialog"
                                  aria-expanded={v.planOpen}
                                  aria-label="Choose the date"
                                  onClick={v.togglePlan}
                                >
                                  <span>{v.planDate}</span>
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
                                {v.planOpen ? (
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
                              {v.kTimed ? (
                                <>
                                  <label>
                                    <span className="lab">{'Start'}</span>
                                    <input className="in" type="time" step="900" value={v.kAt} onChange={v.onKAt} />
                                  </label>
                                </>
                              ) : null}
                            </div>
                          </>
                        ) : null}
                        {v.kTimed ? (
                          <>
                            <div className="ksteps lens">
                              {v.kLens.map((m, i) => (
                                <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                                  {m.name}
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                      {v.kIs ? (
                        <>
                          <div>
                            <span className="lab">{'History'}</span>
                            {v.kHist.map((x, i) => (
                              <div key={i} className="hrow">
                                <i className={x.cls}></i>
                                <span>
                                  <span>{x.what}</span> <em>{x.stay}</em>
                                </span>
                                <time>{x.at}</time>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : null}
                    </div>
                    <div>
                      <div>
                        <span className="lab">{'Status'}</span>
                        <div className="ksteps">
                          {v.kSteps.map((m, i) => (
                            <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                              {m.name}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="dfield">
                          <span className="lab">{'Due date'}</span>
                          <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.dueOpen} aria-label={v.dateAria} onClick={v.toggleDue}>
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
                          {v.dueOpen ? (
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
                        {v.hasDue ? (
                          <>
                            <button className="link" onClick={v.clearDue}>
                              {'Remove due date'}
                            </button>
                          </>
                        ) : null}
                      </div>
                      {v.kIs ? (
                        <>
                          <div className="kfacts">
                            <div>
                              <span className="lab">{'Time in progress'}</span>
                              <b>{v.kBusy}</b>
                            </div>
                            <div>
                              <span className="lab">{'Time studied'}</span>
                              <b>{v.kMins}</b>
                            </div>
                            <div className="kadd">
                              <button className="chip" onClick={v.k15}>
                                {'+15 min'}
                              </button>
                              <button className="chip" onClick={v.k30}>
                                {'+30 min'}
                              </button>
                              <button className="link" onClick={v.kLog}>
                                {'Log other'}
                              </button>
                            </div>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="tfoot">
                    {v.kIs ? (
                      <>
                        <button className="link danger" onClick={v.kDelete}>
                          {v.kDelLabel}
                        </button>
                      </>
                    ) : null}
                    <span role="status" className="derr">
                      {v.kErr}
                    </span>
                    <button className="btn end" onClick={v.kClose}>
                      {'Cancel'}
                    </button>
                    <button className="btn btn-main" onClick={v.kSave}>
                      {v.kSaveLabel}
                    </button>
                  </div>
                </section>
              </div>
            </>
          ) : null}
          {v.lOpen ? (
            <>
              <div className="shade" onMouseDown={v.lShade}>
                <section className="dlg small" role="dialog" aria-modal="true" aria-label={v.logTitle}>
                  <div className="head">
                    <h2 className="h2">{v.logTitle}</h2>
                    <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                      {v.lTopic}
                    </span>
                  </div>
                  <div className="ltwo">
                    <label>
                      <span className="lab">{'Minutes'}</span>
                      <input className="in" type="text" inputMode="numeric" value={v.lMin} onChange={v.onLMin} onKeyDown={v.onLKey} />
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
                  </div>
                  <div className="ksteps">
                    {v.lMins.map((m, i) => (
                      <button key={i} className={m.cls} onClick={m.pick}>
                        {m.name}
                      </button>
                    ))}
                  </div>
                  {v.lHasK ? (
                    <>
                      <div>
                        <span className="lab">{'Which ticket?'}</span>
                        <div className="ksteps">
                          {v.lTickets.map((m, i) => (
                            <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                              {m.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : null}
                  <label>
                    <span className="lab">{'What did you learn?'}</span>
                    <textarea className="in" placeholder="One thing worth remembering" value={v.lNote} onChange={v.onLNote}></textarea>
                  </label>
                  <div className="tfoot">
                    {v.lEditing ? (
                      <>
                        <button className="link danger" onClick={v.deleteLog}>
                          {'Delete session'}
                        </button>
                      </>
                    ) : null}
                    <span role="status" className="derr">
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
              </div>
            </>
          ) : null}
        </div>
      </>
    )
  }
}
