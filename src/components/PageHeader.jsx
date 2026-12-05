/* En-tête commun des pages : fil d’Ariane, surtitre, titre, texte et actions. */
import Breadcrumbs from './Breadcrumbs'

export default function PageHeader({
  eyebrow,
  title,
  copy,
  actions,
  children,
  breadcrumbs,
  hideBreadcrumbs = false,
  compact = false,
}) {
  return (
    <header className={`relative ${compact ? 'mb-5' : 'mb-7 md:mb-9'} animate-fade-up`}>
      <div className="relative z-10 max-w-3xl">
        {!hideBreadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        {eyebrow && (
          <div className="eyebrow mb-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            {eyebrow}
          </div>
        )}
        <h1 className="break-words font-title text-2xl font-bold leading-[1.12] tracking-[-0.03em] text-text min-[380px]:text-3xl sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {copy && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{copy}</p>}
        {children}
        {actions && <div className="mt-5 flex flex-wrap items-center gap-[10px]">{actions}</div>}
      </div>
      <div
        className="pointer-events-none absolute right-0 -top-16 h-52 w-52 rounded-full bg-primary-soft opacity-60 blur-3xl md:-right-12"
        aria-hidden="true"
      />
    </header>
  )
}
