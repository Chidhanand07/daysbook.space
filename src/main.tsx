import '@fontsource-variable/instrument-sans'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './design/shared.css'
import './app/app.css'
import { App } from './app/App'
import { backend } from './data/backend'
import { store } from './data/store'

// The tests use these. A production build leaves them out
if (import.meta.env.DEV) Object.assign(window, { daybook: { store, backend } })

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
