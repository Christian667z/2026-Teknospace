/* Point d’entrée du site. Il applique le thème avant l’affichage pour éviter
   un clignotement, monte React et enregistre le service worker (PWA). */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppProvider } from './context/AppContext'
import { applyTheme, getStoredTheme } from './lib/storage'
import { initApi } from './lib/api'
import { ensureLanguageLoaded, getActiveLanguage } from './i18n/fr'
import './styles/global.css'

// Applique le thème mémorisé le plus tôt possible.
applyTheme(getStoredTheme())

// Après un nouveau déploiement, un ancien chunk peut manquer (hash changé).
// On recharge la page une seule fois, puis on laisse l’ErrorBoundary afficher
// un message lisible si le problème persiste.
const RELOAD_FLAG = 'teknospace:chunk-reload'
function reloadOnceForChunk() {
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return
    sessionStorage.setItem(RELOAD_FLAG, '1')
  } catch {
    return
  }
  window.location.reload()
}
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault?.()
  reloadOnceForChunk()
})
window.addEventListener('error', (event) => {
  const message = String(event?.message || '')
  if (/Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(message)) {
    reloadOnceForChunk()
  }
})
window.addEventListener('load', () => {
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOAD_FLAG)
    } catch {
      /* rien */
    }
  }, 10000)
})

// Démarre la détection réseau en parallèle sans bloquer le premier rendu React.
async function bootstrap() {
  initApi()
  const initialLang = getActiveLanguage()
  if (initialLang !== 'fr') {
    await ensureLanguageLoaded(initialLang)
  }
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </React.StrictMode>,
  )
}

bootstrap()

// PWA légère : le service worker est utile en production. En développement,
// Vite gère déjà les fichiers, donc on évite un cache gênant.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[TeknoSpace] Service worker non enregistré', error)
    })
  })
}
