// Between the store and the Learning page. The page calls topics "subs", their sections "mods" and a section's lessons "topics".
export const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d) }
export const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5)
export const wd = (s) => (day(s).getDay() + 6) % 7 // Monday is 0
export const monday = (s) => add(s, -wd(s))
export const today = () => iso(new Date())

/** The first version could plan for "some time this week". Those wait in "To plan", due at the end of that time */
function planOf(k, now) {
  const p = k.plan
  if (!p?.date) return { plan: null, due: k.due }
  if (!p.on || p.on === 'time') return { plan: { date: p.date, at: p.at ?? 1080, len: p.len || 60 }, due: k.due }
  const end = p.on === 'week' ? add(p.date, 6) : p.on === 'month' ? iso(new Date(day(p.date).getFullYear(), day(p.date).getMonth() + 1, 0)) : p.date
  return { plan: null, due: k.due || (end >= now ? end : '') }
}

function timerOf(t, learn) {
  if (!t || !('start' in t)) return t ?? null
  const s = learn.topics.find((x) => x.id === t.topic), k = learn.tickets.find((x) => x.id === t.ticket)
  return s ? { title: k?.title ?? s.title, sub: s.id, k: k?.id ?? '', t: '', on: t.on ? t.start : 0, was: t.acc } : null
}

export function fromStore(learn, now = today()) {
  const known = new Set(learn.topics.map((t) => t.id))
  const D = {
    subs: learn.topics.map((t) => ({
      id: t.id, code: t.code, name: t.title, goal: Math.round(parseFloat(t.week) || 0), seq: t.seq, status: t.status, why: t.why ?? '', source: t.source ?? '', notes: t.notes ?? '',
      mods: t.sections?.length ? t.sections : [{ title: 'Basics', links: t.links.map((l) => ({ n: l.name || l.url, u: l.url })), topics: [] }],
    })),
    tickets: learn.tickets.filter((k) => known.has(k.topic)).map((k) => ({
      id: k.id, n: k.n, sub: k.topic, type: k.type || 'Learn', title: k.title, sprint: k.sprint ?? '', status: k.status, note: k.note, ask: k.ask ?? '', who: k.who ?? '', list: k.steps ?? [],
      topic: k.lesson ?? '', ...planOf(k, now), log: k.log, moved: k.log.at(-1)?.at ?? 0,
    })),
    targets: (learn.targets ?? []).filter((x) => known.has(x.sub)), busy: learn.busy ?? [], off: learn.off ?? {}, cap: learn.cap || 120, sprints: learn.sprints ?? [],
    logs: learn.studied.map((x) => ({ id: x.id, d: x.date, m: x.min, sub: x.topic, k: x.ticket, note: x.note })), timer: timerOf(learn.timer, learn),
  }
  // Tickets from before there were sprints: the open ones, and what was finished this week, make the first one.
  // The id is always the same, so two devices opened for the first time end up with one sprint
  if (!D.sprints.length && D.tickets.some((k) => k.status === 'todo' || k.status === 'doing')) {
    const from = monday(now), since = day(from).getTime(), z = { id: 's1', name: 'Sprint 1', goal: '', from, to: add(from, 13), topics: [], state: 'active' }
    for (const k of D.tickets) if (k.status === 'todo' || k.status === 'doing' || (k.status === 'done' && k.moved >= since)) { k.sprint = z.id; if (!z.topics.includes(k.sub)) z.topics.push(k.sub) }
    D.sprints = [z]
  }
  return structuredClone(D) // the page changes its copy in place; the store's must stay as it is
}

export function toStore(D, learn, now = today()) {
  const was = new Map(learn.topics.map((t) => [t.id, t])), old = add(now, -60)
  const d = structuredClone(D)
  return {
    ...learn,
    topics: d.subs.map((s) => {
      const t = was.get(s.id) ?? { id: s.id, total: '', base: 0, forced: false }
      return { ...t, title: s.name, code: s.code, week: s.goal ? String(s.goal) : '', seq: s.seq, status: s.status, finished: s.status === 'done' ? t.finished || now : '', why: s.why, source: s.source, notes: s.notes, links: [], sections: s.mods }
    }),
    tickets: d.tickets.map((k) => ({
      id: k.id, n: k.n, topic: k.sub, title: k.title, note: k.note, due: k.due, plan: k.plan, status: k.status, type: k.type, lesson: k.topic, ask: k.ask, who: k.who, steps: k.list, sprint: k.sprint,
      log: k.log?.at(-1)?.to === k.status ? k.log : [...(k.log ?? []), { to: k.status, at: k.moved || Date.now() }].slice(-100),
    })),
    studied: d.logs.map((l) => ({ id: l.id, topic: l.sub, ticket: l.k, date: l.d, min: l.m, lessons: 0, note: l.note })),
    timer: d.timer, sprints: d.sprints, targets: d.targets, busy: d.busy, cap: d.cap,
    off: Object.fromEntries(Object.entries(d.off).filter(([k]) => k.split('|')[1] >= old)),
  }
}
