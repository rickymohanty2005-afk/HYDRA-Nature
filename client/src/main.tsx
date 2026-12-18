import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store'
import App from './App'
import './index.css'
import { disableConsoleInProduction } from './utils/disableConsole'

// Override console methods in production mode (keeps console.error active for critical errors)
disableConsoleInProduction({ preserveError: true })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
)

// Fade out the instant brand splash (index.html) once React has painted the app.
const hideSplash = () => {
  const splash = document.getElementById('hydra-splash')
  if (!splash) return
  // Two frames so the first app paint lands before the splash starts fading.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      splash.classList.add('hs-hide')
      const done = () => splash.remove()
      splash.addEventListener('transitionend', done, { once: true })
      setTimeout(done, 800) // fallback if transitionend never fires
    })
  )
}
hideSplash()
