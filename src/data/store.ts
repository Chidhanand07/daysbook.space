// Holds everything the signed-in user sees. Pages read and change it at once; saving happens behind them.
//   open:   show the copy kept in this browser, then ask the server once for what changed
//   change: keep it here right away, then send all changes of the last moment as one request
//   fail:   a lost connection retries by itself; a refused change is dropped and the user is told
import { del, get as readKey, set as writeKey } from 'idb-keyval'
import { backend } from './backend'
import { DATED, Photos, diff, emptyRows, fromServer, toRows, toStores, withoutAdded, type Row, type Rows } from './rows'
import { MAX_PHOTOS, split } from './split'
import type { StoreName, Stores } from './types'

export type Status = 'loading' | 'ready' | 'signed-out' | 'failed'
export type Saving = 'saved' | 'saving' | 'offline' | 'refused'

type Kept = { version: 1 | 2; stores: Stores; synced: Rows; rev: number; loadedOn: string; loadedAt: number; dirty: boolean }

const WAIT = 800 // changes made within this time travel together
const STALE = 5 * 60_000 // coming back after this long asks the server for news
const RECENT = 35 // days that are loaded again each time. Changing an older day tells other devices to reload everything

const pad = (n: number) => String(n).padStart(2, '0')
const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = () => dayOf(new Date())
const daysBefore = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d - n)) }
const newId = () => 'p' + crypto.randomUUID().replaceAll('-', '').slice(0, 16)

class Store {
  status: Status = 'loading'
  saving: Saving = 'saved'
  userId = ''

  private stores: Stores = toStores(emptyRows(), new Photos(newId))
  private synced: Rows = emptyRows() // what the server is known to have
  private photos = new Photos(newId)
  private rev = 0
  private loadedOn = ''
  private loadedAt = 0
  private dirty = false
  private older = false // the kept copy was made by a version of the app without sprints: send its changes, then load everything
  private changes = 0 // counts changes, to notice one made while a request was away
  private stale = false // another device changed older days
  private busy = false
  private retries = 0
  private saveTimer = 0
  private keepTimer = 0
  private listeners = new Set<(names: StoreName[] | null) => void>()
  private tabs: BroadcastChannel | null = null

  get<K extends StoreName>(name: K): Stores[K] { return this.stores[name] }

  /** `from` is the listener that made the change; it already shows it */
  set<K extends StoreName>(name: K, value: Stores[K], from?: (names: StoreName[] | null) => void) {
    if (this.status !== 'ready') return // nothing is on screen yet that could be changed
    this.stores = { ...this.stores, [name]: value }
    this.dirty = true
    this.changes++
    if (this.saving === 'refused') this.saving = 'saved'
    this.listeners.forEach((fn) => { if (fn !== from) fn([name]) })
    this.keepSoon()
    this.saveSoon(WAIT)
  }

  subscribe(fn: (names: StoreName[] | null) => void) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  // Opening ------------------------------------------------------------------------------------
  async open(userId: string, justSignedIn = false) {
    this.reset(userId)
    this.tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('daybook:' + userId)
    if (this.tabs) this.tabs.onmessage = () => void this.adoptFromTab()
    const kept = await this.readKept(), user = () => userId === this.userId
    if (!user()) return
    if (kept) {
      if (kept.version === 1 && !kept.dirty) return this.load() // nothing to save in it, and newer fields are missing
      this.useKept(kept)
      if (this.older) {
        await this.save() // loads everything once it is through
        if (user() && this.dirty && this.status === 'loading') this.show('failed')
        return
      }
      this.show('ready')
      if (this.dirty) await this.save()
      if (justSignedIn || Date.now() - this.loadedAt > STALE) await this.load()
    } else await this.load()
  }

  /** Called when the app comes back into view */
  async refresh() {
    if (this.status !== 'ready') return
    this.dropOldTasks()
    if (this.dirty) await this.save()
    if (Date.now() - this.loadedAt > STALE) await this.load()
  }

  /** After "Could not load your data" */
  retry() { return this.dirty ? this.save() : this.load() }

  async load(everything = false): Promise<void> {
    if (this.busy) return
    this.busy = true
    const user = this.userId, before = this.changes, day = today()
    const from = everything || this.stale || this.older || !this.loadedOn ? null : daysBefore(this.loadedOn, RECENT)
    let again: boolean | null = null
    try {
      const { data, error, status } = await backend.rpc('app_load', { p_today: day, p_from: from })
      if (user !== this.userId) return
      if (error) return this.loadFailed(status, error)
      const j = data as Row
      if (j.user !== user) return this.show('signed-out')
      const rev = j.profiles?.history_rev ?? 0
      if (from && rev !== this.rev) { again = true; return }
      const rows = fromServer(j)
      if (from) for (const t of DATED) for (const [key, row] of this.synced[t]) if (row.day < from) rows[t].set(key, row)
      if (!(await this.loadPhotos(rows))) return this.loadFailed(0, null)
      if (user !== this.userId) return
      if (before !== this.changes || this.dirty) { this.saveSoon(WAIT); return } // the newer local change wins; the next refresh catches up
      this.synced = rows
      this.stores = toStores(rows, this.photos)
      this.rev = rev; this.stale = false; this.older = false; this.loadedOn = day; this.loadedAt = Date.now()
      this.keepSoon()
      this.show('ready')
    } finally {
      this.busy = false
      if (again !== null) await this.load(again)
    }
  }

  private loadFailed(status: number, error: unknown) {
    if (status === 401 || status === 403) return this.show('signed-out')
    if (error) console.error('Loading failed', status, error)
    if (this.status !== 'ready') this.show('failed') // with a kept copy the app simply goes on
  }

  /** Pictures never change under the same id, so each is fetched once per browser */
  private async loadPhotos(rows: Rows) {
    const ids = new Set<string>()
    for (const t of ['profiles', 'books', 'goals', 'places']) for (const r of rows[t].values()) if (r.photo_id) ids.add(r.photo_id)
    const missing = [...ids].filter((id) => !this.photos.byId.has(id))
    for (let i = 0; i < missing.length; i += MAX_PHOTOS) {
      const { data, error } = await backend.from('photos').select('id,data').in('id', missing.slice(i, i + MAX_PHOTOS))
      if (error) return false
      for (const p of data as { id: string; data: string }[]) this.photos.add(p.id, p.data)
    }
    for (const id of ids) { const data = this.photos.byId.get(id); if (data) rows.photos.set(id, { id, data }) }
    return true
  }

  // Saving -------------------------------------------------------------------------------------
  private saveSoon(ms: number) {
    clearTimeout(this.saveTimer)
    this.saveTimer = window.setTimeout(() => void this.save(), ms)
  }

  /** Sends what is not saved yet. True when nothing is left to save */
  async save(): Promise<boolean> {
    clearTimeout(this.saveTimer)
    if (this.busy) { this.saveSoon(WAIT); return false }
    if (!this.dirty || !this.userId) return !this.dirty
    this.busy = true
    const user = this.userId, at = this.changes
    try {
      const all = toRows(this.stores, this.synced, this.photos, today()), rows = this.older ? withoutAdded(all) : all
      const changes = diff(this.synced, rows, daysBefore(today(), RECENT))
      if (changes.count) {
        this.setSaving('saving')
        for (const part of split(changes)) {
          const { data, error, status } = await backend.rpc('save_changes', { p: { user, put: part.put, del: part.del, ticks: part.ticks, old: part.old } })
          if (user !== this.userId) return false
          if (error) return this.saveFailed(status, error)
          const rev = data as number
          if (this.rev && rev !== this.rev + (part.old ? 1 : 0)) this.stale = true // 0 means the account was just started
          this.rev = rev
        }
        this.synced = rows
      }
      this.retries = 0
      if (at === this.changes) this.dirty = false
      else this.saveSoon(WAIT)
      this.setSaving('saved')
      await this.keep()
      this.tabs?.postMessage('saved')
      if ((this.stale || this.older) && !this.dirty) window.setTimeout(() => void this.load(true), 0)
      return !this.dirty
    } finally { this.busy = false }
  }

  private saveFailed(status: number, error: { code?: string; message?: string }) {
    if (status === 401 || error.code === '42501') { this.show('signed-out'); return false }
    if (!status || status >= 500 || status === 408 || status === 429) {
      this.setSaving('offline')
      this.saveSoon(Math.min(60_000, 2000 * 2 ** this.retries++))
      return false
    }
    // The database refused it, so sending it again can't help. Go back to what the server has
    console.error('A change was refused', status, error)
    this.stores = toStores(this.synced, this.photos)
    this.dirty = false
    this.changes++
    this.setSaving('refused')
    this.listeners.forEach((fn) => fn(null))
    this.keepSoon()
    window.setTimeout(() => void this.load(true), 0)
    return false
  }

  // The copy in this browser -------------------------------------------------------------------
  private keepSoon() {
    clearTimeout(this.keepTimer)
    this.keepTimer = window.setTimeout(() => void this.keep(), 150)
  }

  /** The data and what the server has of it are written together, so they always fit each other */
  async keep() {
    clearTimeout(this.keepTimer)
    if (!this.userId || !this.loadedAt) return
    const kept: Kept = { version: this.older ? 1 : 2, stores: this.stores, synced: this.synced, rev: this.rev, loadedOn: this.loadedOn, loadedAt: this.loadedAt, dirty: this.dirty }
    try { await writeKey('daybook:' + this.userId, kept) } catch (e) { console.warn('This browser could not keep a copy', e) }
  }

  private async readKept() {
    try { const k = await readKey<Kept>('daybook:' + this.userId); return k?.version === 1 || k?.version === 2 ? k : null } catch { return null }
  }

  private useKept(k: Kept) {
    for (const { id, data } of k.synced.photos.values()) this.photos.add(id, data)
    // a table added in a newer version of the app is missing from an older copy
    this.synced = { ...emptyRows(), ...k.synced }
    this.older = k.version === 1
    this.stores = k.stores
    this.rev = k.rev; this.loadedOn = k.loadedOn; this.loadedAt = k.loadedAt; this.dirty = k.dirty
    this.dropOldTasks()
  }

  /** Another tab saved something: take its copy, without asking the server */
  private async adoptFromTab() {
    if (this.dirty || this.busy || this.status !== 'ready') { this.loadedAt = Math.min(this.loadedAt, 1); return }
    const at = this.changes, kept = await this.readKept()
    if (!kept || at !== this.changes || this.busy) return
    if (kept.version === 1) return void this.load() // that tab still runs the older app
    this.useKept(kept)
    this.listeners.forEach((fn) => fn(null))
  }

  /** Tasks ticked off on an earlier day leave the list. They stay in the database */
  private dropOldTasks() {
    const old = [...this.synced.tasks.values()].filter((t) => t.done_on && t.done_on < today()).map((t) => t.id as string)
    if (!old.length) return
    const synced = new Map(this.synced.tasks)
    old.forEach((id) => synced.delete(id))
    this.synced = { ...this.synced, tasks: synced }
    this.stores = { ...this.stores, main: { ...this.stores.main, tasks: this.stores.main.tasks.filter((t) => !(t.done && old.includes(t.id))) } }
    this.listeners.forEach((fn) => fn(['main']))
  }

  /** Leaves nothing of this user in the browser, unless something is still waiting to be saved */
  async close() {
    const user = this.userId
    const saved = await this.save()
    if (saved) await del('daybook:' + user).catch(() => {})
    this.reset('')
    this.show('signed-out')
  }

  async forget() {
    const user = this.userId
    this.reset('')
    await del('daybook:' + user).catch(() => {})
    this.show('signed-out')
  }

  private reset(userId: string) {
    clearTimeout(this.saveTimer); clearTimeout(this.keepTimer)
    this.tabs?.close(); this.tabs = null
    this.userId = userId
    this.photos = new Photos(newId)
    this.synced = emptyRows()
    this.stores = toStores(this.synced, this.photos)
    this.rev = 0; this.loadedOn = ''; this.loadedAt = 0; this.dirty = false; this.stale = false; this.older = false; this.busy = false; this.retries = 0; this.changes++
    this.status = 'loading'; this.saving = 'saved'
  }

  get unsaved() { return this.dirty }

  private setSaving(s: Saving) { if (s !== this.saving) { this.saving = s; this.watchers.forEach((fn) => fn()) } }
  private show(status: Status) { this.status = status; this.listeners.forEach((fn) => fn(null)); this.watchers.forEach((fn) => fn()) }

  /** For the parts around the pages: is the app ready, is it saving */
  private watchers = new Set<() => void>()
  watch = (fn: () => void) => { this.watchers.add(fn); return () => { this.watchers.delete(fn) } }
}

export const store = new Store()


// Leaving the page or losing the network must never lose a change
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { void store.keep(); void store.save() } else void store.refresh() })
  window.addEventListener('pagehide', () => { void store.keep() })
  window.addEventListener('online', () => void store.save())
}
