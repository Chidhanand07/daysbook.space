import { describe, expect, it } from 'vitest'
import { ADDED, Photos, diff, emptyRows, toRows, toStores, withoutAdded } from '../src/data/rows'
import { fromStore, toStore } from '../src/pages/learning/model'
import type { Stores } from '../src/data/types'
import sample from './fixtures/sample.json'

const today = sample.today, stores = sample.stores as unknown as Stores
let n = 0
const photos = () => new Photos(() => 'p' + n++)

describe('rows', () => {
  it('gives back the same rows after a trip to the app and back', () => {
    const ph = photos(), rows = toRows(stores, emptyRows(), ph, today)
    const again = toRows(toStores(rows, ph), rows, ph, today)
    expect(diff(rows, again, '2000-01-01')).toMatchObject({ put: {}, del: {}, count: 0 })
  })

  it('keeps everything the pages show', () => {
    const ph = photos(), back = toStores(toRows(stores, emptyRows(), ph, today), ph)
    expect(back.main.plans).toEqual(stores.main.plans)
    expect(back.main.tasks).toEqual(stores.main.tasks)
    expect(back.main.sessions).toEqual(stores.main.sessions)
    expect(back.food.saved).toEqual(stores.food.saved)
    expect(back.health.supps).toEqual(stores.health.supps)
    expect(back.learn.studied).toEqual(stores.learn.studied)
    expect(back.goals.goals.map((g) => g.entries)).toEqual(stores.goals.goals.map((g) => g.entries))
  })

  it('has nothing to save for a new user until they change something', () => {
    const ph = photos(), rows = toRows(toStores(emptyRows(), ph), emptyRows(), ph, today)
    expect(Object.entries(rows).filter(([, m]) => m.size).map(([t]) => t)).toEqual(['profiles'])
  })

  it('sends one row for one change, wherever it is in a list', () => {
    const ph = photos(), rows = toRows(stores, emptyRows(), ph, today), now = toStores(rows, ph)
    now.main = { ...now.main, tasks: [...now.main.tasks.slice(1), { id: 'new', label: 'New', done: false }] }
    const d = diff(rows, toRows(now, rows, ph, today), '2000-01-01')
    expect(d.count).toBe(2)
    expect(d.del.tasks).toHaveLength(1)
    expect(d.put.tasks).toHaveLength(1)
  })

  it('stores a picture once and refers to it by id', () => {
    const ph = photos(), rows = toRows({ ...stores, me: { ...stores.me, photo: 'data:image/png;base64,AAAA' } }, emptyRows(), ph, today)
    expect(rows.photos.size).toBe(1)
    expect(toStores(rows, ph).me.photo).toBe('data:image/png;base64,AAAA')
  })

  it('marks a change to an old day, and merges supplement ticks', () => {
    const ph = photos(), rows = toRows(stores, emptyRows(), ph, today), now = toStores(rows, ph)
    now.main = { ...now.main, log: { ...now.main.log, took: { ...now.main.log.took, '2020-01-01': ['Zinc'] } } }
    const d = diff(rows, toRows(now, rows, ph, today), '2026-01-01')
    expect(d.old).toBe(true)
    expect(d.ticks).toEqual([{ day: '2020-01-01', add: ['Zinc'], del: [] }])
  })

  it('never sends a value the database would refuse', () => {
    const ph = photos(), now = toStores(emptyRows(), ph)
    now.main = { ...now.main, tasks: [{ id: 't', label: 'x'.repeat(9999), done: false }], cardio: { [today]: [{ id: 'c', type: 'Run', name: '', min: '1e99', km: 'abc', effort: 'Easy', kcal: '', done: true, series: '' }] } }
    const rows = toRows(now, emptyRows(), ph, today)
    expect(rows.tasks.get('t')!.label).toHaveLength(500)
    expect(rows.cardio.get('c')).toMatchObject({ minutes: 90000, distance_km: null, kcal: null })
  })
})

describe('learning', () => {
  const L = stores.learn, now = '2026-12-30', topic = L.topics[0]

  it('carries everything from before there were sprints', () => {
    const plan = (on: string, date: string) => ({ ...L.tickets[0], id: on, status: 'todo', due: '', log: [{ to: 'todo', at: 1 }], plan: on === 'time' ? { on, date, at: 1140, len: 45 } : { on, date } })
    const old = { ...L, topics: [{ ...topic, week: '270', notes: 'Mine', links: [{ id: 'a', name: 'Site', url: 'https://example.com' }] }, ...L.topics.slice(1)], tickets: [...L.tickets, plan('time', now), plan('week', '2026-12-28')] }
    const D = fromStore(old, now), back = toStore(D, old, now)
    expect(back.topics[0]).toMatchObject({ title: topic.title, week: '270', notes: 'Mine', source: topic.source, sections: [{ title: 'Basics', links: [{ n: 'Site', u: 'https://example.com' }], topics: [] }] })
    expect(back.studied).toEqual(L.studied)
    expect(back.tickets.map((k: { id: string; title: string; note: string; status: string; n: number; log: unknown }) => [k.id, k.title, k.note, k.status, k.n, k.log])).toEqual(old.tickets.map((k) => [k.id, k.title, k.note, k.status, k.n, k.log]))
    expect(D.sprints).toMatchObject([{ id: 's1', state: 'active', from: '2026-12-28', to: '2027-01-10' }])
    expect(D.tickets.filter((k: { status: string; sprint: string }) => k.status !== 'done' && k.sprint !== 's1')).toEqual([])
    expect(D.tickets.find((k: { id: string }) => k.id === 'time')).toMatchObject({ plan: { date: now, at: 1140, len: 45 } })
    expect(D.tickets.find((k: { id: string }) => k.id === 'week')).toMatchObject({ plan: null, due: '2027-01-03' })
  })

  it('gives the page back what it saved, through the database rows', () => {
    const D = fromStore(L, now)
    D.targets.push({ id: 'x', sub: topic.id, name: 'Exam', date: '2027-02-01', at: null, mods: [0] })
    D.busy.push({ id: 'b', name: 'Work', kind: 'Work', days: [0, 1], at: 540, len: 480 })
    D.off = { ['b|' + now]: 1, 'b|2020-01-01': 1 }
    D.cap = 60
    const ph = photos(), learn = toStore(D, L, now), rows = toRows({ ...stores, learn }, emptyRows(), ph, today), again = toStores(rows, ph)
    expect(diff(rows, toRows(again, rows, ph, today), '2000-01-01').count).toBe(0)
    expect(fromStore(again.learn, now)).toEqual({ ...D, off: { ['b|' + now]: 1 } })
  })

  it('leaves out the newer columns when an older copy is sent', () => {
    const rows = withoutAdded(toRows(stores, emptyRows(), photos(), today))
    for (const [t, names] of Object.entries(ADDED)) for (const r of rows[t].values()) for (const n of names) expect(r).not.toHaveProperty(n)
    expect(rows.tickets.size).toBe(L.tickets.length)
  })
})

describe('split', () => {
  it('keeps a request small enough, parents before children', async () => {
    const { split } = await import('../src/data/split')
    const row = (id: number) => ({ id: String(id) })
    const parts = split({ put: { photos: Array.from({ length: 20 }, (_, i) => row(i)), books: [row(1)], book_quotes: [row(2)] }, del: { tasks: Array.from({ length: 9000 }, (_, i) => row(i)) }, ticks: [], old: true, count: 9022 })
    expect(parts.every((p) => (p.put.photos?.length ?? 0) <= 8 && (p.del.tasks?.length ?? 0) <= 4000)).toBe(true)
    expect(parts.reduce((a, p) => a + (p.del.tasks?.length ?? 0), 0)).toBe(9000)
    expect(parts.reduce((a, p) => a + (p.put.photos?.length ?? 0), 0)).toBe(20)
    expect(parts.filter((p) => p.old)).toHaveLength(1)
    expect(parts.findIndex((p) => p.put.books)).toBeLessThanOrEqual(parts.findIndex((p) => p.put.book_quotes))
  })
})
