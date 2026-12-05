/**
 * [TSA:FICHIER] WhyPanel.tsx
 * RÔLE      : Bouton et panneau dépliable « Pourquoi cette réponse ? » affichant outils appelés, réglages actifs, sources et refus.
 * MODIFIER SI : « je veux ajouter des détails dans l'explication de transparence » → éditer WhyPanel ci-dessous.
 * DÉPEND DE : react, lucide-react, ./useAgent.ts
 */
import { useState } from 'react'
import { ChevronDown, ChevronUp, FileSearch, HelpCircle, ShieldAlert } from 'lucide-react'
import { type AgentMetaPayload, type AgentSourceItem } from './useAgent.ts'

interface WhyPanelProps {
  meta?: AgentMetaPayload
  sources?: AgentSourceItem[]
}

// [TSA:UI] Panneau de transparence pédagogique sous chaque réponse de TS-Agent 01.
export default function WhyPanel({ meta, sources = [] }: WhyPanelProps) {
  const [open, setOpen] = useState(false)

  if (!meta && sources.length === 0) return null

  const outils = meta?.outilsAppeles || []
  const reglages = meta?.reglagesActifs

  return (
    <div className="mt-[8px]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[8px] border border-line bg-surface-2 px-[12px] py-[6px] text-[12px] font-semibold text-text-soft transition-colors hover:border-primary hover:text-primary lg:min-h-0 lg:px-[10px] lg:py-[4px]"
      >
        <HelpCircle size={12} aria-hidden="true" />
        <span>Pourquoi cette réponse ?</span>
        {open ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
      </button>

      {open && (
        <div className="mt-[8px] space-y-[8px] break-words rounded-[12px] border border-line bg-surface-2/80 p-[12px] text-[12px] leading-relaxed text-text-soft">
          {meta?.refus && (
            <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1.5 font-medium text-[var(--color-warning)]">
              <ShieldAlert size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Réponse de prudence : aucune source suffisamment fiable n’a été trouvée (réglage «{' '}
                {reglages?.fiabilite.siPasDeSource === 'refuser' ? 'Refuser' : 'Dire incertitude'} »).
              </span>
            </p>
          )}

          {meta?.modeLocal && (
            <p className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-text-soft">
              Mode local vérifié actif : réponse construite directement à partir d’EduMaps et TS-o1 sur disque (sans modèle LLM distant).
            </p>
          )}

          <div>
            <p className="font-bold text-text">Outils interrogés :</p>
            <p className="text-muted">
              {outils.length > 0 ? outils.join(' · ') : 'Aucun outil appelé (réponse conversationnelle).'}
            </p>
          </div>

          {reglages && (
            <div>
              <p className="font-bold text-text">Réglages appliqués :</p>
              <p className="text-muted">
                Mode <strong>{reglages.ton.mode}</strong> · Modèle{' '}
                <strong>{reglages.limites.modele}</strong> · Langue{' '}
                <strong>{reglages.ton.langue === 'kr' ? 'Kreyòl' : 'Français'}</strong> · Départ{' '}
                <strong>{reglages.contraintesEleve.villeDepart}</strong>
                {reglages.contraintesEleve.distanceMaxKm ? ` (≤ ${reglages.contraintesEleve.distanceMaxKm} km)` : ''}
                {reglages.contraintesEleve.budgetMax !== null
                  ? ` · Budget ≤ ${reglages.contraintesEleve.budgetMax} HTG`
                  : ''}
                {reglages.fiabilite.etablissementsVerifiesSeulement ? ' · Confirmés uniquement' : ''}
              </p>
            </div>
          )}

          <div>
            <p className="flex items-center gap-1 font-bold text-text">
              <FileSearch size={12} className="shrink-0 text-primary" aria-hidden="true" /> Sources ({sources.length}) :
            </p>
            {sources.length === 0 ? (
              <p className="text-muted">Aucune source documentaire ou fiche EduMaps retenue.</p>
            ) : (
              <ul className="mt-1 space-y-1">
                {sources.map((src, idx) => (
                  <li key={`${src.id || src.chemin || src.titre}-${idx}`} className="break-words text-muted">
                    <span className="font-semibold text-text">{src.titre}</span>{' '}
                    <span className="break-all font-mono text-[11px]">({src.chemin || src.id})</span>
                    {src.dateVerification ? ` — vérifié le ${src.dateVerification}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
