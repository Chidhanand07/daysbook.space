// Turns the app's data into database rows and back. Both directions live here so they can't drift apart.
import type { Cardio, Day, DayRecord, Exercise, Food, Goal, Meals, Stores } from './types'

// oxlint-disable-next-line typescript/no-explicit-any -- a row's fields depend on its table
export type Row = Record<string, any>
export type Rows = Record<string, Map<string, Row>>

/** The fields that identify a row, apart from the user */
export const KEYS: Record<string, string[]> = {
  profiles: [], photos: ['id'], tasks: ['id'], body_entries: ['day'], day_log: ['day'], supplements: ['id'], workout_plans: ['id'],
  workout_days: ['plan_id', 'day'], workout_exercises: ['plan_id', 'day', 'id'], exercise_muscles: ['exercise'], cardio: ['id'], saved_workouts: ['id'],
  books: ['id'], reading_sessions: ['id'], book_quotes: ['book_id', 'id'], topics: ['id'], sprints: ['id'], tickets: ['id'], target_dates: ['id'], busy_times: ['id'], study_sessions: ['id'], goals: ['id'],
  goal_entries: ['goal_id', 'id'], goal_steps: ['goal_id', 'id'], places: ['id'], custom_foods: ['id'], meal_items: ['day', 'id'], saved_meals: ['id'],
}
export const TABLES = Object.keys(KEYS)
/** Tables that grow with every day. Only their recent rows are loaded again; older ones stay on the device */
export const DATED = new Set(['day_log', 'workout_days', 'workout_exercises', 'cardio', 'reading_sessions', 'study_sessions', 'meal_items'])

/** Columns added after the first release. A copy kept by an older version of the app knows nothing about them */
export const ADDED: Record<string, string[]> = { topics: ['sections'], tickets: ['kind', 'lesson_id', 'question', 'ask_who', 'steps', 'sprint_id'] }
export const withoutAdded = (rows: Rows): Rows => ({
  ...rows, ...Object.fromEntries(Object.entries(ADDED).map(([t, names]) => [t, new Map([...rows[t]].map(([k, r]) => [k, Object.fromEntries(Object.entries(r).filter(([n]) => !names.includes(n)))]))])),
})

export const emptyRows = (): Rows => Object.fromEntries(TABLES.map((t) => [t, new Map<string, Row>()]))
export const keyOf = (table: string, row: Row) => KEYS[table].map((k) => row[k]).join('|')

const cut = (v: unknown, n: number) => String(v ?? '').slice(0, n)
const text = (v: unknown) => (v === null || v === undefined ? '' : String(v))
const date = (v: string | undefined) => (v && /^\d{4}-\d\d-\d\d$/.test(v) ? v : null)
/** a number typed by the user, or null. Limits match the database columns */
const number = (v: unknown, max: number, places = 4) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'))
  return isFinite(n) ? Math.round(Math.max(-max, Math.min(max, n)) * 10 ** places) / 10 ** places : null
}
const SLOTS = ['b', 'l', 'd', 's'] as const
const CUP = 250 // the pages count water in 250 ml cups

/** Pictures by id. A new picture gets a new id, so an id always means the same picture */
export class Photos {
  readonly byId = new Map<string, string>()
  private readonly ids = new Map<string, string>()
  private readonly makeId: () => string
  constructor(makeId: () => string) { this.makeId = makeId }
  add(id: string, data: string) { this.byId.set(id, data); this.ids.set(data, id) }
  idFor(data: string | undefined) {
    if (!data) return null
    let id = this.ids.get(data)
    if (!id) { id = this.makeId(); this.add(id, data) }
    return id
  }
}

export function toRows(st: Stores, prev: Rows, photos: Photos, today: string): Rows {
  const out = emptyRows()
  const put = (table: string, row: Row) => { out[table].set(keyOf(table, row), row) }
  // Keeps each row's place number unless the order really changed, so adding or removing one item saves one row, not the whole list
  const list = <T>(table: string, items: T[], make: (item: T, i: number) => Row) => {
    let last = 0
    items.forEach((item, i) => {
      const row = make(item, i), known = prev[table].get(keyOf(table, row))?.ord
      last = known > last ? known : last + 1
      put(table, { ...row, ord: last })
    })
  }
  const photoId = (data: string | undefined) => {
    const id = photos.idFor(data)
    if (id) put('photos', { id, data })
    return id
  }
  const { main, learn, food, health, goals, body, me } = st

  put('profiles', {
    name: cut(me.name, 80), photo_id: photoId(me.photo), look: me.theme ?? 'light', palette: me.palette ?? 'aubergine', weight_unit: me.unit ?? 'kg',
    weekly_checkin: me.weekly ?? true, hidden_sections: me.hide ?? [],
    goals: { burn: main.burnDay, read: main.readGoal, learn: learn.learnGoal, aims: food.aims, waterL: health.waterL ?? null, water: health.water ?? null, aimKg: health.aimKg },
    active_plan: main.active, current_book: main.readBook, tracked_lifts: main.tracked, manual_lifts: main.manual, skipped_week: date(main.skipped),
    timer: learn.timer ?? null, planner: { view: learn.planView ?? null, rail: learn.planRail ?? null, seed: learn.planSeed ?? null, ...(learn.cap ? { cap: learn.cap } : {}), ...(learn.off && Object.keys(learn.off).length ? { off: learn.off } : {}) },
  })
  list('tasks', main.tasks, (t) => ({ id: t.id, label: cut(t.label, 500), done_on: t.done ? (prev.tasks.get(t.id)?.done_on ?? today) : null }))
  main.bw.forEach((b) => put('body_entries', { day: b.date, weight_kg: number(b.kg, 2000), height_cm: number(b.cm, 1000, 1) }))

  const { water, protein, took } = main.log
  new Set([...Object.keys(water), ...Object.keys(protein), ...Object.keys(took)]).forEach((day) => {
    const row = {
      day, water_ml: Math.round(Math.max(0, Math.min(100000, (water[day] || 0) * CUP))),
      extra_protein_g: Math.max(0, (protein[day] || 0) - (food.base[day] || 0)), supplements: took[day] ?? [],
    }
    if (row.water_ml || row.extra_protein_g || row.supplements.length || prev.day_log.has(day)) put('day_log', row)
  })
  list('supplements', health.supps, (x) => ({ id: x.id, name: cut(x.name, 200), dose: cut(x.dose, 200), meal: x.when, weekdays: x.days, since: x.since }))

  list('workout_plans', main.plans, (p) => ({ id: p.id, name: cut(p.name, 200), start_day: p.start, days: p.days, cycle: p.cycle }))
  const plans = new Map(main.plans.map((p) => [p.id, p]))
  for (const [key, rec] of Object.entries(main.data)) {
    const [plan_id, day] = key.split('|'), plan = plans.get(plan_id)
    if (!plan) continue // the plan was deleted, and its days with it
    const kind = rec.custom ? 'custom' : rec.snap ? 'snap' : 'plan', kg = rec.kg ?? {}, done = rec.done ?? {}
    if (kind === 'plan' && !Object.keys(kg).length && !Object.keys(done).length) continue
    const slot = rec.custom ?? rec.snap ?? plan.cycle[((dayNumber(day) - dayNumber(plan.start)) % plan.cycle.length + plan.cycle.length) % plan.cycle.length]
    put('workout_days', { plan_id, day, kind, day_id: slot.id, name: cut(slot.name, 200) })
    slot.exercises.forEach((e, ord) => put('workout_exercises', {
      plan_id, day, id: e.id, ord, name: cut(e.name, 200), sets: cut(e.sets, 40), reps: cut(e.reps, 40), planned_kg: number(e.kg, 9000), weight_kg: number(kg[e.id], 9000),
      done: done[e.id] ?? null, warmup: cut(e.warm, 40), rpe: cut(e.rpe, 40), rest: cut(e.rest, 40), note: cut(e.note, 2000),
    }))
  }
  for (const [exercise, muscles] of Object.entries(body)) put('exercise_muscles', { exercise: cut(exercise, 200), muscles })
  for (const [day, items] of Object.entries(main.cardio)) items.forEach((c, ord) => put('cardio', {
    id: c.id, day, ord, kind: c.type, name: cut(c.name, 200), minutes: number(c.min, 90000, 2), distance_km: number(c.km, 90000, 3), effort: c.effort, kcal: number(c.kcal, 900000, 1), done: c.done, series_id: c.series,
  }))
  list('saved_workouts', main.workouts, (w) => ({ id: w.id, name: cut(w.name, 200), exercises: w.exercises, saved_on: w.date }))

  list('books', main.books, (b) => ({
    id: b.id, title: cut(b.title, 500), author: cut(b.author, 500), pages: number(b.pages, 999999, 1), chapters: number(b.chapters, 999999, 1), base: number(b.base, 999999, 1) ?? 0,
    base_unit: b.baseUnit, status: b.status, finished_on: date(b.finished), forced: b.forced, rating: b.rating, notes: cut(b.notes, 50000), cover: b.cover, photo_id: photoId(b.img),
  }))
  main.books.forEach((b) => b.quotes.forEach((q, ord) => put('book_quotes', {
    book_id: b.id, id: q.id, ord, line: cut(q.text, 5000), page: number(q.page, 999999, 0), thought: cut(q.thought, 5000), saved_on: q.date,
  })))
  const books = new Set(main.books.map((b) => b.id))
  list('reading_sessions', main.sessions, (x) => ({ id: x.id, book_id: books.has(x.book) ? x.book : null, day: x.date, unit: x.unit, amount: number(x.n, 999999, 1), note: cut(x.note, 5000) }))

  list('topics', learn.topics, (t) => ({
    id: t.id, title: cut(t.title, 300), source: cut(t.source, 300), why: cut(t.why, 5000), week_goal: cut(t.week, 20), code: cut(t.code, 40), last_number: t.seq,
    status: t.status, finished_on: date(t.finished), notes: cut(t.notes, 50000), links: t.links, sections: t.sections ?? [],
  }))
  const topics = new Set(learn.topics.map((t) => t.id))
  list('sprints', learn.sprints ?? [], (x) => ({ id: x.id, name: cut(x.name, 100), goal: cut(x.goal, 300), from_day: x.from, to_day: x.to, topic_ids: x.topics, state: x.state }))
  list('target_dates', (learn.targets ?? []).filter((x) => topics.has(x.sub)), (x) => ({ id: x.id, topic_id: x.sub, name: cut(x.name, 100), day: x.date, at: x.at, sections: x.mods }))
  list('busy_times', learn.busy ?? [], (x) => ({ id: x.id, name: cut(x.name, 100), kind: cut(x.kind, 20), weekdays: x.days, at: x.at, minutes: x.len }))
  list('tickets', learn.tickets.filter((k) => topics.has(k.topic)), (k) => ({
    id: k.id, topic_id: k.topic, number: k.n, title: cut(k.title, 500), note: cut(k.note, 50000), due_day: date(k.due), plan: k.plan ?? null, status: k.status, log: k.log,
    kind: cut(k.type ?? 'Learn', 20), lesson_id: k.lesson ?? '', question: cut(k.ask, 5000), ask_who: cut(k.who, 60), steps: k.steps ?? [], sprint_id: k.sprint ?? '',
  }))
  list('study_sessions', learn.studied, (x) => ({ id: x.id, topic_id: topics.has(x.topic) ? x.topic : null, ticket_id: x.ticket, day: x.date, minutes: number(x.min, 99999, 1), note: cut(x.note, 5000) }))

  list('goals', goals.goals, (g) => ({
    id: g.id, name: cut(g.name, 300), kind: g.kind, shelf: g.shelf, year: g.year ?? null, target: number(g.target, 1e12), unit: cut(g.unit, 40), base: number(g.base, 1e12), from_value: g.from,
    lift: cut(g.lift, 200), start_day: g.start, due_day: date(g.due), photo_id: photoId(g.photo), parent_id: g.parent,
  }))
  goals.goals.forEach((g) => {
    g.entries.forEach((e, ord) => put('goal_entries', { goal_id: g.id, id: e.id, ord, day: e.date, amount: number(e.n, 1e12) }))
    g.steps.forEach((x, ord) => put('goal_steps', { goal_id: g.id, id: x.id, ord, label: cut(x.text, 500), done_on: date(x.done) }))
  })
  list('places', goals.places, (p) => ({ id: p.id, name: cut(p.name, 300), when_text: cut(p.when, 200), been: p.been, photo_id: photoId(p.photo) }))

  list('custom_foods', food.custom, (x) => ({ id: x.id, name: cut(x.n, 200), serving: cut(x.s, 200), nutrients: ten(x.v) }))
  for (const [day, meals] of Object.entries(food.days)) for (const slot of SLOTS) (meals[slot] ?? []).forEach((x, ord) => put('meal_items', {
    day, id: x.id, slot, ord, name: cut(x.n, 200), serving: cut(x.s, 200), nutrients: ten(x.v), quantity: x.q, eaten: !!x.e,
  }))
  list('saved_meals', food.saved, (m) => ({ id: m.id, name: cut(m.name, 200), slot: m.slot, items: m.items }))
  return out
}

const ten = (v: number[]) => Array.from({ length: 10 }, (_, i) => Number(v[i]) || 0)
const dayNumber = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5) }

const inOrder = (rows: Map<string, Row>) => [...rows.values()].sort((a, b) => a.ord - b.ord)
const group = (rows: Map<string, Row>, by: string) => {
  const out = new Map<string, Row[]>()
  for (const r of inOrder(rows)) { const g = out.get(r[by]); if (g) g.push(r); else out.set(r[by], [r]) }
  return out
}

export function toStores(rows: Rows, photos: Photos): Stores {
  const photo = (id: string | null) => (id && photos.byId.get(id)) || ''
  const p: Row = rows.profiles.get('') ?? {}, set: Row = p.goals ?? {}

  const data: Record<string, DayRecord> = {}
  const lifts = new Map<string, Row[]>()
  for (const r of inOrder(rows.workout_exercises)) { const k = r.plan_id + '|' + r.day, g = lifts.get(k); if (g) g.push(r); else lifts.set(k, [r]) }
  for (const [key, d] of rows.workout_days) {
    const list = lifts.get(key) ?? [], rec: DayRecord = { kg: {}, done: {} }
    for (const r of list) {
      if (r.weight_kg !== null) rec.kg![r.id] = String(r.weight_kg)
      if (r.done !== null) rec.done![r.id] = r.done
    }
    if (d.kind !== 'plan') rec[d.kind as 'snap' | 'custom'] = { id: d.day_id, name: d.name, exercises: list.map(toExercise) } satisfies Day
    data[key] = rec
  }
  const cardio: Record<string, Cardio[]> = {}
  for (const r of inOrder(rows.cardio)) (cardio[r.day] ??= []).push({
    id: r.id, type: r.kind, name: r.name, min: text(r.minutes), km: text(r.distance_km), effort: r.effort, kcal: r.kcal === null ? null : String(r.kcal), done: r.done, series: r.series_id,
  })
  const log: Stores['main']['log'] = { pages: {}, water: {}, protein: {}, took: {} }
  for (const r of rows.day_log.values()) {
    if (r.water_ml) log.water[r.day] = r.water_ml / CUP
    if (r.extra_protein_g) log.protein[r.day] = r.extra_protein_g
    if (r.supplements.length) log.took[r.day] = r.supplements
  }
  const quotes = group(rows.book_quotes, 'book_id'), entries = group(rows.goal_entries, 'goal_id'), steps = group(rows.goal_steps, 'goal_id')
  const days: Record<string, Meals> = {}
  for (const r of inOrder(rows.meal_items)) (days[r.day] ??= { b: [], l: [], d: [], s: [] })[r.slot as keyof Meals].push(
    { id: r.id, n: r.name, s: r.serving, v: r.nutrients, q: r.quantity, e: r.eaten } satisfies Food)

  return {
    me: { name: p.name ?? '', photo: photo(p.photo_id), unit: p.weight_unit ?? 'kg', weekly: p.weekly_checkin ?? true, hide: p.hidden_sections ?? [], theme: p.look ?? 'light', palette: p.palette ?? 'aubergine' },
    main: {
      plans: inOrder(rows.workout_plans).map((r) => ({ id: r.id, name: r.name, start: r.start_day, days: r.days, cycle: r.cycle })), active: p.active_plan ?? '', data, cardio, burnDay: set.burn ?? '300',
      bw: [...rows.body_entries.values()].sort((a, b) => (a.day < b.day ? -1 : 1)).map((r) => ({ date: r.day, kg: r.weight_kg, cm: r.height_cm })),
      tracked: p.tracked_lifts ?? [], manual: p.manual_lifts ?? {}, skipped: p.skipped_week ?? '', tasks: inOrder(rows.tasks).map((r) => ({ id: r.id, label: r.label, done: !!r.done_on })), log,
      workouts: inOrder(rows.saved_workouts).map((r) => ({ id: r.id, name: r.name, exercises: r.exercises, date: r.saved_on })),
      books: inOrder(rows.books).map((r) => ({
        id: r.id, title: r.title, author: r.author, pages: text(r.pages), chapters: text(r.chapters), base: r.base, baseUnit: r.base_unit, status: r.status, finished: r.finished_on ?? '', forced: r.forced, rating: r.rating,
        quotes: (quotes.get(r.id) ?? []).map((q) => ({ id: q.id, text: q.line, page: text(q.page), thought: q.thought, date: q.saved_on })), notes: r.notes, cover: r.cover, ...(r.photo_id ? { img: photo(r.photo_id) } : {}),
      })),
      sessions: inOrder(rows.reading_sessions).map((r) => ({ id: r.id, book: r.book_id ?? '', date: r.day, unit: r.unit, n: r.amount, note: r.note })),
      readBook: p.current_book ?? '', readGoal: set.read ?? { day: '30', year: '24', yr: '', before: 0 },
    },
    learn: {
      learnGoal: set.learn ?? '30', timer: p.timer ?? null, planSeed: p.planner?.seed ?? 1,
      ...(p.planner?.view != null ? { planView: p.planner.view } : {}), ...(p.planner?.rail != null ? { planRail: p.planner.rail } : {}),
      off: p.planner?.off ?? {}, cap: p.planner?.cap ?? 0,
      topics: inOrder(rows.topics).map((r) => ({
        id: r.id, title: r.title, source: r.source, why: r.why, week: r.week_goal, code: r.code, seq: r.last_number, total: '', base: 0, status: r.status, finished: r.finished_on ?? '', forced: false, notes: r.notes, links: r.links, sections: r.sections ?? [],
      })),
      tickets: inOrder(rows.tickets).map((r) => ({ id: r.id, n: r.number, topic: r.topic_id, title: r.title, note: r.note, due: r.due_day ?? '', plan: r.plan, status: r.status, log: r.log,
        type: r.kind ?? 'Learn', lesson: r.lesson_id ?? '', ask: r.question ?? '', who: r.ask_who ?? '', steps: r.steps ?? [], sprint: r.sprint_id ?? '' })),
      sprints: inOrder(rows.sprints).map((r) => ({ id: r.id, name: r.name, goal: r.goal, from: r.from_day, to: r.to_day, topics: r.topic_ids, state: r.state })),
      targets: inOrder(rows.target_dates).map((r) => ({ id: r.id, sub: r.topic_id, name: r.name, date: r.day, at: r.at, mods: r.sections })),
      busy: inOrder(rows.busy_times).map((r) => ({ id: r.id, name: r.name, kind: r.kind, days: r.weekdays, at: r.at, len: r.minutes })),
      studied: inOrder(rows.study_sessions).map((r) => ({ id: r.id, topic: r.topic_id ?? '', ticket: r.ticket_id, date: r.day, min: r.minutes, lessons: 0, note: r.note })),
    },
    food: {
      aims: set.aims ?? ['2200', '140', '240', '75', '1000', '14', '380', '3000', '10', '15'], base: {}, days,
      custom: inOrder(rows.custom_foods).map((r) => ({ id: r.id, n: r.name, s: r.serving, v: r.nutrients })),
      saved: inOrder(rows.saved_meals).map((r) => ({ id: r.id, name: r.name, slot: r.slot, items: r.items })),
    },
    health: {
      ...(set.water != null ? { water: set.water } : {}), ...(set.waterL != null ? { waterL: set.waterL } : {}), aimKg: set.aimKg ?? '',
      supps: inOrder(rows.supplements).map((r) => ({ id: r.id, name: r.name, dose: r.dose, when: r.meal, days: r.weekdays, since: r.since })),
    },
    goals: {
      goals: inOrder(rows.goals).map((r): Goal => ({
        id: r.id, name: r.name, kind: r.kind, shelf: r.shelf, target: text(r.target), unit: r.unit, base: text(r.base), from: r.from_value, lift: r.lift, start: r.start_day, due: r.due_day ?? '', photo: photo(r.photo_id), parent: r.parent_id,
        entries: (entries.get(r.id) ?? []).map((e) => ({ id: e.id, date: e.day, n: e.amount })), steps: (steps.get(r.id) ?? []).map((x) => ({ id: x.id, text: x.label, done: x.done_on ?? '' })), ...(r.year ? { year: r.year } : {}),
      })),
      places: inOrder(rows.places).map((r) => ({ id: r.id, name: r.name, when: r.when_text, photo: photo(r.photo_id), been: r.been })),
    },
    body: Object.fromEntries([...rows.exercise_muscles.values()].map((r) => [r.exercise, r.muscles])),
  }
}
const toExercise = (r: Row): Exercise => ({ id: r.id, name: r.name, sets: r.sets, reps: r.reps, kg: text(r.planned_kg), rest: r.rest, warm: r.warmup, rpe: r.rpe, note: r.note })

/** Reads the answer of app_load. Long lists arrive as plain arrays, in the column order written there */
export function fromServer(j: Row): Rows {
  const out = emptyRows(), put = (t: string, r: Row) => out[t].set(keyOf(t, r), r)
  if (j.profiles) { const { user_id: _u, created_at: _c, history_rev: _h, ...r } = j.profiles; put('profiles', r) }
  for (const t of TABLES) if (t !== 'profiles' && !DATED.has(t)) for (const { user_id: _u, ...r } of j[t] ?? []) put(t, r)
  for (const [day, water_ml, extra_protein_g, supplements] of j.day_log ?? []) put('day_log', { day, water_ml, extra_protein_g, supplements })
  for (const [plan_id, day, kind, day_id, name] of j.workout_days ?? []) put('workout_days', { plan_id, day, kind, day_id, name })
  for (const [plan_id, day, k, ord, weight_kg, done] of j.exercises?.rows ?? []) {
    const [id, name, sets, reps, planned_kg, warmup, rpe, rest, note] = j.exercises.kinds[k]
    put('workout_exercises', { plan_id, day, id, ord, name, sets, reps, planned_kg, weight_kg, done, warmup, rpe, rest, note })
  }
  for (const [id, day, ord, kind, name, minutes, distance_km, effort, kcal, done, series_id] of j.cardio ?? []) put('cardio', { id, day, ord, kind, name, minutes, distance_km, effort, kcal, done, series_id })
  for (const [id, ord, book_id, day, unit, amount, note] of j.reading_sessions ?? []) put('reading_sessions', { id, ord, book_id, day, unit, amount, note })
  for (const [id, ord, topic_id, ticket_id, day, minutes, note] of j.study_sessions ?? []) put('study_sessions', { id, ord, topic_id, ticket_id, day, minutes, note })
  for (const [day, id, slot, ord, k, quantity, eaten] of j.meals?.rows ?? []) {
    const [name, serving, nutrients] = j.meals.kinds[k]
    put('meal_items', { day, id, slot, ord, name, serving, nutrients, quantity, eaten })
  }
  return out
}

export type Changes = { put: Record<string, Row[]>; del: Record<string, Row[]>; ticks: { day: string; add: string[]; del: string[] }[]; old: boolean; count: number }

const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const x = a as Row, y = b as Row, k = Object.keys(x)
  return k.length === Object.keys(y).length && k.every((q) => same(x[q], y[q]))
}

/** Only what is different, so ticking one exercise sends one row */
export function diff(from: Rows, to: Rows, recentFrom: string): Changes {
  const out: Changes = { put: {}, del: {}, ticks: [], old: false, count: 0 }
  for (const t of TABLES) {
    for (const [key, row] of to[t]) {
      const was = from[t].get(key)
      if (was && same(was, row)) continue
      ;(out.put[t] ??= []).push(row); out.count++
      if (DATED.has(t) && row.day < recentFrom) out.old = true
      if (t === 'day_log') {
        const a: string[] = was?.supplements ?? [], b: string[] = row.supplements, add = b.filter((x) => !a.includes(x)), del = a.filter((x) => !b.includes(x))
        if (add.length || del.length) out.ticks.push({ day: row.day, add, del })
      }
    }
    for (const [key, row] of from[t]) if (!to[t].has(key)) {
      ;(out.del[t] ??= []).push(Object.fromEntries(KEYS[t].map((k) => [k, row[k]]))); out.count++
      if (DATED.has(t) && row.day < recentFrom) out.old = true
    }
  }
  return out
}
