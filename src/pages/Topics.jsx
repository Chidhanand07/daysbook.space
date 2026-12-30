import { Go } from '../app/Go'
import { WD, addDays, num, nid, iso, nice, hm, goalText, plural } from '../design/core'
import { LearnBase } from '../design/LearnBase'
import { Styles } from '../design/Styles'
import styles from './Learning.css?inline'
import late from './Learning.late.css?inline'

export default class Topics extends LearnBase {
  updated() {
    this.settle()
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
    // hours typed under Custom. A saved topic with an unusual amount opens with it filled in
    const ownHours = tf.own ?? (['', '60', '120', '180', '300'].includes(tf.week || '') ? null : String(+(tf.week / 60).toFixed(2)))
    return {
      ...this.calVals(),
      ...this.topicVals(sel),
      ...this.boardVals(sel),
      ...this.ticketVals(),
      ...this.dialogPlan(),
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
      ]
        .map(([n, k]) => chip(n, ownHours === null && (tf.week || '') === k, () => this.setState({ tErr: '', tf: { ...tf, week: k, own: null } })))
        .concat([chip('Custom', ownHours !== null, () => this.setState({ tErr: '', tf: { ...tf, own: ownHours ?? '' } }))]),
      tOwnOpen: ownHours !== null,
      tOwn: ownHours ?? '',
      onTOwn: setT('own'),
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
        <div className="pg-Learning main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px', marginBottom: '20px' }}>
            <h1 className="h1">{'Learning'}</h1>
            <nav className="lswitch" aria-label="Learning views">
              <Go className="chip" href="/learning">
                {'Calendar'}
              </Go>
              <span className="chip on" aria-current="page" style={{ display: 'inline-flex', alignItems: 'center' }}>
                {'Board'}
              </span>
            </nav>
            <button className="btn btn-main end" onClick={v.newTopic}>
              {'+ Add a topic'}
            </button>
          </header>
          {v.tOpen ? (
            <>
              <section className="glass card" id="topicform" style={{ marginBottom: 'var(--gap)' }}>
                <div className="head">
                  <h2 className="h2">{v.tHead}</h2>
                </div>
                <div className="tform">
                  <div className="tmain">
                    <label>
                      <span className="lab">{'What are you learning?'}</span>
                      <input
                        className="in tname"
                        type="text"
                        placeholder="e.g. Photography"
                        value={v.tTitle}
                        onChange={v.onTTitle}
                        onKeyDown={v.onTKey}
                      />
                    </label>{' '}
                    <label>
                      <span className="lab">{'Why do you want to learn it?'}</span>
                      <textarea
                        className="in"
                        placeholder="What you want to be able to do, e.g. take good portraits of my family"
                        value={v.tWhy}
                        onChange={v.onTWhy}
                      ></textarea>
                    </label>
                    <div className="tpair">
                      <label>
                        <span className="lab">{'Where from'}</span>
                        <input
                          className="in"
                          type="text"
                          placeholder="Course, teacher, videos"
                          value={v.tSource}
                          onChange={v.onTSource}
                          onKeyDown={v.onTKey}
                        />
                      </label>
                      {v.tNew ? (
                        <>
                          <label>
                            <span className="lab">{'Link to it'}</span>
                            <input
                              className="in"
                              type="text"
                              inputMode="url"
                              placeholder="Optional"
                              value={v.tLink}
                              onChange={v.onTLink}
                              onKeyDown={v.onTKey}
                            />
                          </label>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="panel nbox tless">
                    <h3>{'Your plan'}</h3>
                    <p style={{ margin: '0' }}>
                      {
                        'After you add it, break it into tickets on the board. Each ticket keeps its own notes. It stays open until you mark it completed.'
                      }
                    </p>
                    <div className="tweek" role="group" aria-label="Time each week">
                      <span className="lab">{'Time each week'}</span>
                      <div>
                        {v.tWeeks.map((m, i) => (
                          <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                            {m.name}
                          </button>
                        ))}
                      </div>
                      {v.tOwnOpen ? (
                        <label className="town">
                          <input
                            className="in"
                            type="text"
                            inputMode="decimal"
                            placeholder="e.g. 4.5"
                            aria-label="Hours each week"
                            autoFocus
                            value={v.tOwn}
                            onChange={v.onTOwn}
                            onKeyDown={v.onTKey}
                          />
                          <span>{'hours a week'}</span>
                        </label>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="tfoot">
                  {v.tNew ? (
                    <>
                      <span className="where">{'Add it to'}</span>
                      {v.tShelves.map((m, i) => (
                        <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                          {m.name}
                        </button>
                      ))}
                    </>
                  ) : null}
                  {v.tEditing ? (
                    <>
                      <button className="link danger" onClick={v.tDelete}>
                        {v.tDeleteLabel}
                      </button>
                    </>
                  ) : null}
                  <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                    {v.tErr}
                  </span>
                  <button className="btn end" onClick={v.tCancel}>
                    {'Cancel'}
                  </button>
                  <button className="btn btn-main" onClick={v.tSave}>
                    {v.tSaveLabel}
                  </button>
                </div>
              </section>
            </>
          ) : null}
          <section className="glass card topics">
            <div className="head">
              <h2 className="h2">{'Your topics'}</h2>
              <div className="end seg">
                {v.tabs.map((m, i) => (
                  <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="tpgrid">
              {v.topicRows.map((t, i) => (
                <button key={i} className={t.cls} aria-pressed={t.on} onClick={t.pick}>
                  <i style={{ background: t.hue }}></i>
                  <div>
                    <div className="tl">
                      <b>{t.title}</b>
                      <strong>{t.right}</strong>
                    </div>
                    <em>{t.sub}</em>
                  </div>
                </button>
              ))}
            </div>
            {v.listEmpty ? (
              <>
                <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {v.emptyText}
                </div>
              </>
            ) : null}
          </section>
          {v.hasTopic ? (
            <>
              <section className="glass card" id="study" style={{ marginBottom: 'var(--gap)' }}>
                <div className="tphead">
                  <div style={{ minWidth: '0' }}>
                    <h2 className="h2 ttl">{v.tpTitle}</h2>
                    <div className="muted">{v.tpSource}</div>
                  </div>
                  <div className="tpbtns">
                    <button className="btn" onClick={v.tpEdit}>
                      {'Edit topic'}
                    </button>
                    {v.tpLive ? (
                      <>
                        <button className={v.finCls} onClick={v.finTopic}>
                          {v.finLabel}
                        </button>
                      </>
                    ) : null}
                    {v.tpDone ? (
                      <>
                        <button className="btn" onClick={v.openAgain}>
                          {'Open it again'}
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="track" style={{ margin: '12px 0 7px' }}>
                  <div style={{ width: v.tpW }}></div>
                </div>
                <div className="tpline">
                  <b>{v.tpMain}</b>
                  <span className="muted">{v.tpTime}</span>
                </div>
                <div role="status" className="tphint" style={{ display: v.tpHintShow }}>
                  {v.tpHint}
                </div>
                <div className="kbar">
                  <div role="status" className="kmsg" style={{ display: v.msgShow }}>
                    <span>{v.msg}</span>
                    {v.canUndo ? (
                      <>
                        <button className="link" onClick={v.undo}>
                          {'Undo'}
                        </button>
                      </>
                    ) : null}
                  </div>
                  <button className="btn btn-main end" onClick={v.newTicket}>
                    {'+ Create ticket'}
                  </button>
                </div>
                {v.timerRun ? (
                  <>
                    <div className="timer">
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
                <div className="board">
                  {v.cols.map((c, i) => (
                    <div key={i} className={c.cls} onDragOver={c.dragOver} onDrop={c.drop}>
                      <div className="bhead">
                        <i></i>
                        <h3>{c.name}</h3>
                        <span>{c.count}</span>
                      </div>
                      {c.cards.map((k, i) => (
                        <article key={i} className={k.cls} draggable={k.still} onDragStart={k.drag} onDragEnd={k.dragEnd}>
                          <button className="kopen" aria-label={k.aria} onClick={k.open}>
                            {k.title}
                          </button>
                          <div className="kmeta">
                            <span className="kkey">{k.key}</span>
                            <span className={k.dueCls} style={{ display: k.dueShow }}>
                              {k.due}
                            </span>
                            {k.done ? (
                              <>
                                <button className="link end" onClick={k.reopen}>
                                  {'Reopen'}
                                </button>
                              </>
                            ) : null}
                          </div>
                          <div className="kwhen" style={{ display: k.planShow }}>
                            <div>{k.planned}</div>
                          </div>
                          <div className="kwhen" style={{ display: k.whenShow }}>
                            <div>{k.when}</div>
                            <div>{k.took}</div>
                          </div>
                          {k.hasNote ? (
                            <>
                              <button className="knote" aria-label={k.noteAria} title="Edit note" onClick={k.editNote}>
                                {k.noteText}
                              </button>
                            </>
                          ) : null}
                          {k.noteOn ? (
                            <>
                              <div className="knedit">
                                <textarea
                                  id="knote"
                                  className="in"
                                  aria-label="Note"
                                  placeholder="Anything worth keeping"
                                  value={k.noteVal}
                                  onChange={k.onNote}
                                  onKeyDown={k.noteKey}
                                  onBlur={k.noteSave}
                                ></textarea>
                                <button className="chip on" onMouseDown={k.hold} onClick={k.noteSave}>
                                  {'Save note'}
                                </button>
                              </div>
                            </>
                          ) : null}
                          {k.noNote ? (
                            <>
                              <button className="link knadd" aria-label={k.noteAdd} onClick={k.editNote}>
                                {'+ Add note'}
                              </button>
                            </>
                          ) : null}
                          <div className="kact">
                            {k.todo ? (
                              <>
                                <button className="chip" onClick={k.start}>
                                  {'Start'}
                                </button>
                              </>
                            ) : null}
                            {k.doing ? (
                              <>
                                <button className="chip on" onClick={k.finish}>
                                  {'Complete'}
                                </button>
                                {k.canTime ? (
                                  <>
                                    <button className="chip" onClick={k.time}>
                                      {'Start timer'}
                                    </button>
                                  </>
                                ) : null}
                                <button className="link end" onClick={k.back}>
                                  {'Move to To do'}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </article>
                      ))}
                      {c.empty ? (
                        <>
                          <p className="bempty">{c.emptyText}</p>
                        </>
                      ) : null}
                      {c.more ? (
                        <>
                          <button className="link" onClick={c.toggle}>
                            {c.moreLabel}
                          </button>
                        </>
                      ) : null}
                      {c.isTodo ? (
                        <>
                          <input
                            className="in"
                            type="text"
                            aria-label="Add a ticket"
                            placeholder="Add a ticket and press Enter"
                            value={v.quickT}
                            onChange={v.onQuickT}
                            onKeyDown={v.onQuickKey}
                          />
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : null}
          {v.noTopic ? (
            <>
              <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
                <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                  {'Add something you want to learn to get started.'}
                </div>
              </section>
            </>
          ) : null}
          {v.hasFocus ? (
            <>
              <section className="glass card" style={{ marginBottom: 'var(--gap)' }}>
                <div className="head">
                  <h2 className="h2">{'Links'}</h2>
                  <span className="muted" style={{ fontSize: 'var(--t2)' }}>
                    {v.fTitle}
                  </span>
                </div>
                <div>
                  <div className="nlinks">
                    <p className="nolinks">{'No links yet. Save a course page, video or article here.'}</p>
                    {v.links.map((l, i) => (
                      <div key={i} className="lrow">
                        <a href={l.url} target="_blank" rel="noopener noreferrer">
                          <i aria-hidden="true">
                            <svg
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1.2 1.2" />
                              <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
                            </svg>
                          </i>
                          <span>
                            <b>{l.name}</b>
                            <em>{l.url}</em>
                          </span>
                        </a>
                        <button className="icon" aria-label={l.aria} onClick={l.remove}>
                          {'✕'}
                        </button>
                      </div>
                    ))}
                    <div className="linkadd">
                      <input
                        className="in"
                        type="text"
                        aria-label="Link name"
                        placeholder="Name"
                        value={v.ln}
                        onChange={v.onLn}
                        onKeyDown={v.onLinkKey}
                      />
                      <input
                        className="in"
                        type="text"
                        aria-label="Link"
                        placeholder="Paste a link"
                        value={v.lu}
                        onChange={v.onLu}
                        onKeyDown={v.onLinkKey}
                      />
                      <button className="btn" onClick={v.addLink}>
                        {'Add'}
                      </button>
                    </div>
                    <div role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)', marginTop: '6px' }}>
                      {v.linkErr}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : null}
          <div className="pair flip">
            <section className="glass card">
              <div className="head">
                <h2 className="h2">{'What you learned'}</h2>
                <button className="btn end" onClick={v.logDay}>
                  {'+ Log a session'}
                </button>
                {v.canMore ? (
                  <>
                    <button className="link" onClick={v.toggleMore}>
                      {v.moreLabel}
                    </button>
                  </>
                ) : null}
              </div>
              {v.entries.map((x, i) => (
                <div key={i} className="jour" style={{ borderColor: x.hue }}>
                  <div style={{ minWidth: '0' }}>
                    <p style={{ display: x.noteShow }}>{x.note}</p>
                    <div className="muted">
                      <span>{x.title}</span>
                      {', '}
                      <span>{x.amount}</span>
                      {', '}
                      <span>{x.date}</span>
                    </div>
                  </div>
                  <button className="icon" aria-label={x.aria} title="Edit session" onClick={x.edit}>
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
                  <div className="muted" style={{ fontSize: 'var(--t2)' }}>
                    {'Your sessions and notes will show up here.'}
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
                <span style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15' }}>{v.weekTotal}</span>{' '}
                <Go className="aimlink end" href="/profile" title="Change this in Profile">
                  {v.goalText}
                </Go>
              </div>
              <div className="bars" style={{ minHeight: '120px' }}>
                {v.bars.map((b, i) => (
                  <button key={i} className="bar" disabled={b.off} aria-label={b.aria} title={b.aria} onClick={b.pick}>
                    <span className="bn">{b.total}</span>
                    <span className="bt">
                      <em style={{ bottom: v.goalLine, display: v.goalShow }}></em>
                      {b.parts.map((q, i) => (
                        <i key={i} style={{ height: q.h, background: q.bg }}></i>
                      ))}
                    </span>
                    <span style={{ fontSize: 'var(--t1)', color: b.color, fontWeight: b.weight }}>{b.label}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontSize: 'var(--t1)', margin: '14px 0' }}>
                {v.keys.map((k, i) => (
                  <span key={i} className="key">
                    <i style={{ background: k.bg }}></i>
                    <span>{k.name}</span>
                  </span>
                ))}
              </div>
              <div className="stats row">
                <div>
                  <b>{v.streak}</b>
                  <span className="muted">{'in a row'}</span>
                </div>
                <div>
                  <b>{v.monthTime}</b>
                  <span className="muted">{'studied this month'}</span>
                </div>
                <div>
                  <b>{v.monthDone}</b>
                  <span className="muted">{'completed this month'}</span>
                </div>
              </div>
            </section>
          </div>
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
      </>
    )
  }
}
