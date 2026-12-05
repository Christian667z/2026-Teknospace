/* CollapsibleSection — section repliable réutilisable (accordéon).
   UTILISATION :
     <CollapsibleSection
       id="groupe-1"
       title="Universités et études supérieures"
       icon={<GraduationCap size={16} />}
       count={6}
       preview={["Titre 1", "Titre 2"]}
       open={ouvert}
       onToggle={() => setOuvert(!ouvert)}
     >
       ... cartes ...
     </CollapsibleSection>
   MODIFIER ICI : les styles viennent uniquement du design system global (variables.css / components.css).
   Accessibilité : <button> avec aria-expanded / aria-controls, Entrée et
   Espace natifs (élément <button>), contenu masqué avec hidden quand fermé.
   Animation de hauteur sobre, désactivée si prefers-reduced-motion. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

/* ==========================================================================
   useCollapsibleGroups — état ouvert/fermé de plusieurs groupes.
   - Mémorisé dans localStorage (clé `storageKey`), avec try/catch.
   - Par défaut : seul `defaultOpenId` est ouvert (premier groupe).
   - Les groupes de `autoOpenIds` sont rouververts automatiquement
     (ex. : groupe contenant une piste sauvegardée ou comparée).
   Retour : { openMap, toggleGroup, openAll, closeAll }
   ========================================================================== */
export function useCollapsibleGroups(storageKey, { groupIds = [], defaultOpenId = '', autoOpenIds = [] }) {
  const groupKey = groupIds.join('|')
  const autoKey = autoOpenIds.join('|')

  // Lecture sûre du localStorage (peut échouer : mode privé, quota…).
  const readStored = () => {
    try {
      const raw = window.localStorage.getItem(storageKey)
      const parsed = raw ? JSON.parse(raw) : null
      return parsed && typeof parsed === 'object' ? parsed : null
    } catch {
      return null
    }
  }
  const writeStored = (next) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* localStorage indisponible : l'état reste en mémoire uniquement. */
    }
  }

  const [stored, setStored] = useState(readStored)
  const [autoSet, setAutoSet] = useState(() => new Set(autoOpenIds))

  // Les groupes à rouvrir automatiquement peuvent changer (favoris ajoutés).
  useEffect(() => {
    setAutoSet((prev) => {
      const next = new Set(prev)
      let changed = false
      for (const id of autoOpenIds) {
        if (!next.has(id)) {
          next.add(id)
          changed = true
        }
      }
      return changed ? next : prev
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoKey])

  const openMap = useMemo(() => {
    const base = stored ? { ...stored } : {}
    if (!stored && defaultOpenId) base[defaultOpenId] = true
    for (const id of autoSet) {
      if (groupKey.split('|').includes(id)) base[id] = true
    }
    return base
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored, autoSet, groupKey, defaultOpenId])

  const toggleGroup = (id) => {
    setStored((prev) => {
      const next = { ...(prev || {}), [id]: !openMap[id] }
      writeStored(next)
      return next
    })
  }
  const openAll = () => {
    const next = {}
    for (const id of groupIds) next[id] = true
    writeStored(next)
    setStored(next)
    setAutoSet(new Set())
  }
  const closeAll = () => {
    const next = {}
    for (const id of groupIds) next[id] = false
    writeStored(next)
    setStored(next)
    setAutoSet(new Set())
  }

  return { openMap, toggleGroup, openAll, closeAll }
}

export default function CollapsibleSection({
  id,
  title,
  icon = null,
  count = null,
  badge = null,
  preview = [],
  open = false,
  onToggle,
  actions = null,
  children,
}) {
  const innerRef = useRef(null)
  // Hauteur animée : mesurée une fois que le contenu est rendu.
  const [height, setHeight] = useState(open ? 'auto' : '0px')
  const firstRender = useRef(true)

  useEffect(() => {
    // Au premier rendu, on fige la hauteur pour éviter une animation au chargement.
    if (firstRender.current) {
      firstRender.current = false
      setHeight(open && innerRef.current ? `${innerRef.current.scrollHeight}px` : '0px')
      return undefined
    }
    setHeight(open && innerRef.current ? `${innerRef.current.scrollHeight}px` : '0px')
    return undefined
  }, [open, children])

  const contentId = `${id}-contenu`

  return (
    <section id={id} className="collapsible scroll-mt-24 rounded-card border border-line bg-surface">
      {/* Toute la ligne d'en-tête est cliquable (bouton, 44 px min au mobile). */}
      <div className="flex items-stretch gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={contentId}
          className="collapsible-toggle flex min-h-[44px] min-w-0 flex-1 items-center gap-[10px] px-[12px] py-[10px] text-left md:px-[16px]"
        >
          <ChevronDown
            size={17}
            aria-hidden="true"
            className={`shrink-0 text-muted transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
          />
          {icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">{icon}</span>}
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-[8px]">
              <span className="break-words font-title text-sm font-semibold text-text sm:text-base">{title}</span>
              {badge}
            </span>
            {/* Aperçu quand le groupe est replié : 1 à 2 titres, une ligne, gris. */}
            {!open && preview.length > 0 && (
              <span className="mt-0.5 block truncate text-xs text-muted">
                {preview.slice(0, 2).join(' · ')}
              </span>
            )}
          </span>
          {/* Le compteur reste visible même replié. */}
          {count !== null && (
            <span className="shrink-0 rounded-pill bg-surface-3 px-2 py-0.5 text-xs font-bold text-text-soft" aria-label={`${count} éléments`}>
              {count}
            </span>
          )}
        </button>
        {actions && <div className="flex shrink-0 items-center pr-2">{actions}</div>}
      </div>

      {/* Contenu : hidden quand fermé (accessibilité), hauteur animée quand ouvert. */}
      <div
        id={contentId}
        role="region"
        aria-label={typeof title === 'string' ? title : undefined}
        hidden={!open}
        className="collapsible-content overflow-hidden border-t border-line"
        style={{
          // Animation uniquement si le mouvement est autorisé.
          height,
          transition: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'none'
            : 'height 220ms ease',
        }}
        onTransitionEnd={() => {
          // Une fois l'animation finie, on repasse en "auto" pour suivre le contenu.
          if (open) setHeight('auto')
        }}
      >
        <div ref={innerRef} className="p-[12px] md:p-[16px]">
          {children}
        </div>
      </div>
    </section>
  )
}
