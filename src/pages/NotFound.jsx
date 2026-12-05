/* Page affichée pour une adresse inconnue. */
import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, LibraryBig } from 'lucide-react'
import { fr } from '../i18n/fr'

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[65vh] flex-col items-center justify-center py-12 text-center">
      <div className="relative">
        <span className="font-title text-5xl font-bold leading-none text-[var(--color-primary-muted)]">404</span>
        <span className="absolute -right-6 -top-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-[var(--color-warning)]">
          <Compass size={20} aria-hidden="true" />
        </span>
      </div>
      <h1 className="mt-3 font-title text-2xl font-bold text-text sm:text-3xl lg:text-4xl">{fr.common.notFound}</h1>
      <p className="mt-2 max-w-md text-sm text-muted sm:text-base">{fr.common.notFoundText}</p>
      <div className="mt-6 flex w-full max-w-md flex-wrap justify-center gap-[10px]">
        <Link to="/" className="btn btn-primary w-full min-[400px]:w-auto"><ArrowLeft size={16} aria-hidden="true" /> {fr.common.backHome}</Link>
        <Link to="/ressources" className="btn btn-secondary w-full min-[400px]:w-auto"><LibraryBig size={16} aria-hidden="true" /> {fr.nav.resources}</Link>
      </div>
    </div>
  )
}
