import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import { openStatus } from '@/lib/openStatus'
import './index.css'

const root = document.getElementById('root')
if (root === null) throw new Error('The page has no #root element.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The service worker registers on the first load, for every visitor. The dev server has no worker.
// If the browser refuses it, the page still works: it only loses the saved app files.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // A tap on an alert: go to the status page with no reload, so a half-typed note stays.
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data !== openStatus) return
    window.location.hash = routes.home.href
    event.ports[0]?.postMessage(true)
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
  })
}
