import { useEffect, useRef } from 'react'
import { Navigation, Trash2, X } from 'lucide-react'
import { CATEGORY_MAP, VERIFICATION_STATUS } from '../../data/edumaps/categories'
import { haversineKm } from '../../lib/edumaps/routing'

export default function CompareModal({
  open,
  onClose,
  establishments,
  userLocation,
  onRemove,
  onDirections,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    dialogRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--color-overlay)] p-[10px] backdrop-blur-sm animate-fade-in sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Comparateur d'établissements EduMaps"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-fade-up flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lift outline-none"
      >
        <div className="flex shrink-0 items-start justify-between gap-[12px] border-b border-line px-[16px] py-[12px] sm:items-center sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h2 className="font-title text-lg font-bold text-text sm:text-xl">
              Comparer les établissements ({establishments.length})
            </h2>
            <p className="text-xs text-muted sm:text-sm">
              Confronte les filières, conditions d’admission, reconnaissance officielle et distance estimée.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            aria-label="Fermer le comparateur"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-[16px] md:p-5">
          {establishments.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              Ajoute au moins deux établissements pour les comparer côte à côte.
            </p>
          ) : (
            <>
              {/* Vue cartes empilées sur smartphone / petite tablette */}
              <div className="space-y-3 md:hidden">
                {establishments.map((item) => {
                  const cat = CATEGORY_MAP[item.category]
                  return (
                    <article key={item.id} className="rounded-xl border border-line bg-surface-2 p-[14px]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className="mb-1 inline-block h-2 w-6 rounded-full"
                            style={{ backgroundColor: cat?.color || '#5141DF' }}
                            aria-hidden="true"
                          />
                          <h3 className="font-title text-base font-bold text-text">{item.name}</h3>
                          <p className="mt-0.5 text-xs text-muted">
                            {cat?.label || item.category} · {item.commune}, {item.department}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-danger"
                          aria-label={`Retirer ${item.name}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>

                      <dl className="mt-3 space-y-2 border-t border-line pt-3 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="font-semibold text-muted">Distance</dt>
                          <dd className="text-right text-text tabular-nums">
                            {userLocation
                              ? `${haversineKm([userLocation.lng, userLocation.lat], item.coordinates).toFixed(1)} km`
                              : 'GPS inactif'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="font-semibold text-muted">Statut</dt>
                          <dd className="text-right text-text">
                            {VERIFICATION_STATUS[item.verificationStatus]?.label || 'À vérifier'} ({item.verifiedAt})
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-muted">Reconnaissance</dt>
                          <dd className="mt-0.5 text-text-soft">
                            {item.recognitionLevel} ({item.referenceBody})
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-muted">Formations</dt>
                          <dd className="mt-0.5 text-text-soft">
                            {(item.programs || []).slice(0, 4).join(' · ')}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-muted">Admission & Durée</dt>
                          <dd className="mt-0.5 text-text-soft">
                            {item.admissionConditions || 'À confirmer'} · {item.duration || 'Durée à confirmer'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-muted">Frais</dt>
                          <dd className="mt-0.5 text-text-soft">{item.tuition || 'Non confirmés'}</dd>
                        </div>
                      </dl>

                      <button
                        type="button"
                        onClick={() => {
                          onDirections(item)
                          onClose()
                        }}
                        className="btn btn-primary btn-sm mt-3 w-full"
                      >
                        <Navigation size={13} aria-hidden="true" /> Calculer trajet
                      </button>
                    </article>
                  )
                })}
              </div>

              {/* Tableau comparatif sur tablette paysage / ordinateur */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="w-40 py-3 pr-3 text-xs font-semibold uppercase tracking-wider text-muted align-top">Critères</th>
                      {establishments.map((item) => {
                        const cat = CATEGORY_MAP[item.category]
                        return (
                          <th key={item.id} className="min-w-[200px] px-3 py-3 align-top">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span
                                  className="mb-1 inline-block h-2 w-6 rounded-full"
                                  style={{ backgroundColor: cat?.color || '#5141DF' }}
                                  aria-hidden="true"
                                />
                                <p className="font-title text-sm font-bold leading-snug text-text sm:text-base">
                                  {item.name}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemove(item.id)}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
                                aria-label={`Retirer ${item.name}`}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </div>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Catégorie</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text">
                          {CATEGORY_MAP[item.category]?.label || item.category}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Localisation</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text">
                          {item.commune}, {item.department}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Distance</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text tabular-nums">
                          {userLocation
                            ? `${haversineKm([userLocation.lng, userLocation.lat], item.coordinates).toFixed(1)} km (vol d’oiseau)`
                            : 'Active ta géolocalisation'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Statut de fiche</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text">
                          <span className="font-semibold">
                            {VERIFICATION_STATUS[item.verificationStatus]?.label || 'À vérifier'}
                          </span>
                          <span className="block text-xs text-muted">Vérifié le {item.verifiedAt}</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Reconnaissance</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text-soft">
                          {item.recognitionLevel} ({item.referenceBody})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Formations</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text-soft">
                          <ul className="list-disc space-y-0.5 pl-4">
                            {(item.programs || []).slice(0, 4).map((p) => (
                              <li key={p}>{p}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Admission</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text-soft">
                          {item.admissionConditions || 'À confirmer'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Durée</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text-soft">
                          {item.duration || 'À confirmer'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Frais</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3 text-text-soft">
                          {item.tuition || 'Non confirmés'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-3 font-semibold text-muted">Action</td>
                      {establishments.map((item) => (
                        <td key={item.id} className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              onDirections(item)
                              onClose()
                            }}
                            className="btn btn-primary btn-sm"
                          >
                            <Navigation size={12} aria-hidden="true" /> Calculer trajet
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
