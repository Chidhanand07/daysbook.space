import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { go } from '../app/Go'
import { store } from '../data/store'
import type { Learn, StoreName } from '../data/types'
import { Styles } from '../design/Styles'
import { mount } from './learning/view'

// The page brings its own widths and spacing
const frame = '.main.learn{max-width:none!important;padding:0!important}'

/** Topics at /learning, the board and the calendar below it. All three share one page, so moving between them keeps everything in place */
export default function Learning() {
  const host = useRef<HTMLDivElement>(null), page = useRef<ReturnType<typeof mount>>(null)
  const view = useLocation().pathname.split('/')[2] ?? 'topics', first = useRef(view)

  useEffect(() => {
    const changed = (names: StoreName[] | null) => { if (store.status === 'ready' && (!names || names.includes('learn'))) page.current?.sync() }
    page.current = mount(host.current, {
      user: store.userId, view: first.current, read: () => store.get('learn'),
      save: (learn: Learn) => store.set('learn', learn, changed), go: (v: string) => go('/learning' + (v === 'topics' ? '' : '/' + v)),
    })
    const stop = store.subscribe(changed)
    return () => { stop(); page.current?.destroy(); page.current = null }
  }, [])
  useEffect(() => { page.current?.view(view) }, [view])

  return <><Styles late={frame} /><main className="main wide learn"><div ref={host} /></main></>
}
