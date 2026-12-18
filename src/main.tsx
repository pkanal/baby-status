import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { reloadOnce } from '@/app/reloadOnce'
import './index.css'

// After a deploy, an old page asks for screen files that are gone. Reload once to get the new ones.
// If the file still fails, the error goes on to ScreenBoundary, which shows an error box.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnce(sessionStorage, () => location.reload())) event.preventDefault()
})

const root = document.getElementById('root')
if (root === null) throw new Error('The page has no #root element.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
