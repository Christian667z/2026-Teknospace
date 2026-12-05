/* Ce fichier évite une page blanche si un composant plante.
   L’utilisateur peut recharger ou revenir à l’accueil. */
import { Component } from 'react'
import { AlertTriangle, RefreshCcw } from 'lucide-react'
import { fr } from '../i18n/fr'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    // On ne journalise jamais de données personnelles, seulement l’erreur technique.
    console.error('[TeknoSpace UI]', error?.message)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="page-container flex min-h-[70vh] flex-col items-center justify-center py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle size={25} aria-hidden="true" />
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl mt-4 font-title font-bold text-text">{fr.common.errorTitle}</h1>
        <p className="mt-2 max-w-md text-base leading-relaxed text-muted">{fr.common.errorText}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
            <RefreshCcw size={15} aria-hidden="true" /> {fr.common.reload}
          </button>
          <a href="/" className="btn btn-secondary">{fr.common.backHome}</a>
        </div>
      </div>
    )
  }
}
