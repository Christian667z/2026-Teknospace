/* Visionneuse web intégrée à TeknoSpace : affiche les pages web demandées à TS-Agent 01 sans quitter le site,
   avec barre d'adresse sécurisée, rechargement et bouton de repli « Nouvel onglet » si le site distant bloque l'iframe. */
import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, Globe, Lock, Maximize2, Minimize2, RotateCw, ShieldAlert, X } from 'lucide-react'
import { closeInAppWebPage, getWebViewerState, subscribeWebViewer } from '../lib/webViewer'

export default function InAppWebViewer() {
  const [viewerState, setViewerState] = useState(() => getWebViewerState())
  const [reloadKey, setReloadKey] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return subscribeWebViewer((next) => {
      setViewerState(next)
      if (next.open) {
        setLoading(true)
        setReloadKey((k) => k + 1)
      }
    })
  }, [])

  useEffect(() => {
    if (!viewerState.open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeInAppWebPage()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewerState.open])

  useEffect(() => {
    if (!viewerState.open || !loading) return undefined
    const timer = window.setTimeout(() => setLoading(false), 5000)
    return () => window.clearTimeout(timer)
  }, [viewerState.open, loading, reloadKey])

  const parsedInfo = useMemo(() => {
    if (!viewerState.url) return { isHttps: false, host: '' }
    try {
      const u = new URL(viewerState.url)
      return { isHttps: u.protocol === 'https:', host: u.hostname }
    } catch {
      return { isHttps: false, host: '' }
    }
  }, [viewerState.url])

  if (!viewerState.open || !viewerState.url) return null

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-[8px] backdrop-blur-sm sm:p-[16px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Visionneuse web : ${viewerState.title || parsedInfo.host}`}
    >
      <div
        className={`flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-lift transition-all ${
          expanded ? 'h-[96dvh] w-[98vw]' : 'h-[88dvh] w-full max-w-[1080px]'
        }`}
      >
        {/* Barre supérieure façon navigateur intégré */}
        <div className="flex flex-wrap items-center justify-between gap-[8px] border-b border-line bg-surface-2 px-[12px] py-[10px] sm:px-[16px]">
          <div className="flex min-w-0 flex-1 items-center gap-[10px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
              {parsedInfo.isHttps ? <Lock size={15} aria-hidden="true" /> : <Globe size={15} aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-title text-sm font-semibold leading-tight text-text">
                {viewerState.title || parsedInfo.host || 'Page web'}
              </p>
              <p className="truncate font-mono text-xs leading-tight text-muted" title={viewerState.url}>
                {viewerState.url}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[6px]">
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setReloadKey((k) => k + 1)
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-soft border border-line bg-surface text-text-soft transition-colors hover:border-line-strong hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9 sm:w-9"
              title="Recharger la page"
              aria-label="Recharger la page"
            >
              <RotateCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            </button>

            <a
              href={viewerState.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-1.5 rounded-soft border border-line bg-surface px-[12px] text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9"
              title="Ouvrir dans un nouvel onglet du navigateur"
            >
              <ExternalLink size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Nouvel onglet</span>
            </a>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="hidden h-9 w-9 items-center justify-center rounded-soft border border-line bg-surface text-text-soft transition-colors hover:border-line-strong hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:inline-flex"
              title={expanded ? 'Taille standard' : 'Agrandir'}
              aria-label={expanded ? 'Taille standard' : 'Agrandir'}
            >
              {expanded ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={closeInAppWebPage}
              className="inline-flex h-11 w-11 items-center justify-center rounded-soft border border-line bg-surface text-text-soft transition-colors hover:border-[var(--color-danger)] hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9 sm:w-9"
              title="Fermer la page web"
              aria-label="Fermer la page web"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bandeau d'information si le site distant bloque l'intégration iframe */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-primary-soft/45 px-3 py-1.5 text-xs text-text-soft sm:px-4">
          <span className="flex items-center gap-1.5">
            <ShieldAlert size={13} className="shrink-0 text-primary" aria-hidden="true" />
            <span>
              Affichage intégré dans Edupath AI. Certains portails officiels bloquent l’intégration directe : s’il reste blanc, clique sur « Nouvel onglet ».
            </span>
          </span>
          {loading && <span className="font-medium text-primary">Chargement…</span>}
        </div>

        {/* Zone iframe */}
        <div className="relative min-h-0 flex-1 bg-white">
          <iframe
            key={`${viewerState.url}-${reloadKey}`}
            src={viewerState.url}
            title={viewerState.title || 'Page web externe'}
            onLoad={() => setLoading(false)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
            referrerPolicy="no-referrer"
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  )
}
