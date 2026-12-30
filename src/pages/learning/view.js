// The Learning page: topics, board and calendar. Plain code that draws into its own shadow root, so its styles and the app's never meet.
//   D is the learner's data, a working copy of the store. U is what is on screen; it stays while the app is open
import { add, day, fromStore, gap, iso, monday, pad, today, toStore, wd } from './model'
import css from './style.css?inline'

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], TYPES = ['Learn', 'Practice', 'Project', 'Review', 'Task']
const COLS = [['backlog', 'Backlog'], ['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']]
const GOALS = [0, 30, 60, 120, 180, 240, 300, 420, 600, 900], LENS = [15, 30, 45, 60, 90, 120, 180]
const screens = new Map() // what each account last looked at

/** opts: user, view, read(): the stored data, save(data), go(view) */
export function mount(host, opts) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' }), end = new AbortController()
  root.innerHTML = `<style>${css}</style><div id="app"></div><div id="pop" popover="manual"></div><div id="msg" role="status" popover="manual"></div>`
  const on = (target, name, fn, capture = false) => target.addEventListener(name, fn, { capture, signal: end.signal })
  const $ = (s) => root.querySelector(s)
  /** Popups and messages go on top of everything, the app's menu included */
  const lift = (el, up) => { if (el.showPopover && el.matches(':popover-open') !== up) el[up ? 'showPopover' : 'hidePopover']() }
  let D, U, undo = null, msgT, START = 420, END = 1380
  let pull = null, pulled = false, drag = '', grab = 0
  /** The calendar shows 7:00 to 23:00, and more when something is planned outside that */
  const hours = () => { const all = [...D.busy, ...D.tickets.flatMap((k) => k.plan ? [k.plan] : [])]; START = Math.min(420, ...all.map((x) => Math.floor(x.at / 60) * 60)); END = Math.min(1440, Math.max(1380, ...all.map((x) => Math.ceil((x.at + x.len) / 60) * 60))) }

  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
  const HUE = ['--h0', '--h1', '--h2', '--h3', '--h4', '--h5'], STAGE = ['Not started', 'Learnt', 'Practised', 'Confident']
  const sub = (id) => D.subs.find((s) => s.id === id)
  const hue = (id) => `style="--c:var(${HUE[Math.max(0, D.subs.findIndex((s) => s.id === id)) % 6]})"`
  const clock = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60)
  const hm = (m) => { m = Math.round(m); const a = Math.floor(m / 60), b = m % 60; return a ? a + ' h' + (b ? ' ' + b + ' min' : '') : b + ' min' }
  const nice = (d) => day(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const when = (d) => { const n = gap(today(), d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : nice(d) }
  const cap = (s) => s[0].toUpperCase() + s.slice(1)
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const topics = () => D.subs.flatMap((s) => s.mods.flatMap((m, i) => m.topics.map((t) => ({ t, s, m, i }))))
  const find = (id) => topics().find((x) => x.t.id === id)
  const tick = (id) => D.tickets.find((k) => k.id === id)
  const opt = (list, v) => list.map((o) => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${h(a)}"${String(a) === String(v) ? ' selected' : ''}>${h(b)}</option>` }).join('')
  const times = (from = START, to = END) => { const o = []; for (let m = from; m <= to; m += 15) o.push([m, clock(m)]); return o }
  const subOpts = () => D.subs.map((s) => [s.id, s.name])

  function save() { const to = toStore(D, opts.read()); to.tickets.forEach((k, i) => { D.tickets[i].log = k.log }); opts.save(to) } // each move was just added to its ticket's history
  /** Every change goes through here, so each one can be undone */
  function change(text, fn) { const was = JSON.stringify(D); fn(); D.tickets.forEach(settle); save(); if (text) { undo = was; say(text) } else if (undo) hush(); draw() }
  const hush = () => { clearTimeout(msgT); undo = null; $('#msg').innerHTML = ''; lift($('#msg'), false) }
  function say(t) { clearTimeout(msgT); $('#msg').innerHTML = `<div class="msg"><span>${h(t)}</span>${undo ? '<button data-a="undo">Undo</button>' : ''}</div>`; lift($('#msg'), true); msgT = setTimeout(hush, 7000) }

  // sprints: a named stretch of time with chosen topics. A ticket outside every sprint is in the backlog
  const active = () => D.sprints.find((x) => x.state === 'active'), soon = () => D.sprints.filter((x) => x.state === 'planned')
  const viewed = () => D.sprints.find((x) => x.id === U.sp) || active() || soon()[0] || D.sprints[D.sprints.length - 1]
  const cur = () => { const v = viewed(); return v && v.state !== 'done' ? v : active() || soon()[0] }
  const inSprint = (x) => x ? D.tickets.filter((k) => k.sprint === x.id && k.status !== 'backlog') : []
  /** Keeps status and sprint in step: backlog means no sprint, and open work always belongs to an open one */
  function settle(k) {
    if (k.status === 'backlog') { k.sprint = ''; return }
    const s = D.sprints.find((x) => x.id === k.sprint)
    if (k.status === 'done' ? !s : !s || s.state === 'done') k.sprint = cur()?.id || ''
    if (!k.sprint && k.status !== 'done') { k.status = 'backlog'; return }
    const t = D.sprints.find((x) => x.id === k.sprint); if (t && t.state !== 'done' && !t.topics.includes(k.sub)) t.topics.push(k.sub)
  }
  const tag = (st) => `<span class="tg ${st}">${COLS.find((c) => c[0] === st)[1]}</span>`

  // what a learner needs to know ----------------------------------------------------------------
  const live = () => D.subs.filter((s) => s.status === 'now')
  const targets = () => D.targets.filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date) || (a.at ?? 0) - (b.at ?? 0))
  const covers = (e) => (sub(e.sub)?.mods || []).filter((_, i) => e.mods.includes(i)).flatMap((m) => m.topics)
  const names = (e) => { const s = sub(e.sub), l = e.mods.map((i) => s.mods[i]?.title).filter(Boolean); return l.length === s.mods.length && l.length > 1 ? 'All sections' : l.length > 2 ? l.length + ' sections' : l.join(' and ') }
  const week = (id) => { const M = monday(today()); return D.logs.filter((l) => l.d >= M && l.d <= add(M, 6) && (!id || l.sub === id)).reduce((a, l) => a + l.m, 0) }
  /** The few things worth doing now, best first, each with its reason. Works with or without any dates */
  function ideas() {
    const T = today(), out = [], on = new Set(live().map((s) => s.id))
    for (const e of targets()) { const d = gap(T, e.date); if (d > 30 || !on.has(e.sub)) continue
      const c = covers(e), left = c.filter((t) => t.s < 2).length
      c.forEach((t, i) => { if (t.s < 2) out.push({ id: t.id, score: (3 - t.s) * 60 / (d + 1) - i / 10, title: t.name, sub: e.sub, why: `${e.name} is ${when(e.date)}. ${left} of ${c.length} lessons for it still need practice.`, verb: t.s ? 'Practise' : 'Learn' }) }) }
    for (const k of D.tickets) if (k.due && on.has(k.sub) && ['todo', 'doing'].includes(k.status)) { const d = gap(T, k.due); if (d <= 2) out.push({ ticket: k.id, score: d < 0 ? 200 : 120 / (d + 1), title: k.title, sub: k.sub, why: d < 0 ? `It was due ${when(k.due)}.` : `It's due ${when(k.due)}.`, verb: 'Work on:' }) }
    for (const { t, s } of topics()) if (on.has(s.id) && t.s === 2 && gap(t.at, T) > 14) out.push({ id: t.id, score: 3 + gap(t.at, T) / 30, title: t.name, sub: s.id, why: `You practised it ${gap(t.at, T)} days ago. Go over it before it fades.`, verb: 'Review' })
    for (const s of live()) { const t = s.mods.flatMap((m) => m.topics).find((x) => x.s < 2), w = week(s.id); if (t) out.push({ id: t.id, score: 5 + Math.max(0, s.goal - w) / 60, title: t.name, sub: s.id, why: s.goal > w ? `It's next in ${s.name}. You have ${hm(s.goal - w)} left of this week's goal.` : `It's next in ${s.name}.`, verb: t.s ? 'Practise' : 'Learn' }) }
    return out.sort((a, b) => b.score - a.score).filter((x, i, a) => a.findIndex((y) => y.title === x.title) === i)
  }

  // shell -------------------------------------------------------------------------------------------
  function draw() {
    hours()
    const V = [['topics', 'Topics'], ['board', 'Board'], ['calendar', 'Calendar']], keep = root.activeElement?.id
    const act = { topics: ['subject', '+ Add a topic'], board: ['new', '+ Create ticket'], calendar: ['new', '+ Create ticket'] }[U.view]
    $('#app').innerHTML = `<div class="wrap ${U.view === 'topics' ? '' : 'cal'}"><header class="top"><h1>Learning</h1><nav class="seg" aria-label="Learning views">${V.map(([a, b]) => `<button data-a="view" data-v="${a}" class="${U.view === a ? 'on' : ''}"${U.view === a ? ' aria-current="page"' : ''}>${b}</button>`).join('')}</nav><div class="end row" id="tim"></div>${U.view === 'topics' && D.subs.length ? '<button class="b" data-a="log">Log time</button>' : ''}<button class="b p" data-a="${act[0]}">${act[1]}</button></header>${{ topics: overview, board, calendar }[U.view]()}</div>`
    timer(); found(); if (keep) root.getElementById(keep)?.focus({ preventScroll: true })
  }
  const spent = () => { const t = D.timer; return t ? t.was + (t.on ? Date.now() - t.on : 0) : 0 }
  function timer() {
    const t = D.timer, box = $('#tim'); if (!box) return
    if (!t) { box.innerHTML = ''; return }
    const s = Math.floor(spent() / 1e3)
    box.innerHTML = `<div class="tim"><span>${h(t.title)}</span><b>${pad(Math.floor(s / 60))}:${pad(s % 60)}</b><button class="b s" data-a="pause">${t.on ? 'Pause' : 'Resume'}</button><button class="b s p" data-a="finish">Finish</button></div>`
  }

  // topics -------------------------------------------------------------------------------------------
  const STATUS = [['now', 'Learning now'], ['later', 'Later'], ['done', 'Finished']]
  function overview() {
    if (!D.subs.length) return `<section class="card" style="margin:auto;text-align:center;padding:44px"><h2>What do you want to learn?</h2><p class="m" style="margin:8px 0 18px">Add a topic, then split it into sections and lessons.</p><button class="b p" data-a="subject">+ Add a topic</button></section>`
    const I = ideas(), it = I[U.skip % (I.length || 1)], X = targets(), list = D.subs.filter((s) => s.status === U.st), goal = live().reduce((a, s) => a + s.goal, 0)
    if (!list.some((s) => s.id === U.sub)) { U.sub = (U.st === 'now' && it?.sub) || list[0]?.id || ''; U.mod = Math.max(0, sub(U.sub)?.mods.findIndex((m) => it?.id ? m.topics.some((t) => t.id === it.id) : m.topics.some((t) => t.s < 2)) ?? 0) }
    const S = sub(U.sub), most = Math.min(6, Math.max(3, ...list.map((s) => s.mods.length))), inX = (s, i) => X.find((e) => e.sub === s.id && e.mods.includes(i))
    if (S && !S.mods[U.mod]) U.mod = 0
    return `<div class="duo"><section class="card next"><p class="m">Next up</p>${it ? `<p class="big">${it.verb} ${h(it.title)}</p><p class="m">${h(sub(it.sub).name)}</p><p style="padding-top:4px">${h(it.why)}</p><div class="row">${D.timer ? '<span class="m">Your timer is running.</span>' : `<button class="b p" data-a="start" data-id="${it.id || ''}" data-k="${it.ticket || ''}">Start timer</button>`}${I.length > 1 ? '<button class="b" data-a="skip">Something else</button>' : ''}</div>` : '<p class="big">You are all caught up</p><p>Add a lesson or a new topic to keep going.</p>'}</section>
    <section class="card"><div class="hd"><h2>Target dates</h2><span class="m">${hm(week())} learning this week${goal ? ', goal ' + hm(goal) : ''}</span><button class="lk end" data-a="target">+ Add a target date</button></div><div class="exs">${X.slice(0, 4).map((e) => { const c = covers(e), r = c.filter((t) => t.s > 1).length, d = gap(today(), e.date); return `<button class="ex" data-a="target" data-id="${e.id}"><b>${d}<small>${d === 1 ? 'day' : 'days'} left</small></b><span><b>${h(e.name)}</b><br><span class="m">${h(sub(e.sub).name)}, ${nice(e.date)}${e.at === null ? '' : ' ' + clock(e.at)}. ${h(names(e))}</span></span><div><p class="m">${r} of ${c.length} lessons ready</p><div class="bar"><i style="width:${c.length ? r / c.length * 100 : 0}%"></i></div></div></button>` }).join('')}</div>${X.length ? '' : '<div class="empty">No dates to work towards, and that is fine. Add one for an exam, a certificate, an interview or a finish date.</div>'}</section></div>
    <div class="lower"><section class="card"><div class="hd"><h2>Your topics</h2><select class="sel sm" id="st" data-c="st" aria-label="Which topics" style="margin:0">${opt(STATUS.map(([a, b]) => [a, `${b} (${D.subs.filter((s) => s.status === a).length})`]), U.st)}</select>${X.length ? `<button class="b s ${U.only ? 'p' : ''}" data-a="only" aria-pressed="${!!U.only}">Only with a target date</button>` : ''}<div class="key end"><span><i></i>Not started</span><span><i class="s1"></i>Learnt</span><span><i class="s2"></i>Practised</span><span><i class="s3"></i>Confident</span></div></div>
    <div class="find"><input class="in" id="find" type="search" value="${h(U.q)}" placeholder="Find a lesson in any topic" aria-label="Find a lesson" autocomplete="off"><div id="found" hidden></div></div>
    ${list.length ? `<div class="map" style="--n:${most}">${list.map((s) => { const all = s.mods.flatMap((m) => m.topics), dn = all.filter((t) => t.s > 0).length, w = week(s.id)
      return `<div class="sr"><button class="sub" data-a="subject" data-id="${s.id}"><i class="sw" ${hue(s.id)}></i><span>${h(s.name)}<small>${dn} of ${all.length} learnt</small></span></button><div class="secs">${s.mods.map((m, i) => { const e = inX(s, i); return `<button class="mod ${s.id === U.sub && i === U.mod ? 'on' : ''} ${e ? 'exam' : ''} ${U.only && !e ? 'dim' : ''}" data-a="mod" data-s="${s.id}" data-m="${i}" aria-label="${h(s.name)}, ${h(m.title)}, ${m.topics.filter((t) => t.s).length} of ${m.topics.length} lessons learnt${e ? ', needed for ' + h(e.name) : ''}"><span class="tn">${h(m.title)}</span>${nx(m)}<span class="st">${m.topics.map((t) => `<i class="s${t.s}"></i>`).join('')}</span></button>` }).join('')}</div><button class="at" data-a="subject" data-id="${s.id}">${hm(w)}<small>${s.goal ? 'of ' + hm(s.goal) + ' goal' : 'this week'}</small></button></div>` }).join('')}</div><p class="m" style="margin-top:12px">${X.length ? 'Sections with an orange outline are needed for a target date. ' : ''}Time on the right is this week. Click any section to open it.</p>` : '<div class="empty">No topics here.</div>'}</section>
    ${S ? panel(S, S.mods[U.mod]) : '<section class="card"><div class="empty">Pick a topic to see its lessons.</div></section>'}</div>`
  }
  const about = (t) => t.about ?? ''
  /** Lessons in every topic whose name, description, section or topic holds all the words typed */
  function found() {
    const box = $('#found'); if (!box) return
    const w = U.q.toLowerCase().split(/\s+/).filter(Boolean); box.hidden = !w.length; if (!w.length) { box.innerHTML = ''; return }
    const L = topics().filter(({ t, s, m }) => { const x = [t.name, about(t), m.title, s.name].join(' ').toLowerCase(); return w.every((y) => x.includes(y)) }).sort((a, b) => b.t.name.toLowerCase().includes(w[0]) - a.t.name.toLowerCase().includes(w[0]))
    box.innerHTML = L.slice(0, 8).map(({ t, s, m }) => `<button class="fr" data-a="open" data-id="${t.id}"><b>${h(t.name)}</b><span class="m">${h(s.name)}, ${h(m.title)}. ${STAGE[t.s]}</span>${about(t) ? `<span>${h(about(t))}</span>` : ''}</button>`).join('') + (L.length > 8 ? `<p class="m">${L.length - 8} more. Type another word to narrow it down.</p>` : '') || `<div class="empty">No lesson matches "${h(U.q)}".</div>`
  }
  const nx = (m) => { const t = m.topics.find((x) => x.s < 2); return `<span class="nx">${t ? (t.s ? 'Practise ' : 'Learn ') + h(t.name) : m.topics.length ? 'All practised' : 'No lessons yet'}</span>` }
  function panel(S, mod) {
    const n = mod.topics.length, ready = mod.topics.filter((t) => t.s > 1).length
    return `<section class="card sect"><header class="sh"><div class="row"><p>${h(S.name)}</p><button class="lk end" data-a="section">+ Add a section</button></div><div class="hd"><h2>${h(mod.title)}</h2><button class="lk" data-a="modname">Edit section</button></div>${n ? `<span class="st">${mod.topics.map((t) => `<i class="s${t.s}"></i>`).join('')}</span><p class="sum"><b>${ready} of ${n} ${n === 1 ? 'lesson' : 'lessons'} practised</b>${ready < n ? `<span>Next: ${nx(mod)}</span>` : ''}</p>` : ''}</header>
    <div class="lessons">${mod.topics.map((t) => { const k = D.tickets.find((x) => x.topic === t.id && x.status !== 'done'), a = about(t); return `<article class="ls ${U.hit === t.id ? 'hit' : ''}" id="l-${t.id}"><button class="lt" data-a="lesson" data-id="${t.id}" aria-label="Edit ${h(t.name)}"><b>${h(t.name)}</b><span class="lk">Edit</span></button>${a ? `<p>${h(a)}</p>` : `<button class="lk" data-a="lesson" data-id="${t.id}" data-n="about">+ Describe this lesson</button>`}<div class="row"><div class="steps" role="group" aria-label="How far you are with ${h(t.name)}">${[1, 2, 3].map((n) => `<button data-a="stage" data-id="${t.id}" data-n="${n}" class="${t.s >= n ? 's' + n : ''}" aria-pressed="${t.s >= n}">${STAGE[n]}</button>`).join('')}</div>${k ? `<button class="lk end" data-a="ticket" data-id="${k.id}">${h(S.code)}-${k.n} on the board</button>` : `<button class="lk end" data-a="new" data-t="${t.id}">+ Add to board</button>`}</div></article>` }).join('') || '<div class="empty">No lessons yet. Add the first one below.</div>'}</div>
    <form data-f="topic" class="addl"><input class="in" id="ntopic" placeholder="Add a lesson" aria-label="New lesson" maxlength="80"><div class="row" style="flex-wrap:nowrap"><input class="in" id="nabout" placeholder="What is it about? (optional)" aria-label="What the new lesson is about" maxlength="160"><button class="b">Add</button></div></form>
    <h3 class="lh">Links</h3>${mod.links.map((l, i) => `<div class="row">${/^https?:/i.test(l.u) ? `<a href="${h(l.u)}" target="_blank" rel="noopener" style="color:inherit">${h(l.n)}</a>` : `<span>${h(l.n)}</span>`}<button class="lk end" data-a="unlink" data-n="${i}">Remove</button></div>`).join('')}<form data-f="link" class="row"><select class="sel" id="lkind" aria-label="Kind of link">${opt(['Notes', 'Article', 'Video', 'Course', 'Book', 'Practice questions'])}</select><input class="in" id="lurl" style="flex:1 1 130px;width:0" placeholder="Paste a link" inputmode="url" aria-label="Link"><button class="b">Save</button></form></section>`
  }

  // board -------------------------------------------------------------------------------------------
  const shown = (k) => (!U.fs || k.sub === U.fs) && (!U.ft || k.type === U.ft)
  /** The same strip on top of the board and the calendar */
  function strip() {
    const v = viewed(), T = today(), filters = `<select class="sel" id="fs" data-c="fs" aria-label="Topic">${opt([['', 'All topics'], ...subOpts()], U.fs)}</select><select class="sel" id="ft" data-c="ft" aria-label="Kind of work">${opt([['', 'All kinds of work'], ...TYPES], U.ft)}</select>`
    if (!v) return `<section class="card sprint"><div class="row"><h2>No sprint yet</h2><span class="m">Name one, choose its topics, and pull work in from the backlog.</span><button class="b p end" data-a="sprint">+ Create a sprint</button></div><div class="row">${filters}</div></section>`
    const K = inSprint(v), dn = K.filter((k) => k.status === 'done').length, left = gap(T, v.to), wait = gap(T, v.from)
    const time = v.state === 'done' ? 'Completed' : v.state === 'planned' ? (wait > 0 ? `Starts ${when(v.from)}` : 'Not started') : left < 0 ? `Ended ${when(v.to)}` : left === 0 ? 'Last day' : `${left} ${left === 1 ? 'day' : 'days'} left`
    return `<section class="card sprint"><div class="row"><select class="sel big" id="sp" data-c="sp" aria-label="Sprint">${opt(D.sprints.map((x) => [x.id, x.name + { active: '', planned: ' (next)', done: ' (completed)' }[x.state]]), v.id)}</select><b class="${v.state === 'active' && left < 2 ? 'due hot' : ''}">${time}</b><span class="m">${nice(v.from)} to ${nice(v.to)}</span><div class="row end">${v.state === 'done' ? '' : `<button class="b s" data-a="sprint" data-id="${v.id}">Edit sprint</button>`}<button class="b s" data-a="sprint">+ New sprint</button>${v.state === 'active' ? '<button class="b s p" data-a="finishsprint">Complete sprint</button>' : v.state === 'planned' ? '<button class="b s p" data-a="startsprint">Start sprint</button>' : ''}</div></div>
    ${v.goal ? `<p>${h(v.goal)}</p>` : ''}<div class="row"><div class="prog"><div class="bar"><i style="width:${K.length ? dn / K.length * 100 : 0}%"></i></div><span class="m">${dn} of ${K.length} done</span></div><div class="row chips">${v.topics.map((id) => sub(id) && `<span class="tag"><i class="sw" ${hue(id)}></i>${h(sub(id).name)}</span>`).filter(Boolean).join('')}</div><div class="row end">${U.fs || U.ft ? '<button class="lk" data-a="clear">Show everything</button>' : ''}${filters}</div></div></section>`
  }
  function board() {
    const v = viewed()
    return `${strip()}<div class="cols">${COLS.map(([id, name]) => { let L = D.tickets.filter((k) => k.status === id && shown(k) && (id === 'backlog' || k.sprint === v?.id || (id === 'done' && !k.sprint))); L.sort(id === 'done' ? (a, b) => b.moved - a.moved : (a, b) => (a.due || '9').localeCompare(b.due || '9')); const n = L.length; if (id === 'done' && !U.alldone) L = L.slice(0, 5)
      return `<section class="col ${id}" data-col="${id}" aria-label="${name}"><header><h3>${tag(id)}</h3><span class="m">${n}</span>${v?.state === 'done' && id !== 'backlog' ? '' : `<button class="ic end" data-a="new" data-st="${id}" aria-label="Create a ticket in ${name}">+</button>`}</header>${L.map(card).join('') || `<div class="empty">${id === 'backlog' ? 'Work for later goes here.' : v?.state === 'done' ? 'This sprint is completed.' : !v ? 'Create a sprint to start.' : { todo: 'Pull work in from the backlog.', doing: 'Start something from To do.', done: 'Finished work shows here.' }[id]}</div>`}${n > L.length ? `<button class="lk" data-a="alldone">Show all ${n}</button>` : ''}</section>` }).join('')}</div>`
  }
  function due(k) { if (!k.due || k.status === 'done') return ''; const d = gap(today(), k.due); return `<span class="due ${d < 2 ? 'hot' : 'm'}">${d < 0 ? 'Was due' : 'Due'} ${when(k.due)}</span>` }
  const code = (k) => (sub(k.sub)?.code || '?') + '-' + k.n
  function since(ms) { const d = new Date(ms); return when(iso(d)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) }
  function card(k) {
    const dn = k.list.filter((x) => x.d).length, run = D.timer?.k === k.id
    const act = { todo: ['doing', 'Start'], doing: ['done', 'Finish'], backlog: ['todo', 'Add to sprint'], done: ['doing', 'Reopen'] }[k.status]
    return `<article class="tk" draggable="true" data-drag="${k.id}"><div class="row"><span class="tag"><i class="sw" ${hue(k.sub)}></i>${h(code(k))} ${h(k.type)}</span><span class="end">${due(k)}</span></div><button class="t" data-a="ticket" data-id="${k.id}">${h(k.title)}</button>
    ${k.list.length ? `<div class="row" style="flex-wrap:nowrap"><div class="bar" style="flex:1"><i style="width:${dn / k.list.length * 100}%"></i></div><span class="m">${dn} of ${k.list.length} steps</span></div>` : ''}
    ${k.ask && k.status !== 'done' ? `<p class="q">${h(k.ask)}</p>${k.who ? `<span class="m">Ask: ${h(k.who)}</span>` : ''}` : ''}
    ${k.plan && k.status !== 'done' ? `<span class="m">Planned ${when(k.plan.date)}, ${clock(k.plan.at)}</span>` : ''}${k.status === 'done' ? `<span class="m">Finished ${since(k.moved)}</span>` : k.status === 'doing' ? `<span class="m">Started ${since(k.moved)}</span>` : ''}
    <div class="row"><button class="b s ${k.status === 'todo' || k.status === 'doing' ? 'p' : ''}" data-a="move" data-id="${k.id}" data-to="${act[0]}">${act[1]}</button>${k.status === 'doing' ? `${run ? '<span class="m">Timer running</span>' : D.timer ? '' : `<button class="b s" data-a="start" data-k="${k.id}">Timer</button>`}<button class="b s" data-a="move" data-id="${k.id}" data-to="backlog">To backlog</button>` : ''}</div></article>`
  }
  function move(id, to) {
    const k = tick(id); if (!k || k.status === to) return
    if (to !== 'backlog' && k.status === 'backlog' && !cur()) return show({ kind: 'sprint', err: 'Create a sprint first, then pull work into it.', f: newSprint([k.id]) })
    const into = k.status === 'backlog' && cur()
    const t = to === 'done' && k.topic && find(k.topic)?.t, up = t ? ({ Review: 3, Practice: 2, Project: 2 }[k.type] || 1) : 0
    change(to === 'done' ? `${code(k)} finished.${t && t.s < up ? ' ' + t.name + ' is now ' + STAGE[up].toLowerCase() + '.' : ''}` : `${code(k)} moved to ${COLS.find((c) => c[0] === to)[1]}${into ? ' in ' + into.name : ''}.`, () => {
      if (D.timer?.k === id && to !== 'doing') stop()
      k.status = to; k.moved = Date.now(); if (t && t.s < up) { t.s = up; t.at = today() }
    })
  }
  const copy = (o) => JSON.parse(JSON.stringify(o))
  function stop() { const t = D.timer, m = Math.max(1, Math.round(spent() / 6e4)); D.logs.push({ id: uid(), d: today(), m, sub: t.sub, k: t.k, note: '' }); D.timer = null; return m }

  // calendar ----------------------------------------------------------------------------------------
  const onDay = (d) => D.busy.filter((c) => c.days.includes(wd(d))).map((c) => ({ c, at: c.at, len: c.len, off: !!D.off[c.id + '|' + d] }))
  const study = (d) => D.tickets.filter((k) => k.plan?.date === d).map((k) => ({ k, at: k.plan.at, len: k.plan.len }))
  function free(d, min = 45) {
    const now = new Date(), from = d === today() ? Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15 : START; if (d < today()) return []
    const B = [...onDay(d).filter((x) => !x.off), ...study(d), ...D.targets.filter((e) => e.date === d && e.at !== null).map((e) => ({ at: e.at, len: 120 }))].sort((a, b) => a.at - b.at), out = []
    let p = Math.max(START, from); for (const b of B) { if (b.at - p >= min) out.push([p, b.at]); p = Math.max(p, b.at + b.len) } if (END - 30 - p >= min) out.push([p, END - 30]); return out
  }
  function lanes(L) { L.sort((a, b) => a.at - b.at); let g = [], end = 0; const close = () => { g.forEach((x) => { x.of = Math.max(...g.map((y) => y.lane)) + 1 }); g = [] }
    for (const x of L) { if (x.at >= end) close(); const used = g.filter((y) => y.at + y.len > x.at).map((y) => y.lane); x.lane = 0; while (used.includes(x.lane)) x.lane++; g.push(x); end = Math.max(end, x.at + x.len) } close(); return L }
  const waiting = () => inSprint(viewed()).filter((k) => ['todo', 'doing'].includes(k.status) && shown(k) && sub(k.sub).status === 'now' && (!k.plan || k.plan.date < today())).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))
  function calendar() {
    const T = today(), M = monday(U.on), mode = U.mode, days = mode === 'day' ? [U.on] : Array.from({ length: 7 }, (_, i) => add(M, i)), W = waiting()
    const title = mode === 'month' ? day(U.on).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : mode === 'day' ? cap(when(U.on)) + (Math.abs(gap(T, U.on)) < 2 ? ', ' + nice(U.on) : '') : day(M).getDate() + (day(M).getMonth() !== day(add(M, 6)).getMonth() ? ' ' + day(M).toLocaleDateString('en-GB', { month: 'short' }) : '') + ' to ' + day(add(M, 6)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    const planned = days.flatMap(study).reduce((a, x) => a + x.len, 0), busy = days.flatMap((d) => onDay(d).filter((x) => !x.off)).reduce((a, x) => a + x.len, 0)
    return `${strip()}<div class="row"><button class="ic" data-a="go" data-n="-1" aria-label="Earlier">‹</button><h2 style="font-size:21px">${title}</h2><button class="ic" data-a="go" data-n="1" aria-label="Later">›</button><button class="b s" data-a="now">Today</button><div class="seg end">${['day', 'week', 'month'].map((x) => `<button data-a="mode" data-v="${x}" class="${mode === x ? 'on' : ''}" aria-pressed="${mode === x}">${cap(x)}</button>`).join('')}</div></div>
    <div class="cgrid"><aside class="card plan" data-unplan="1"><h2>To plan</h2>${W.length ? `<p class="m">Drag onto the calendar, or click or pull over a free time.</p><label class="m">At most <select class="sel sm" id="cap" data-c="cap" style="margin:0 4px">${opt([30, 60, 90, 120, 180, 240].map((m) => [m, hm(m)]), D.cap)}</select> a day</label><button class="b p" data-a="fill">Fit into my free time</button>${W.map((k) => `<div class="tk pl" draggable="true" data-drag="${k.id}"><div class="row"><span class="tag"><i class="sw" ${hue(k.sub)}></i>${h(code(k))} ${h(k.type)}</span><span class="end">${tag(k.status)}</span></div><button class="t" data-a="ticket" data-id="${k.id}">${h(k.title)}</button>${due(k) ? `<span>${due(k)}</span>` : '<span class="m">No due date</span>'}</div>`).join('')}` : `<div class="empty">${inSprint(viewed()).some((k) => k.status !== 'done') ? 'Everything has a time.' : 'Nothing open in this sprint.'}</div>`}
    <div style="margin-top:auto;padding-top:14px" class="m">${mode === 'month' ? '' : `<p>Busy: ${hm(busy)}</p><p>Learning planned: ${hm(planned)}</p>`}<button class="lk" data-a="busy">+ Add a busy time</button></div></aside>
    ${mode === 'month' ? month(T) : grid(days, T)}</div>`
  }
  const edge = (d) => { const v = viewed(); return v && (d === v.from || d === v.to) ? `<span class="fl sp" title="${h(v.name)}">Sprint ${d === v.from ? 'starts' : 'ends'}</span>` : '' }
  function grid(days, T) {
    const N = (END - START) / 60, y = (m) => (m - START) / (END - START) * 100, now = new Date(), nm = now.getHours() * 60 + now.getMinutes()
    return `<section class="card wk" style="--n:${days.length};--hrs:${N}"><span></span>${days.map((d) => `<button class="dh ${d === T ? 'now' : ''}" data-a="day" data-d="${d}">${WD[wd(d)]}<b>${day(d).getDate()}</b></button>`).join('')}
    <span></span>${days.map((d) => `<div class="all">${D.targets.filter((e) => e.date === d).map((e) => `<button class="fl e" data-a="target" data-id="${e.id}" title="${h(sub(e.sub)?.name)}, ${h(e.name)}">${h(e.name)}</button>`).join('')}${D.tickets.filter((k) => k.due === d && k.status !== 'done' && shown(k)).map((k) => `<button class="fl" data-a="ticket" data-id="${k.id}" title="Due: ${h(k.title)}">Due ${h(code(k))}</button>`).join('')}${edge(d)}</div>`).join('')}
    <div class="hrs" aria-hidden="true">${Array.from({ length: N - 1 }, (_, i) => `<span style="top:${(i + 1) / N * 100}%">${clock(START + (i + 1) * 60)}</span>`).join('')}</div>
    ${days.map((d) => { const L = lanes([...onDay(d), ...study(d).filter((x) => shown(x.k))]), pos = (x) => `top:${y(Math.max(START, x.at))}%;height:${y(Math.min(END, x.at + x.len)) - y(Math.max(START, x.at))}%;left:${(x.lane || 0) / (x.of || 1) * 100}%;width:${100 / (x.of || 1)}%`
      return `<div class="day ${d === T ? 'now' : ''}" data-day="${d}">${free(d).filter(([a, b]) => b - a >= 60).map(([a, b]) => `<button class="ev g" style="${pos({ at: a, len: b - a })}" data-a="slot" data-d="${d}" data-at="${a}" data-len="${Math.min(60, b - a)}"><span>+ ${hm(b - a)} free</span></button>`).join('')}${L.map((x) => x.c ? `<button class="ev c ${x.off ? 'a' : ''}" style="${pos(x)}" data-a="block" data-id="${x.c.id}" data-d="${d}"><b>${h(x.c.name)}</b><span>${clock(x.at)} to ${clock(x.at + x.len)}</span></button>` : `<button class="ev s ${x.k.status}" draggable="true" data-drag="${x.k.id}" style="${pos(x)}" data-a="ticket" data-id="${x.k.id}" title="${h(x.k.title)}">${x.len < 60 ? `<b>${tag(x.k.status)} ${h(x.k.title)}</b>` : `<b>${h(x.k.title)}</b><span class="tl">${tag(x.k.status)} ${clock(x.at)}, ${hm(x.len)}</span>`}<i class="rz" data-rz="${x.k.id}" title="Drag to change how long"></i></button>`).join('')}${d === T && nm > START && nm < END ? `<i class="nowl" style="top:${y(nm)}%"></i>` : ''}</div>` }).join('')}</section>`
  }
  function month(T) {
    const f = U.on.slice(0, 8) + '01', s = monday(f), last = iso(new Date(day(f).getFullYear(), day(f).getMonth() + 1, 0)), n = Math.ceil((gap(s, last) + 1) / 7) * 7
    return `<section class="card" style="display:flex;flex-direction:column"><div class="wd">${WD.map((x) => `<span>${x}</span>`).join('')}</div><div class="mon" style="flex:1">${Array.from({ length: n }, (_, i) => { const d = add(s, i), E = D.targets.filter((e) => e.date === d), K = D.tickets.filter((k) => k.due === d && k.status !== 'done' && shown(k)), P = study(d).filter((x) => shown(x.k)); return `<button class="md ${d.slice(0, 7) !== f.slice(0, 7) ? 'out' : ''} ${d === T ? 'now' : ''}" data-a="day" data-d="${d}" data-day="${d}"><b>${day(d).getDate()}</b>${edge(d)}${E.map((e) => `<span class="fl e">${h(e.name)}</span>`).join('')}${K.slice(0, 2).map((k) => `<span class="fl">Due ${h(code(k))}</span>`).join('')}${P.length ? `<span class="m">${hm(P.reduce((a, x) => a + x.len, 0))} learning</span>` : ''}</button>` }).join('')}</div></section>`
  }
  function fill() {
    const W = waiting(), T = today(); let n = 0, late = 0; const was = JSON.stringify(D)
    const v = viewed(), far = v ? gap(T, v.to) : -1; if (W.length && far < 0) return say('This sprint has ended. Complete it, or edit its dates.')
    for (const k of W) for (let i = Math.max(0, gap(T, v.from)); i <= far; i++) { const d = add(T, i), len = Math.min(D.cap, ['Task', 'Project'].includes(k.type) ? 90 : 60)
      if (study(d).reduce((a, x) => a + x.len, 0) + len > D.cap) continue
      const s = free(d, len).map(([a, b]) => [a < 1020 && b - 1020 >= len ? 1020 : Math.max(a, Math.min(b - len, 540)), b]).sort((a, b) => (b[0] >= 1020) - (a[0] >= 1020) || a[0] - b[0])[0]; if (!s) continue
      k.plan = { date: d, at: s[0], len }; n++; if (k.due && d > k.due) late++; break }
    save(); undo = was; say(n ? `Planned ${n} ${n === 1 ? 'ticket' : 'tickets'} around your busy times.${late ? ` ${late} ${late === 1 ? 'is' : 'are'} after the due date.` : ''}${n < W.length ? ` ${W.length - n} didn't fit before the sprint ends.` : ''}` : 'No free time left in this sprint.'); draw()
  }

  // popups ------------------------------------------------------------------------------------------
  const field = (l, x) => `<label>${l}${x}</label>`
  const text = (id, v, p = '', o = '') => `<input class="in" id="${id}" value="${h(v)}" placeholder="${h(p)}" ${o}>`
  const pick = (id, list, v) => `<select class="sel" id="${id}">${opt(list, v)}</select>`
  /** A column you scroll, click or use the arrow keys in; the middle row is the chosen one */
  const wheel = (id, label, all, v, say = clock) => { const list = all.some(([a]) => a === v) ? all : [...all, [v, say(v)]].sort((a, b) => a[0] - b[0]); return `<div class="wc"><span class="m">${label}</span><div class="wheel" tabindex="0" role="listbox" aria-label="${label}" data-w="${id}">${list.map(([a, b]) => `<div role="option" data-wv="${a}" aria-selected="${a === v}">${b}</div>`).join('')}</div><input type="hidden" id="${id}" value="${v}"></div>` }
  const quarter = (from, to, f) => { const o = []; for (let m = from; m <= to; m += 15) o.push([m, f(m)]); return o }
  const clockwork = (a, l, at, len) => `<div class="clockwork" data-a1="${a}" data-l1="${l}">${wheel(a, 'Starts at', quarter(START, END - 15, clock), at)}${wheel(l, 'How long', quarter(15, 480, hm), len, hm)}</div><p class="span" role="status"></p>`
  function spin(w, i, move) {
    const o = [...w.children]; i = Math.max(0, Math.min(o.length - 1, i))
    o.forEach((x, n) => x.setAttribute('aria-selected', n === i)); root.getElementById(w.dataset.w).value = o[i].dataset.wv
    if (move) w.scrollTop = i / (o.length - 1) * (w.scrollHeight - w.clientHeight)
    spanText()
  }
  const spot = (w) => [...w.children].findIndex((x) => x.getAttribute('aria-selected') === 'true')
  /** Says in words what is chosen, and what it would run into */
  function spanText() {
    const c = $('.clockwork'), P = U.pop; if (!c || !P) return
    const at = +val(c.dataset.a1), len = +val(c.dataset.l1), d = P.kind === 'plan' ? P.f.date : val('kpd'), me = P.kind === 'plan' ? val('pwhat') : P.f.id, out = $('.span')
    if (!d) { out.textContent = 'Pick a day to plan this.'; return }
    const hit = [...onDay(d).filter((x) => !x.off).map((x) => ({ ...x, n: x.c.name })), ...study(d).filter((x) => x.k.id !== me).map((x) => ({ ...x, n: x.k.title }))].find((x) => x.at < at + len && at < x.at + x.len)
    out.innerHTML = `<b>${clock(at)} to ${at + len > END ? 'after ' + clock(END) : clock(at + len)}</b>, ${hm(len)}${hit ? `. This overlaps ${h(hit.n)}.` : ''}`
  }
  function pop() {
    const P = U.pop, box = $('#pop'); if (!P) { box.innerHTML = ''; lift(box, false); return }
    const f = P.f, end = (del, go = 'Save') => `<div class="row">${del ? `<button type="button" class="lk" data-a="del">${P.sure ? 'Yes, delete it' : 'Delete'}</button>` : ''}<button type="button" class="b end" data-a="close">Cancel</button><button class="b p">${go}</button></div>`, err = P.err ? `<p class="err" role="alert">${h(P.err)}</p>` : ''
    let t = '', b = ''
    if (P.kind === 'ticket') {
      t = f.id ? code(f) : 'Create a ticket'; const tp = sub(f.sub).mods.flatMap((m) => m.topics.map((x) => [x.id, m.title + ': ' + x.name]))
      b = `${field('What do you need to do?', text('ktitle', f.title, 'e.g. Build a small demo', 'maxlength="160"'))}
      ${`<div class="two">${field('Topic', pick('ksub', subOpts(), f.sub))}${field('Kind of work', pick('ktype', TYPES, f.type))}${field('Lesson', pick('ktopic', [['', 'None'], ...tp], f.topic))}${field('Due', `<input type="date" class="in" id="kdue" value="${f.due}">`)}</div>`}
      ${f.status === 'backlog' || f.ask ? field('Stuck on a question? (optional)', `<textarea class="in" id="kask" rows="3" placeholder="Write the question as you would ask it">${h(f.ask)}</textarea>`) + field('Who will you ask?', pick('kwho', [['', 'Not decided'], 'A friend', 'A colleague', 'A teacher or mentor', 'Online'], f.who)) : ''}
      ${`<div><h3>Steps</h3>${f.list.map((x, i) => `<div class="chk"><input type="checkbox" id="st${i}" data-c="step" data-n="${i}" ${x.d ? 'checked' : ''}><label for="st${i}" style="flex:1;color:inherit">${x.d ? `<s>${h(x.t)}</s>` : `<span>${h(x.t)}</span>`}</label><button type="button" class="lk" data-a="unstep" data-n="${i}">Remove</button></div>`).join('')}<div class="row" style="flex-wrap:nowrap;margin-top:6px">${text('kstep', '', 'Add a step', 'aria-label="New step" maxlength="120"')}<button type="button" class="b" data-a="addstep">Add</button></div></div>
      <div><h3 style="margin-bottom:6px">Planned time</h3><div class="row"><input type="date" class="in" style="width:auto;flex:1 1 140px" id="kpd" aria-label="Planned day" value="${f.plan?.date || ''}"></div>${clockwork('kpt', 'kpl', f.plan?.at ?? 1080, f.plan?.len ?? 60)}</div>
      ${field('Notes', `<textarea class="in" id="knote" rows="2">${h(f.note)}</textarea>`)}<div class="two">${field('Status', pick('kst', COLS, f.status))}${f.status === 'backlog' || !cur() ? '' : field('Sprint', pick('ksp', D.sprints.filter((x) => x.state !== 'done' || x.id === f.sprint).map((x) => [x.id, x.name]), f.sprint || cur().id))}</div>`}${f.log?.length > 1 ? `<details><summary>History</summary>${f.log.map((l) => `<p class="m">${tag(l.to)} ${since(l.at)}</p>`).join('')}</details>` : ''}${err}${end(f.id)}`
    } else if (P.kind === 'sprint') {
      t = f.id ? 'Edit sprint' : 'Create a sprint'; const rows = bringable(f)
      b = `${field('Sprint name', text('zname', f.name, 'Call it anything', 'maxlength="50"'))}<div class="two">${field('Starts', `<input type="date" class="in" id="zfrom" value="${f.from}">`)}${field('Ends', `<input type="date" class="in" id="zto" value="${f.to}">`)}</div>${field('What do you want to get done?', text('zgoal', f.goal, 'Optional', 'maxlength="140"'))}
      <div><h3>Topics in this sprint</h3><div class="picks">${D.subs.map((x, i) => `<div class="chk"><input type="checkbox" id="zt${i}" data-c="ztopic" data-id="${x.id}" ${f.topics.includes(x.id) ? 'checked' : ''}><label for="zt${i}" style="color:inherit">${h(x.name)}</label></div>`).join('')}</div></div>
      ${rows.length ? `<div><h3>Bring into the sprint</h3><div class="bring">${rows.map(([id, n, m], i) => `<div class="chk"><input type="checkbox" id="zb${i}" data-br="${id}" ${f.bring.includes(id) ? 'checked' : ''}><label for="zb${i}" style="color:inherit"><span>${h(n)}</span> <span class="m">${h(m)}</span></label></div>`).join('')}</div></div>` : ''}${f.id ? '<p class="m">If you untick a topic, its unfinished tickets go back to the backlog.</p>' : ''}${err}${end(f.id, f.id ? 'Save' : 'Create sprint')}`
    } else if (P.kind === 'finish') {
      const v = D.sprints.find((x) => x.id === f.id), K = inSprint(v), L = K.filter((k) => k.status !== 'done'), N = soon()
      t = `Complete ${v.name}`; b = `<p><b>${K.length - L.length}</b> done${L.length ? `, <b>${L.length}</b> not finished:` : '. Everything is finished.'}</p>${L.length ? `<div class="bring">${L.map((k) => `<div class="row"><span class="tag"><i class="sw" ${hue(k.sub)}></i>${h(code(k))}</span><span style="flex:1">${h(k.title)}</span>${tag(k.status)}</div>`).join('')}</div><div><h3>Where should the unfinished work go?</h3>
      <div class="chk"><input type="radio" name="zw" id="zn" data-c="zwhere" ${f.to === 'next' ? 'checked' : ''}><label for="zn" style="color:inherit"><span>Move it to the next sprint</span></label></div><div class="chk"><input type="radio" name="zw" id="zk" data-c="zwhere" ${f.to === 'next' ? '' : 'checked'}><label for="zk" style="color:inherit"><span>Put it in the backlog</span></label></div></div>
      ${f.to === 'next' ? `${N.length ? field('Next sprint', pick('znext', [...N.map((x) => [x.id, x.name]), ['', '+ Create a new one']], f.next)) : ''}${f.next ? '' : field('Name the next sprint', text('znew', f.name, 'Call it anything', 'maxlength="50"'))}<div class="chk"><input type="checkbox" id="zgo" ${f.go ? 'checked' : ''}><label for="zgo" style="color:inherit"><span>Start it now</span></label></div>` : ''}` : ''}${err}${end(false, 'Complete sprint')}`
    } else if (P.kind === 'plan') {
      const L = D.tickets.filter((k) => k.status !== 'done').sort((a, b) => (a.status === 'backlog') - (b.status === 'backlog') || !!a.plan - !!b.plan || (a.due || '9').localeCompare(b.due || '9'))
      t = cap(when(f.date)); b = `${field('What will you work on?', pick('pwhat', [...L.map((k) => [k.id, `${code(k)} ${k.title}${k.plan ? ' (move it here)' : k.status === 'backlog' ? ' (backlog)' : ''}`]), ['', '+ Something new']], f.what))}${f.what ? '' : field('Name it', text('ptitle', f.title, 'e.g. Read about caching', 'maxlength="160"')) + field('Topic', pick('psub', subOpts(), f.sub))}${clockwork('pat', 'plen', f.at, f.len)}${err}${end()}`
    } else if (P.kind === 'target') {
      t = f.id ? 'Edit target date' : 'Add a target date'
      b = `${field('What is it?', text('xname', f.name, 'e.g. Exam, certificate, interview, finish the book', 'maxlength="60"'))}${field('Topic', pick('xsub', subOpts(), f.sub))}<div class="two">${field('Date', `<input type="date" class="in" id="xdate" value="${f.date}">`)}${field('Time', pick('xat', [['', 'No set time'], ...times()], f.at ?? ''))}</div><div><h3>What do you need to be ready for it?</h3>${sub(f.sub).mods.map((m, i) => `<div class="chk"><input type="checkbox" id="xm${i}" ${f.mods.includes(i) ? 'checked' : ''}><label for="xm${i}" style="color:inherit">${h(m.title)}</label></div>`).join('')}</div>${err}${end(f.id)}`
    } else if (P.kind === 'subject') {
      t = f.id ? 'Edit topic' : 'Add a topic'
      b = `${field('What are you learning?', text('sname', f.name, 'e.g. Machine learning, Spanish, Kubernetes', 'maxlength="60"'))}<div class="two">${field('Short code for tickets', text('scode', f.code, 'e.g. ML', 'maxlength="5"'))}${field('Status', pick('sstat', STATUS, f.status))}${field('Time you want to give it each week', pick('sgoal', [...GOALS.map((m) => [m, m ? hm(m) : 'No goal']), ['', 'Other amount']], f.own ? '' : f.goal))}${f.own ? field('Hours each week', `<input class="in" id="sown" type="number" min="0.25" max="168" step="0.25" inputmode="decimal" value="${h(f.hours)}" placeholder="e.g. 4.5">`) : ''}${field('Why are you learning it?', text('swhy', f.why, 'Optional', 'maxlength="1000"'))}${field('Where do you learn it from?', text('ssrc', f.source, 'Optional, e.g. a course or a book', 'maxlength="300"'))}</div>${field('Notes', `<textarea class="in" id="snote" rows="2">${h(f.notes)}</textarea>`)}${err}${end(f.id)}`
    } else if (P.kind === 'log') {
      t = 'Log time'; const L = [...D.logs].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5)
      b = `<div class="two">${field('Topic', pick('lsub', subOpts(), f.sub))}${field('Day', `<input type="date" class="in" id="lday" max="${today()}" value="${f.d}">`)}${field('How long', pick('lmin', [...LENS.map((m) => [m, hm(m)]), ['', 'Other amount']], f.own ? '' : f.m))}${f.own ? field('Minutes', `<input class="in" id="lown" type="number" min="1" max="1440" inputmode="numeric" value="${f.m || ''}">`) : ''}</div>${field('What did you do?', text('lnote', f.note, 'Optional', 'maxlength="500"'))}${err}${end(false, 'Log time')}
      ${L.length ? `<div><h3>Latest</h3>${L.map((l) => `<div class="row" style="margin-top:6px"><span style="flex:1">${cap(when(l.d))}, ${hm(l.m)} ${h(sub(l.sub)?.name ?? '')}${l.note ? `<br><span class="m">${h(l.note)}</span>` : ''}</span><button type="button" class="lk" data-a="unlog" data-id="${l.id}">Remove</button></div>`).join('')}</div>` : ''}`
    } else if (P.kind === 'busy') {
      t = f.id ? 'Edit busy time' : 'Add a busy time'
      b = `<div class="two">${field('Name', text('bname', f.name, 'e.g. Work, classes, gym', 'maxlength="30"'))}${field('Kind', pick('bkind', ['Work', 'Study', 'Personal'], f.kind))}${field('Starts at', pick('bat', times(), f.at))}${field('Ends at', pick('bend', times(), f.at + f.len))}</div><div><h3>Every week on</h3><div class="row" style="margin-top:6px">${WD.map((x, i) => `<div class="chk"><input type="checkbox" id="bd${i}" ${f.days.includes(i) ? 'checked' : ''}><label for="bd${i}" style="color:inherit">${x}</label></div>`).join('')}</div></div><p class="m">Daysbook won't plan learning at these times.</p>${err}${end(f.id)}`
    } else if (P.kind === 'block') {
      const c = D.busy.find((x) => x.id === P.id), off = D.off[c.id + '|' + P.d]
      t = c.name; b = `<p>${nice(P.d)}, ${clock(c.at)} to ${clock(c.at + c.len)}</p><p class="m">${off ? 'You are free at this time on this day.' : 'Free this once? Mark it, and the time opens up for learning.'}</p><div class="row"><button type="button" class="b" data-a="free">${off ? 'Busy after all' : "I'm free this day"}</button><button type="button" class="b" data-a="editbusy">Edit every week</button><button type="button" class="b p end" data-a="close">Done</button></div>`
    } else if (P.kind === 'lesson') { t = 'Edit lesson'; b = field('Lesson', text('lname', f.name, '', 'maxlength="80"')) + field('What is it about?', `<textarea class="in" id="labout" rows="3" maxlength="160" placeholder="One line that helps you recognise and find it">${h(f.about)}</textarea>`) + err + end(true) }
    else if (P.kind === 'name') { t = P.add ? 'Add a section' : 'Edit section'; b = field('Section name', text('mname', f.title, 'e.g. Basics, Chapter 3, Side project', 'maxlength="60"')) + err + end(!P.add && sub(U.sub).mods.length > 1) }
    const fresh = !box.firstChild, was = root.activeElement?.id, tops = ['.shade', '.bring'].map((q) => [q, box.querySelector(q)?.scrollTop]); box.innerHTML = `<div class="shade"><form class="dlg" role="dialog" aria-modal="true" aria-labelledby="dt" data-f="pop"${fresh ? '' : ' style="animation:none"'}><h2 id="dt">${h(t)}</h2>${b}</form></div>`
    lift(box, true)
    if (!fresh) { tops.forEach(([q, y]) => { const x = box.querySelector(q); if (x && y) x.scrollTop = y }); if (was) root.getElementById(was)?.focus({ preventScroll: true }) }
    box.querySelectorAll('.wheel').forEach((w) => spin(w, Math.max(0, spot(w)), true))
    if (fresh) box.querySelector(P.at ? '#l' + P.at : 'input,select,button')?.focus()
  }
  const val = (id) => root.getElementById(id)?.value ?? ''
  /** Puts what is typed in the open popup back into its form, before it is drawn again or saved */
  function read() {
    const P = U.pop, f = P?.f; if (!f) return
    if (P.kind === 'ticket') { { const pd = val('kpd'); Object.assign(f, { title: val('ktitle').trim(), sub: val('ksub'), type: val('ktype'), topic: val('ktopic'), due: val('kdue'), note: val('knote'), plan: pd ? { date: pd, at: +val('kpt'), len: +val('kpl') } : null }); f.status = val('kst'); f.sprint = val('ksp') } if (root.getElementById('kask')) { f.ask = val('kask').trim(); f.who = val('kwho') } }
    const ticked = (p) => [...root.querySelectorAll(`[id^=${p}]`)].flatMap((e, i) => e.checked ? [i] : [])
    if (P.kind === 'sprint') Object.assign(f, { name: val('zname').trim(), goal: val('zgoal').trim(), from: val('zfrom'), to: val('zto'), topics: D.subs.filter((_, i) => root.getElementById('zt' + i)?.checked).map((x) => x.id), bring: [...root.querySelectorAll('[data-br]:checked')].map((x) => x.dataset.br) })
    if (P.kind === 'finish' && $('#zn')) Object.assign(f, { to: $('#zn').checked ? 'next' : 'backlog', next: $('#znext') ? val('znext') : f.next, name: $('#znew') ? val('znew').trim() : f.name, go: $('#zgo') ? $('#zgo').checked : f.go })
    if (P.kind === 'plan') Object.assign(f, { what: val('pwhat'), at: +val('pat'), len: +val('plen'), title: $('#ptitle') ? val('ptitle').trim() : f.title, sub: $('#psub') ? val('psub') : f.sub })
    if (P.kind === 'target') Object.assign(f, { sub: val('xsub'), name: val('xname').trim(), date: val('xdate'), at: val('xat') === '' ? null : +val('xat'), mods: ticked('xm') })
    if (P.kind === 'subject') Object.assign(f, { name: val('sname').trim(), code: val('scode').trim().toUpperCase(), status: val('sstat'), own: val('sgoal') === '', why: val('swhy').trim(), source: val('ssrc').trim(), notes: val('snote') })
    if (P.kind === 'subject') { if ($('#sown')) f.hours = val('sown'); if (!f.own) f.goal = +val('sgoal'); else f.hours ??= f.goal ? String(f.goal / 60) : '' }
    if (P.kind === 'log') Object.assign(f, { sub: val('lsub'), d: val('lday'), own: val('lmin') === '', m: val('lmin') === '' ? +val('lown') : +val('lmin'), note: val('lnote').trim() })
    if (P.kind === 'busy') Object.assign(f, { name: val('bname').trim(), kind: val('bkind'), at: +val('bat'), len: +val('bend') - +val('bat'), days: ticked('bd') })
    if (P.kind === 'lesson') Object.assign(f, { name: val('lname').trim(), about: val('labout').trim() })
    if (P.kind === 'name') f.title = val('mname').trim()
  }
  function saveForm() {
    read(); const P = U.pop, f = P.f, bad = (e) => { P.err = e; pop() }, put = (list) => { const i = list.findIndex((x) => x.id === f.id); if (i < 0) list.push({ ...f, id: uid() }); else list[i] = f }, shut = () => { U.pop = null; pop() }
    if (P.kind === 'ticket') { if (!f.title) return bad('Write what you need to do.'); if (['todo', 'doing'].includes(f.status) && !cur()) return bad('There is no open sprint. Keep it in the backlog, or create a sprint first.'); if (f.plan && f.plan.at + f.plan.len > END) return bad('That planned time runs past ' + clock(END) + '. Start earlier or make it shorter.')
      const old = f.id && tick(f.id), st = f.status, moved = old && old.status !== st, again = old && old.sub !== f.sub; shut()
      if (again) f.n = 0
      if (moved && st === 'done') { Object.assign(old, f, { status: old.status }); if (!f.n) old.n = ++sub(f.sub).seq; save(); return move(old.id, st) }
      return change(old ? code(old) + (moved ? ' moved to ' + COLS.find((c) => c[0] === st)[1] + '.' : ' saved.') : 'Ticket created.', () => { if (!f.n) f.n = ++sub(f.sub).seq; if (moved || !old) f.moved = Date.now(); if (moved && D.timer?.k === f.id) stop(); put(D.tickets) }) }
    if (P.kind === 'sprint') { if (!f.name) return bad('Give the sprint a name.'); if (!f.from || !f.to) return bad('Pick both dates.'); if (f.to < f.from) return bad('The end has to be after the start.'); if (!f.topics.length) return bad('Tick at least one topic.'); shut(); const { bring, ...z } = f, isNew = !z.id
      return change(isNew ? `${z.name} created.` : 'Sprint saved.', () => { if (isNew) { z.id = uid(); D.sprints.push(z) } else { Object.assign(D.sprints.find((x) => x.id === z.id), z); inSprint(z).forEach((k) => { if (k.status !== 'done' && !z.topics.includes(k.sub)) k.status = 'backlog' }) }
        for (const id of bring) { if (id.startsWith('l:')) { const x = find(id.slice(2)); D.tickets.push({ ...blank({ sub: x.s.id, topic: x.t.id, title: x.t.name, type: x.t.s ? 'Practice' : 'Learn', status: 'todo', sprint: z.id }), id: uid(), n: ++x.s.seq, moved: Date.now() }) } else Object.assign(tick(id), { status: 'todo', sprint: z.id, moved: Date.now() }) } U.sp = z.id }) }
    if (P.kind === 'finish') { const v = D.sprints.find((x) => x.id === f.id), L = inSprint(v).filter((k) => k.status !== 'done'), next = L.length && f.to === 'next'; if (next && !f.next && !f.name) return bad('Name the next sprint.'); shut(); let N = null
      return change(`${v.name} completed.${L.length ? ` ${L.length} moved to ${next ? (f.next ? D.sprints.find((x) => x.id === f.next).name : f.name) : 'the backlog'}.` : ''}`, () => { v.state = 'done'; if (D.timer?.k && L.some((k) => k.id === D.timer.k) && !next) stop()
        if (next) { N = D.sprints.find((x) => x.id === f.next); if (!N) { const from = v.to < today() ? today() : add(v.to, 1); N = { id: uid(), name: f.name, goal: '', from: f.go ? today() : from, to: add(f.go ? today() : from, gap(v.from, v.to)), topics: [], state: 'planned' }; D.sprints.push(N) } if (f.go) N.state = 'active' }
        L.forEach((k) => { if (N) k.sprint = N.id; else { k.status = 'backlog'; k.moved = Date.now() } }); U.sp = N ? N.id : v.id }) }
    if (P.kind === 'plan') { if (!f.what && !f.title) return bad('Write what you will work on.'); if (f.at + f.len > END) return bad('That runs past ' + clock(END) + '. Start earlier or make it shorter.'); shut()
      const plan = { date: f.date, at: f.at, len: f.len }, k = f.what && tick(f.what)
      return change(`${k ? code(k) : 'New ticket'} planned ${when(f.date)}, ${clock(f.at)} to ${clock(f.at + f.len)}.`, () => { if (k) k.plan = plan; else D.tickets.push({ ...blank({ sub: f.sub, title: f.title, plan }), id: uid(), n: ++sub(f.sub).seq, moved: Date.now() }) }) }
    if (P.kind === 'target') { if (!f.name) return bad('Write what the date is for.'); if (!f.date) return bad('Pick the date.'); if (!f.mods.length) return bad('Tick at least one section.'); shut(); return change('Target date saved.', () => put(D.targets)) }
    if (P.kind === 'subject') { if (!f.name) return bad('Write what you are learning.'); if (f.own) { f.goal = Math.round(parseFloat(f.hours) * 60); if (!(f.goal > 0 && f.goal <= 10080)) return bad('Enter the hours each week, up to 168.') } delete f.own; delete f.hours; f.code ||= f.name.slice(0, 3).toUpperCase(); shut()
      return change(f.id ? 'Topic saved.' : 'Topic added. Now add its lessons.', () => { if (f.id) put(D.subs); else { f.id = uid(); D.subs.push(f); U.sub = f.id; U.mod = 0; U.st = f.status } }) }
    if (P.kind === 'log') { if (!f.d || f.d > today()) return bad('Pick a day up to today.'); if (!(f.m >= 1 && f.m <= 1440)) return bad('Enter how many minutes, up to a day.'); shut(); return change(`Logged ${hm(f.m)}.`, () => D.logs.push({ id: uid(), d: f.d, m: Math.round(f.m), sub: f.sub, k: '', note: f.note })) }
    if (P.kind === 'busy') { if (!f.name) return bad('Give it a name.'); if (f.len <= 0) return bad('The end has to be after the start.'); if (!f.days.length) return bad('Tick at least one day.'); shut(); return change('Busy time saved.', () => put(D.busy)) }
    if (P.kind === 'lesson') { if (!f.name) return bad('Write the name of the lesson.'); shut(); return change('Lesson saved.', () => Object.assign(find(f.id).t, { name: f.name, about: f.about })) }
    if (P.kind === 'name') { if (!f.title) return bad('Write a name.'); shut(); return change('', () => { const M = sub(U.sub).mods; if (P.add) U.mod = M.push({ title: f.title, links: [], topics: [] }) - 1; else M[U.mod].title = f.title }) }
  }
  const blank = (o = {}) => ({ id: '', n: 0, sub: U.fs || U.sub || (live()[0] || D.subs[0])?.id, type: 'Learn', title: '', sprint: '', status: cur() ? 'todo' : 'backlog', due: '', note: '', ask: '', who: '', list: [], plan: null, topic: '', ...o })
  /** Backlog tickets, and lessons not on the board yet, for the topics ticked in a sprint */
  function bringable(f) {
    const has = (id) => f.topics.includes(id), open = new Set(D.tickets.filter((k) => k.status !== 'done').map((k) => k.topic))
    return [...D.tickets.filter((k) => k.status === 'backlog' && has(k.sub)).map((k) => [k.id, k.title, code(k) + ', backlog']), ...topics().filter(({ t, s }) => has(s.id) && t.s < 2 && !open.has(t.id)).map(({ t, s, m }) => ['l:' + t.id, t.name, s.code + ', lesson in ' + m.title])]
  }
  function newSprint(bring = []) { const last = D.sprints.filter((x) => x.state !== 'done').map((x) => x.to).sort().pop(), from = last && last >= today() ? add(last, 1) : today(); return { id: '', name: '', goal: '', from, to: add(from, 13), topics: [...new Set(bring.map((id) => tick(id).sub))], bring, state: 'planned' } }
  const show = (p) => { U.pop = p; pop() }
  const needSub = () => D.subs.length || (show({ kind: 'subject', err: 'Add a topic first.', f: newSub() }), 0)
  const newSub = () => ({ id: '', code: '', name: '', status: 'now', goal: 120, why: '', source: '', notes: '', seq: 0, mods: [{ title: 'Basics', links: [], topics: [] }] })

  const act = {
    view: (e) => { opts.go(e.v); scrollTo(0, 0) },
    undo: () => { D = JSON.parse(undo); hush(); save(); draw() },
    skip: () => { U.skip++; draw() }, only: () => { U.only = !U.only; draw() }, clear: () => { U.fs = U.ft = U.sp = ''; draw() }, alldone: () => { U.alldone = true; draw() },
    mod: (e) => { U.sub = e.s; U.mod = +e.m; U.hit = ''; draw(); if (innerWidth <= 1260) $('.lessons').closest('.card').scrollIntoView({ block: 'start' }) },
    stage: (e) => { const { t } = find(e.id), n = +e.n; change('', () => { t.s = t.s === n ? n - 1 : n; t.at = today() }) },
    start: (e) => { const x = e.id && find(e.id), k = e.k && tick(e.k); change('Timer started.', () => { D.timer = { title: k ? k.title : x.t.name, sub: k ? k.sub : x.s.id, k: k ? k.id : '', t: x ? x.t.id : '', on: Date.now(), was: 0 }; if (k && k.status === 'todo') { k.status = 'doing'; k.moved = Date.now() } }) },
    pause: () => { const t = D.timer; if (t.on) { t.was = spent(); t.on = 0 } else t.on = Date.now(); save(); timer() },
    finish: () => { let m; const x = D.timer.t && find(D.timer.t); change('Logged.', () => { m = stop(); if (x && !x.t.s) { x.t.s = 1; x.t.at = today() } }); say(`Logged ${hm(m)}.${x ? ' ' + x.t.name + ' is ' + STAGE[x.t.s].toLowerCase() + '.' : ''}`) },
    new: (e) => { if (!needSub()) return; const x = e.t && find(e.t); show({ kind: 'ticket', f: blank({ ...(e.st ? { status: e.st } : {}), ...(x ? { sub: x.s.id, topic: x.t.id, title: x.t.name, type: x.t.s ? 'Practice' : 'Learn' } : {}) }) }) },
    slot: (e) => { if (!needSub()) return; const w = waiting()[0]; show({ kind: 'plan', f: { date: e.d, at: +e.at, len: +e.len, what: w?.id || '', title: '', sub: (live()[0] || D.subs[0]).id } }) },
    sprint: (e) => { if (needSub()) show({ kind: 'sprint', f: e.id ? { ...copy(D.sprints.find((x) => x.id === e.id)), bring: [] } : newSprint() }) },
    startsprint: () => { const v = viewed(), a = active(); if (a) { undo = null; return say(`Complete ${a.name} first. One sprint runs at a time.`) } change(`${v.name} started.`, () => { v.state = 'active' }) },
    finishsprint: () => { const v = viewed(), N = soon()[0]; show({ kind: 'finish', f: { id: v.id, to: 'next', next: N?.id || '', name: '', go: true } }) },
    ticket: (e) => show({ kind: 'ticket', f: copy(tick(e.id)) }), move: (e) => move(e.id, e.to),
    target: (e) => { if (needSub()) show({ kind: 'target', f: e.id ? copy(D.targets.find((x) => x.id === e.id)) : { id: '', sub: U.sub || D.subs[0].id, name: '', date: '', at: null, mods: sub(U.sub || D.subs[0].id).mods.map((_, i) => i) } }) },
    subject: (e) => { const f = e.id ? copy(sub(e.id)) : newSub(); if (!GOALS.includes(f.goal)) { f.own = true; f.hours = String(Math.round(f.goal / 60 * 100) / 100) } show({ kind: 'subject', f }) },
    log: () => show({ kind: 'log', f: { sub: live().some((s) => s.id === U.sub) ? U.sub : (live()[0] || D.subs[0]).id, d: today(), m: 30, own: false, note: '' } }),
    unlog: (e) => { read(); change('Session removed.', () => { D.logs = D.logs.filter((l) => l.id !== e.id) }); pop() },
    section: () => show({ kind: 'name', add: true, f: { title: '' } }),
    lesson: (e) => { const { t } = find(e.id); show({ kind: 'lesson', at: e.n, f: { id: t.id, name: t.name, about: about(t) } }) },
    open: (e) => { const x = find(e.id); U.q = ''; U.st = x.s.status; U.sub = x.s.id; U.mod = x.i; U.hit = e.id; draw(); const l = root.getElementById('l-' + e.id); l.scrollIntoView({ block: 'center' }); l.querySelector('button').focus({ preventScroll: true }) },
    modname: () => show({ kind: 'name', f: { title: sub(U.sub).mods[U.mod].title } }),
    unlink: (e) => change('Link removed.', () => sub(U.sub).mods[U.mod].links.splice(+e.n, 1)),
    busy: () => show({ kind: 'busy', f: { id: '', name: '', kind: 'Work', days: [0, 1, 2, 3, 4], at: 540, len: 540 } }),
    block: (e) => show({ kind: 'block', id: e.id, d: e.d }),
    free: () => { const k = U.pop.id + '|' + U.pop.d; change('', () => { if (D.off[k]) delete D.off[k]; else D.off[k] = 1 }); pop() },
    editbusy: () => { const c = D.busy.find((x) => x.id === U.pop.id); show({ kind: 'busy', f: copy(c) }) },
    close: () => show(null),
    del: () => { const P = U.pop, id = P.f.id; read(); if (!P.sure) { P.sure = true; return pop() } show(null); change('Deleted.', () => {
      if (P.kind === 'ticket') { D.tickets = D.tickets.filter((x) => x.id !== id); if (D.timer?.k === id) D.timer = null }
      if (P.kind === 'sprint') { inSprint({ id }).forEach((k) => { if (k.status === 'done') k.sprint = ''; else k.status = 'backlog' }); D.sprints = D.sprints.filter((x) => x.id !== id); U.sp = '' }
      if (P.kind === 'busy') { D.busy = D.busy.filter((x) => x.id !== id); for (const k in D.off) if (k.startsWith(id + '|')) delete D.off[k] }
      if (P.kind === 'lesson') { const { m } = find(id); m.topics = m.topics.filter((x) => x.id !== id); D.tickets.forEach((x) => { if (x.topic === id) x.topic = '' }); if (D.timer?.t === id) D.timer.t = '' }
      if (P.kind === 'name') { const S = sub(U.sub), i = U.mod, gone = S.mods[i].topics.map((x) => x.id); S.mods.splice(i, 1); D.tickets.forEach((x) => { if (gone.includes(x.topic)) x.topic = '' }); D.targets.forEach((x) => { if (x.sub === S.id) x.mods = x.mods.filter((n) => n !== i).map((n) => n > i ? n - 1 : n) }); D.targets = D.targets.filter((x) => x.mods.length); if (gone.includes(D.timer?.t)) D.timer.t = ''; U.mod = 0 }
      if (P.kind === 'target') D.targets = D.targets.filter((x) => x.id !== id)
      if (P.kind === 'subject') { D.subs = D.subs.filter((x) => x.id !== id); for (const l of ['tickets', 'targets']) D[l] = D[l].filter((x) => x.sub !== id); D.logs.forEach((l) => { if (l.sub === id) l.sub = '' }); D.sprints.forEach((x) => { x.topics = x.topics.filter((t) => t !== id) }); if (D.timer?.sub === id) D.timer = null; if (U.fs === id) U.fs = ''; U.sub = '' } }) },
    addstep: () => { const t = val('kstep').trim(); if (!t) return; read(); U.pop.f.list.push({ t, d: false }); pop(); $('#kstep').focus() },
    unstep: (e) => { read(); U.pop.f.list.splice(+e.n, 1); pop() },
    go: (e) => { const n = +e.n; if (U.mode === 'month') { const d = day(U.on); U.on = iso(new Date(d.getFullYear(), d.getMonth() + n, 1)) } else U.on = add(U.on, U.mode === 'day' ? n : n * 7); draw() },
    now: () => { U.on = today(); draw() }, mode: (e) => { U.mode = e.v; draw() }, day: (e) => { U.on = e.d; U.mode = 'day'; draw() }, fill,
  }
  on(root, 'click', (e) => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset) })
  on(root, 'mousedown', (e) => { if (e.target.classList.contains('shade')) act.close() })
  on(root, 'submit', (e) => { e.preventDefault(); const f = e.target.dataset.f
    if (f === 'pop') { if (root.activeElement?.id === 'kstep' && val('kstep').trim()) return act.addstep(); return saveForm() }
    const m = sub(U.sub).mods[U.mod]
    if (f === 'topic') { const t = val('ntopic').trim(); if (t) { change('', () => m.topics.push({ id: uid(), name: t, about: val('nabout').trim(), s: 0, at: today() })); $('#ntopic').focus() } }
    if (f === 'link') { let u = val('lurl').trim(), n = val('lkind'); if (!u) return; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; try { n += ', ' + new URL(u).hostname.replace(/^www\./, '') } catch { return say("That doesn't look like a link.") } change('', () => m.links.push({ n, u })) } })
  on(root, 'input', (e) => { if (e.target.id === 'find') { U.q = e.target.value; found() } })
  on(root, 'change', (e) => { const c = e.target.dataset.c, id = e.target.id
    if (c === 'fs' || c === 'ft' || c === 'sp') { U[c] = e.target.value; draw() }
    if (c === 'cap') change('', () => { D.cap = +e.target.value })
    if (c === 'st') { U.st = e.target.value; draw() }
    if (c === 'step') { read(); U.pop.f.list[+e.target.dataset.n].d = e.target.checked; pop() }
    if (id === 'ksub' || id === 'xsub') { read(); if (id === 'ksub') U.pop.f.topic = ''; else U.pop.f.mods = sub(U.pop.f.sub).mods.map((_, i) => i); pop() }
    if (c === 'zwhere' || ['znext', 'sgoal', 'lmin'].includes(id)) { read(); pop() }
    if (c === 'ztopic') { read(); const f = U.pop.f, t = e.target.dataset.id; if (e.target.checked) f.bring.push(...D.tickets.filter((k) => k.sub === t && k.status === 'backlog').map((k) => k.id)); pop() }
    if (id === 'pwhat') { read(); pop() }
    if (id === 'kpd') spanText()
    if (id === 'kst') { read(); pop() } })
  on(document, 'keydown', (e) => { if (U.pop && e.key === 'Escape') act.close() })
  on(root, 'keydown', (e) => { if (!U.pop) return
    if (e.key === 'Tab') { const f = [...root.querySelectorAll('.dlg :is(input,select,textarea,button)')].filter((x) => x.offsetParent), a = f[0], z = f[f.length - 1]; if (e.shiftKey && root.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && root.activeElement === z) { e.preventDefault(); a.focus() } } })
  // dragging: onto a board column, a time on the calendar, or back to "To plan"
  on(root, 'scroll', (e) => { const w = e.target; if (!w.classList?.contains('wheel')) return; const i = Math.round(w.scrollTop / (w.scrollHeight - w.clientHeight) * (w.children.length - 1)); if (i !== spot(w)) spin(w, i) }, true)
  on(root, 'click', (e) => { const o = e.target.closest('[data-wv]'); if (o) spin(o.parentNode, [...o.parentNode.children].indexOf(o), true) })
  on(root, 'keydown', (e) => { const w = e.target; if (!w.classList?.contains('wheel')) return; const n = { ArrowUp: -1, ArrowDown: 1, PageUp: -4, PageDown: 4 }[e.key]; if (n) { e.preventDefault(); spin(w, spot(w) + n, true) } })
  // press and pull: over free time to choose how long, or on the lower edge of a planned block to change it
  const minute = (z, y) => { const r = z.getBoundingClientRect(); return START + (y - r.top) / r.height * (END - START) }
  const snap = (m) => Math.round(m / 15) * 15
  /** The open stretch of a day around one minute, so a pull stops at the next busy time */
  function room(d, m, me) { let a = START, b = END; for (const x of [...onDay(d).filter((x) => !x.off), ...study(d).filter((x) => x.k.id !== me)]) { if (x.at + x.len <= m) a = Math.max(a, x.at + x.len); else if (x.at >= m) b = Math.min(b, x.at) } return [a, b] }
  function shape() { const p = pull, y = (m) => (m - START) / (END - START) * 100; p.el.style.top = y(p.at) + '%'; p.el.style.height = y(p.at + p.len) - y(p.at) + '%'; p.el.innerHTML = `<b>${hm(p.len)}</b><span>${clock(p.at)} to ${clock(p.at + p.len)}</span>` }
  on(root, 'pointerdown', (e) => {
    pulled = false; const z = e.target.closest?.('.day[data-day]'); if (!z || e.button) return
    const rz = e.target.closest('[data-rz]'), d = z.dataset.day
    if (rz) { const k = tick(rz.dataset.rz); e.preventDefault(); pull = { k, d, z, m0: minute(z, e.clientY), at: k.plan.at, len: k.plan.len, el: rz.parentNode, on: true, end: room(d, k.plan.at, k.id)[1] }; rz.parentNode.classList.add('pull'); return }
    if (e.pointerType === 'touch' || e.target.closest('.ev:not(.g)')) return
    const m = minute(z, e.clientY), from = Math.floor(m / 15) * 15, [a, b] = room(d, m); pull = { d, z, from, a, b, y: e.clientY, on: false }
  })
  on(window, 'pointermove', (e) => { const p = pull; if (!p) return
    if (p.k) { p.len = Math.max(15, Math.min(p.end - p.at, snap(p.k.plan.len + minute(p.z, e.clientY) - p.m0))); pulled = true; return shape() }
    if (!p.on) { if (Math.abs(e.clientY - p.y) < 6) return; p.on = pulled = true; p.el = document.createElement('div'); p.el.className = 'ev pull'; p.el.style.cssText = 'left:0;width:100%'; p.z.append(p.el) }
    const m = Math.max(p.a, Math.min(p.b, snap(minute(p.z, e.clientY)))), up = m < p.from; p.at = up ? m : p.from; p.len = Math.max(15, up ? p.from + 15 - m : m - p.from); shape() })
  on(window, 'pointerup', () => { const p = pull; pull = null; if (!p?.on) return
    if (!p.k) { p.el.remove(); return act.slot({ d: p.d, at: p.at, len: p.len }) }
    if (p.len !== p.k.plan.len) change(`${code(p.k)} is now ${hm(p.len)}.`, () => { p.k.plan.len = p.len }); else draw() })
  on(window, 'pointercancel', () => { if (pull?.on) { pull = null; draw() } pull = null })
  on(root, 'click', (e) => { if (pulled) { pulled = false; e.stopPropagation(); e.preventDefault() } }, true)
  on(root, 'dragstart', (e) => { if (pull) return e.preventDefault(); const x = e.target.closest?.('[data-drag]'); if (!x) return; drag = x.dataset.drag; grab = x.classList.contains('ev') ? e.clientY - x.getBoundingClientRect().top : 0; e.dataTransfer.setData('text/plain', drag); e.dataTransfer.effectAllowed = 'move' })
  on(root, 'dragover', (e) => { const z = drag && e.target.closest('[data-col],[data-day],[data-unplan]'); root.querySelectorAll('.over').forEach((x) => x !== z && x.classList.remove('over')); if (z) { e.preventDefault(); if (z.dataset.col) z.classList.add('over') } })
  on(root, 'dragend', () => { drag = ''; root.querySelectorAll('.over').forEach((x) => x.classList.remove('over')) })
  on(root, 'drop', (e) => { const z = drag && e.target.closest('[data-col],[data-day],[data-unplan]'), k = tick(drag); drag = ''; if (!z || !k) return; e.preventDefault()
    if (z.dataset.col) { z.classList.remove('over'); return move(k.id, z.dataset.col) }
    if (z.dataset.unplan) return k.plan && change(code(k) + ' has no planned time now.', () => { k.plan = null })
    const len = k.plan?.len || 60, r = z.getBoundingClientRect(), at = z.classList.contains('md') ? k.plan?.at ?? 1080 : Math.min(END - len, Math.max(START, Math.round((START + (e.clientY - grab - r.top) / r.height * (END - START)) / 15) * 15))
    change(`${code(k)} planned ${when(z.dataset.day)} at ${clock(at)}.`, () => { k.plan = { date: z.dataset.day, at, len } }) })

  /** Takes the store's data, and tidies what an older version of the app left */
  function load() {
    const kept = opts.read()
    D = fromStore(kept)
    D.tickets.forEach(settle)
    const as = (l) => JSON.stringify([l.sprints ?? [], l.tickets.map((k) => [k.status, k.sprint ?? ''])])
    if (as(kept) !== as(toStore(D, kept))) save()
  }
  /** Something changed outside this page: another tab, another device, or a change that was taken back */
  function sync() {
    if (pull || drag) return
    const typed = ['ntopic', 'nabout', 'lurl'].map((id) => [id, val(id)]), P = U.pop
    hush(); load(); draw()
    typed.forEach(([id, v]) => { const x = root.getElementById(id); if (x && v) x.value = v })
    if (!P) return
    const list = { ticket: D.tickets, sprint: D.sprints, finish: D.sprints, target: D.targets, subject: D.subs, busy: D.busy, block: D.busy, lesson: topics().map((x) => x.t) }[P.kind], id = P.id || P.f?.id
    if ((id && list && !list.some((x) => x.id === id)) || (P.f?.sub && !sub(P.f.sub))) show(null)
  }
  const look = () => { host.dataset.look = document.documentElement.dataset.look ?? 'light' }, eye = new MutationObserver(look)
  look(); eye.observe(document.documentElement, { attributeFilter: ['data-look'] })
  const clockT = setInterval(() => { if (D.timer?.on) timer() }, 1000)

  U = screens.get(opts.user) ?? { sub: '', mod: 0, st: 'now', skip: 0, only: false, fs: '', ft: '', q: '', sp: '', hit: '', mode: innerWidth < 760 ? 'day' : 'week' }
  if (U.day !== today()) { U.day = U.on = today() }
  U.pop = null; U.view = opts.view; screens.set(opts.user, U)
  load(); draw()
  return {
    sync,
    view: (v) => { if (v === U.view) return; U.view = v; draw() },
    destroy: () => { end.abort(); eye.disconnect(); clearInterval(clockT); clearTimeout(msgT); U.pop = null; root.innerHTML = '' },
  }
}
