import { Component } from 'react'
import { store } from '../data/store'
import { iso } from './core'

/**
 * Joins a page to the store. A page names the stores it uses:
 *   static stores = { main: null, food: 'food' }
 * null puts the store's fields straight on the page's state; a name keeps the whole store under that name.
 * After each change the page hands over only the fields it really changed.
 */
export class Page extends Component {
  /** what this page last saw of each store */
  seen = {}

  fromStore(names = Object.keys(this.constructor.stores)) {
    const out = { today: iso(new Date()) }
    for (const name of names) {
      const key = this.constructor.stores[name], value = store.get(name)
      this.seen[name] = value
      if (key) out[key] = value
      else Object.assign(out, value)
    }
    return out
  }

  share() {
    for (const [name, key] of Object.entries(this.constructor.stores)) {
      const seen = this.seen[name]
      let next = seen
      if (key) next = this.state[key]
      else for (const field of FIELDS[name]) if (this.state[field] !== seen[field]) next = { ...next, [field]: this.state[field] }
      if (next === seen) continue
      this.seen[name] = next
      store.set(name, next, this.changed)
    }
  }

  /** something outside this page changed the data: a refresh, another tab, or a refused save */
  changed = (names) => {
    if (store.status !== 'ready') return
    const mine = Object.keys(this.constructor.stores).filter((n) => !names || names.includes(n))
    if (mine.length) this.setState(this.fromStore(mine))
    else if (!names || names.includes('me')) this.setState({ meTick: Date.now() })
  }

  componentDidMount() {
    this.stop = store.subscribe(this.changed)
    this.share()
    this.mounted?.()
  }

  componentDidUpdate() {
    this.share()
    this.updated?.()
  }

  componentWillUnmount() {
    this.stop()
    this.unmounted?.()
  }
}

const FIELDS = {
  main: ['plans', 'active', 'data', 'bw', 'tracked', 'manual', 'skipped', 'tasks', 'log', 'cardio', 'burnDay', 'books', 'sessions', 'readBook', 'readGoal', 'workouts'],
  learn: ['learnGoal', 'topics', 'tickets', 'studied', 'timer', 'planView', 'planRail', 'planSeed', 'sprints', 'targets', 'busy', 'off', 'cap'],
  goals: ['goals', 'places'],
}
