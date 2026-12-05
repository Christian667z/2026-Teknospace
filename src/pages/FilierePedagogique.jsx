/* Filière pédagogique : statut non stabilisé, sans sigle inventé.
   MODIFIER ICI : ne transformez pas cette filière en cinquième série. */
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Info, MessageCircle, TriangleAlert } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'

export default function FilierePedagogique() {
  const { filieresData } = useApp()
  const rawData = filieresData.filiere_pedagogique || {
    statut_label: '',
    description: '',
    ce_que_nous_savons: [],
    a_ne_pas_faire: [],
    source: '',
  }
  const data = {
    ...rawData,
    statut_label: rawData.statut_label || fr.filieres.series.pedagogique.status,
  }

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.series.pedagogique.eyebrow}
        title={fr.filieres.series.pedagogique.title}
        copy={fr.filieres.series.pedagogique.copy}
        actions={<Badge tone="warning" icon="info">{fr.filieres.series.pedagogique.status}</Badge>}
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <section className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-[16px] py-[14px] sm:px-5 sm:py-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
                <Info size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.series.pedagogique.infoTitle}</h2>
                <p className="text-sm text-muted">{data.statut_label}</p>
              </div>
            </div>
            <div className="p-[16px] sm:p-5">
              <ExpandableText text={fr.filieres.series.pedagogique.infoCopy} className="text-sm leading-relaxed text-muted" />
              {data.description && <ExpandableText text={data.description} className="mt-3 text-sm leading-relaxed text-text-soft" />}
              <div className="mt-5">
                <ExpandableItems
                  items={data.ce_que_nous_savons}
                  className="grid gap-2 sm:grid-cols-2"
                  renderItem={(item) => (
                    <span className="flex items-start gap-2 rounded-xl bg-surface-2 p-[12px] text-sm leading-relaxed text-text-soft">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /> {item}
                    </span>
                  )}
                />
              </div>
            </div>
          </section>

          <section className="rounded-card border border-[var(--color-warning)] bg-warning-soft p-[16px] sm:p-5">
            <div className="flex items-start gap-3">
              <TriangleAlert size={20} className="mt-0.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
              <div>
                <h2 className="font-title text-lg font-semibold text-[var(--color-warning)] sm:text-xl">{fr.filieres.series.pedagogique.doNotTitle}</h2>
                <ExpandableItems
                  items={data.a_ne_pas_faire}
                  className="mt-2 space-y-1.5"
                  renderItem={(item) => (
                    <span className="flex items-start gap-2 rounded-lg p-2 text-sm leading-relaxed text-[var(--color-warning)]">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-current" aria-hidden="true" /> {item}
                    </span>
                  )}
                />
                <ExpandableText text={fr.filieres.series.pedagogique.warning} className="mt-3 border-t border-[var(--color-warning)] pt-3 text-sm font-medium leading-relaxed text-[var(--color-warning)]" />
              </div>
            </div>
          </section>

          <div className="flex flex-wrap gap-2">
            <Link to="/chat" className="btn btn-primary !min-h-[44px]"><MessageCircle size={16} aria-hidden="true" /> {fr.filieres.series.pedagogique.cta}</Link>
            <Link to="/filieres/choisir" className="btn btn-secondary !min-h-[44px]"><ArrowLeft size={16} aria-hidden="true" /> {fr.filieres.series.pedagogique.back}</Link>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card p-[16px] sm:p-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-info-soft font-title text-lg font-bold text-info">?</span>
            <h2 className="mt-3 font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.series.pedagogique.noSigleTitle}</h2>
            <ExpandableText text={fr.filieres.series.pedagogique.noSigleCopy} className="mt-1 text-sm leading-relaxed text-muted" />
            <div className="mt-3 rounded-lg bg-surface-2 p-[12px] text-xs leading-relaxed text-muted sm:text-sm">
              <BookOpen size={13} className="mr-1 inline" aria-hidden="true" /> {data.source}
            </div>
          </section>

          <section className="card p-[16px] sm:p-5">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.series.pedagogique.differenceTitle}</h2>
            <div className="mt-2 space-y-2">
              <ExpandableText text={fr.filieres.series.pedagogique.differenceCopy1} className="text-sm leading-relaxed text-muted" />
              <ExpandableText text={fr.filieres.series.pedagogique.differenceCopy2} className="text-sm leading-relaxed text-muted" />
            </div>
            <Link to="/filieres/choisir" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 w-full justify-between">
              {fr.filieres.overview.cardChoose} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>

          <Link to="/filieres/sources" className="flex min-h-[44px] items-center justify-between rounded-card border border-line bg-surface p-[16px] text-sm font-semibold text-primary">
            {fr.filieres.sources.title} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  )
}
