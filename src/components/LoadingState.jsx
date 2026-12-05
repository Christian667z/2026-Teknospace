/* États de chargement sobres. Utilisés aussi pendant le chargement paresseux. */
export function PageLoading({ label = 'Chargement de la page…' }) {
  return (
    <div className="page-container animate-fade-in py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton h-5 w-32" />
      <div className="skeleton mt-4 h-10 w-3/4 max-w-lg" />
      <div className="skeleton mt-3 h-4 w-full max-w-xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div key={item} className="card p-5">
            <div className="skeleton h-10 w-10 rounded-xl" />
            <div className="skeleton mt-4 h-4 w-3/4" />
            <div className="skeleton mt-2 h-3 w-full" />
            <div className="skeleton mt-2 h-3 w-4/5" />
            <div className="skeleton mt-5 h-9 w-28" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card p-5">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-4 h-6 w-4/5" />
          <div className="skeleton mt-2 h-3 w-full" />
          <div className="skeleton mt-2 h-3 w-2/3" />
          <div className="skeleton mt-5 h-9 w-32" />
        </div>
      ))}
    </div>
  )
}
