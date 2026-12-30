import { TABLES, type Changes, type Row } from './rows'

const MAX_ROWS = 4000 // the server takes up to 5,000 rows of one table in a request
export const MAX_PHOTOS = 8 // and 10 MB in total, which only pictures can reach

/** One request takes a limited number of rows. Only a very large change, such as clearing years of data, needs more than one */
export function split(c: Changes) {
  const parts: Pick<Changes, 'put' | 'del' | 'ticks' | 'old'>[] = []
  const add = (kind: 'put' | 'del', t: string, rows: Row[]) => {
    const step = t === 'photos' ? MAX_PHOTOS : MAX_ROWS
    for (let i = 0; i < rows.length; i += step) {
      const slice = rows.slice(i, i + step)
      let part = parts[parts.length - 1]
      if (!part || part[kind][t] || size(part) + slice.length > MAX_ROWS * 2) { part = { put: {}, del: {}, ticks: [], old: false }; parts.push(part) }
      part[kind][t] = slice
    }
  }
  ;[...TABLES].reverse().forEach((t) => c.del[t] && add('del', t, c.del[t]))
  TABLES.forEach((t) => c.put[t] && add('put', t, c.put[t]))
  if (parts.length) Object.assign(parts[parts.length - 1], { ticks: c.ticks, old: c.old })
  return parts
}
const size = (p: Pick<Changes, 'put' | 'del'>) => [...Object.values(p.put), ...Object.values(p.del)].reduce((a, r) => a + r.length, 0)
