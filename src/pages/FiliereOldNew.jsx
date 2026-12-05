/* Tableau comparatif ancien / Nouveau Secondaire, avec une mise en évidence
   au survol et au toucher. MODIFIER ICI : lignes dans filieres.ancien_vs_nouveau. */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeftRight, History, Info, ShieldCheck } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import DisclaimerBanner from '../components/DisclaimerBanner'
import Badge from '../components/Badge'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'

export default function FiliereOldNew() {
  const { filieresData } = useApp()
  const [active, setActive] = useState(null)
  const rows = filieresData.ancien_vs_nouveau.lignes

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.oldNew.eyebrow}
        title={fr.filieres.oldNew.title}
        copy={fr.filieres.oldNew.copy}
        actions={<Badge tone="accent" icon="info">{fr.filieres.oldNew.transitionTitle}</Badge>}
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      {/* Cartes empilées sur mobile */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((row) => (
          <div key={row.aspect} className="card overflow-hidden">
            <div className="border-b border-line bg-surface-2 px-[16px] py-[10px]">
              <p className="font-title text-sm font-semibold text-text sm:text-base">{row.aspect}</p>
            </div>
            <div className="grid grid-cols-1 divide-y divide-line min-[420px]:grid-cols-2 min-[420px]:divide-x min-[420px]:divide-y-0">
              <div className="p-[12px] sm:p-[16px]">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.oldNew.tableOld}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{row.ancien}</p>
              </div>
              <div className="p-[12px] sm:p-[16px]">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">{fr.filieres.oldNew.tableNew}</p>
                <p className="mt-1 text-sm leading-relaxed text-text-soft">{row.nouveau}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tableau bureau */}
      <section className="hidden overflow-hidden rounded-card border border-line bg-surface shadow-soft md:block">
        <div className="grid grid-cols-[0.75fr_1fr_1fr] border-b border-line bg-surface-2 text-xs font-bold uppercase tracking-wider text-muted md:text-xs">
          <div className="px-3 py-3 md:px-5 md:py-4">{fr.filieres.oldNew.tableAspect}</div>
          <div className="border-l border-line px-3 py-3 md:px-5 md:py-4">{fr.filieres.oldNew.tableOld}</div>
          <div className="border-l border-line px-3 py-3 text-primary md:px-5 md:py-4">{fr.filieres.oldNew.tableNew}</div>
        </div>
        <div>
          {rows.map((row, index) => (
            <div
              key={row.aspect}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onClick={() => setActive(active === index ? null : index)}
              className={`grid cursor-pointer grid-cols-[0.75fr_1fr_1fr] border-b border-line transition-colors last:border-b-0 ${
                active === index ? 'bg-primary-soft' : index % 2 === 0 ? 'bg-surface' : 'bg-surface-2/60'
              }`}
              role="group"
              aria-label={`${row.aspect} : ancien ${row.ancien}, nouveau ${row.nouveau}`}
            >
              <div className="px-3 py-4 md:px-5">
                <span className="font-title text-sm font-semibold leading-snug text-text md:text-sm">{row.aspect}</span>
              </div>
              <div className="border-l border-line px-3 py-4 md:px-5">
                <p className="text-sm leading-relaxed text-muted">{row.ancien}</p>
              </div>
              <div className="border-l border-line px-3 py-4 md:px-5">
                <p className={`text-sm leading-relaxed ${active === index ? 'text-text' : 'text-text-soft'}`}>{row.nouveau}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <p className="mt-2 text-right text-xs text-muted sm:text-sm">{fr.filieres.oldNew.hint}</p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-card border border-[var(--color-warning)] bg-warning-soft p-[16px] sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-[var(--color-warning)]">
              <ArrowLeftRight size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-title text-lg font-semibold text-[var(--color-warning)] sm:text-xl">{fr.filieres.oldNew.transitionTitle}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-warning)]">{filieresData.ancien_vs_nouveau.note}</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-warning)]">{fr.filieres.oldNew.transitionCopy}</p>
              <Link to="/filieres/sources" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 lg:!min-h-[38px]">{fr.filieres.oldNew.transitionCta} <ArrowRight size={13} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <section className="card p-[16px] sm:p-5">
          <div className="flex items-center gap-2">
            <History size={16} className="text-primary" aria-hidden="true" />
            <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.oldNew.whyTitle}</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {fr.filieres.oldNew.whyCopy}
          </p>
          <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-surface-2 p-2.5 text-xs leading-relaxed text-muted">
            <ShieldCheck size={12} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            {fr.filieres.oldNew.whyNote}
          </div>
          <div className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
            <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
            {fr.filieres.sources.note}
          </div>
        </section>
      </div>
    </div>
  )
}
