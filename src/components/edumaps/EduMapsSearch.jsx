import { useEffect, useRef, useState } from 'react'
import { Building2, Clock, MapPin, Navigation, Search, SlidersHorizontal, X } from 'lucide-react'
import { searchLocalLocations, searchNominatimHaiti } from '../../lib/edumaps/geocoding'
import { CATEGORY_MAP } from '../../data/edumaps/categories'
import { getRecentSearches, pushRecentSearch } from '../../lib/edumaps/storage'

export default function EduMapsSearch({
  establishments,
  query,
  onQueryChange,
  onSelectEstablishment,
  onSelectPlace,
  panelOpen,
  onTogglePanel,
  activeFilterCount,
  onResetFilters,
}) {
  const [open, setOpen] = useState(false)
  const [nominatimResults, setNominatimResults] = useState([])
  const [loadingRemote, setLoadingRemote] = useState(false)
  const [recents, setRecents] = useState(() => getRecentSearches())
  const wrapperRef = useRef(null)

  const local = searchLocalLocations(query, establishments)

  useEffect(() => {
    const close = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  useEffect(() => {
    const clean = query.trim()
    if (clean.length < 3) {
      setNominatimResults([])
      setLoadingRemote(false)
      return undefined
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoadingRemote(true)
      try {
        const res = await searchNominatimHaiti(clean, controller.signal)
        setNominatimResults(res)
      } catch {
        /* aborted */
      } finally {
        setLoadingRemote(false)
      }
    }, 380)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const pickSchool = (item) => {
    setRecents(pushRecentSearch(item.name))
    onSelectEstablishment(item)
    setOpen(false)
  }

  const pickPlace = (place) => {
    setRecents(pushRecentSearch(place.name))
    onSelectPlace(place)
    setOpen(false)
  }

  const hasQuery = query.trim().length > 0

  return (
    <div ref={wrapperRef} className="pointer-events-auto relative flex w-full min-w-0 flex-1 items-center gap-[8px] lg:max-w-[480px]">
      <button
        type="button"
        onClick={onTogglePanel}
        className={`flex h-11 shrink-0 items-center gap-[8px] rounded-xl border px-[12px] text-sm font-semibold shadow-soft transition-colors ${
          panelOpen
            ? 'border-primary bg-primary text-on-primary shadow-glow'
            : 'border-line bg-surface text-text hover:bg-surface-2'
        }`}
        aria-label="Afficher ou masquer le panneau latéral"
        title="Catégories et résultats"
      >
        <SlidersHorizontal size={15} aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">Explorer</span>
        {activeFilterCount > 0 && (
          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-md bg-accent px-1 text-xs font-bold text-on-accent tabular-nums">
            {activeFilterCount}
          </span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex h-11 items-center gap-[8px] rounded-xl border border-line bg-surface px-[12px] shadow-soft focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <Search size={16} className="shrink-0 text-primary" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onQueryChange(e.target.value)
              setOpen(true)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setOpen(false)
            }}
            placeholder="École, université, formation, ville ou adresse en Haïti…"
            className="w-full min-w-0 bg-transparent text-sm text-text placeholder:text-muted focus:outline-none"
            aria-label="Rechercher sur EduMaps"
            aria-expanded={open && (hasQuery || recents.length > 0)}
            aria-controls={open && (hasQuery || recents.length > 0) ? 'edumaps-search-suggestions' : undefined}
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('')
                setNominatimResults([])
              }}
              className="-mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"
              aria-label="Effacer la recherche"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        {open && (hasQuery || recents.length > 0) && (
          <div id="edumaps-search-suggestions" className="dropdown-panel animate-fade-in absolute inset-x-0 top-12 z-50 max-h-[min(62vh,calc(100dvh-6rem))] overflow-y-auto p-[8px]">
            {!hasQuery && recents.length > 0 && (
              <div className="mb-1">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted">Recherches récentes</p>
                {recents.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onQueryChange(term)}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-text hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none"
                  >
                    <Clock size={13} className="shrink-0 text-muted" aria-hidden="true" />
                    <span className="truncate">{term}</span>
                  </button>
                ))}
              </div>
            )}

            {hasQuery && local.establishments.length > 0 && (
              <div className="mb-1.5">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                  Établissements ({local.establishments.length})
                </p>
                {local.establishments.map((item) => {
                  const cat = CATEGORY_MAP[item.category]
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => pickSchool(item)}
                      className="flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-primary-soft focus-visible:bg-primary-soft focus-visible:outline-none"
                    >
                      <Building2 size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text">{item.name}</p>
                        <p className="truncate text-xs text-muted">
                          {cat?.shortLabel} · {item.commune}, {item.department}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {hasQuery && local.places.length > 0 && (
              <div className="mb-1.5 border-t border-line pt-1.5">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted">Villes & Départements d’Haïti</p>
                {local.places.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => pickPlace(place)}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-primary-soft focus-visible:bg-primary-soft focus-visible:outline-none"
                  >
                    <MapPin size={14} className="shrink-0 text-accent-strong" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">{place.name}</p>
                      <p className="truncate text-xs text-muted">{place.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {hasQuery && (nominatimResults.length > 0 || loadingRemote) && (
              <div className="border-t border-line pt-1.5">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  Adresses & Lieux (OpenStreetMap) {loadingRemote ? '· recherche…' : ''}
                </p>
                {nominatimResults.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => pickPlace(place)}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-primary-soft focus-visible:bg-primary-soft focus-visible:outline-none"
                  >
                    <Navigation size={13} className="shrink-0 text-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">{place.name}</p>
                      <p className="truncate text-xs text-muted">{place.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {hasQuery &&
              local.establishments.length === 0 &&
              local.places.length === 0 &&
              !loadingRemote &&
              nominatimResults.length === 0 && (
                <p className="px-3 py-4 text-center text-sm text-muted">
                  Aucun établissement ou lieu trouvé pour « {query} ».
                </p>
              )}
          </div>
        )}
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={onResetFilters}
          className="hidden h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-text shadow-soft hover:bg-surface-2 sm:inline-flex whitespace-nowrap"
        >
          Réinitialiser
        </button>
      )}
    </div>
  )
}
