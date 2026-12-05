/* État vide soigné, avec une action claire. */
import { Inbox } from 'lucide-react'

export default function EmptyState({ icon: Icon = Inbox, title, copy, action, className = '' }) {
  return (
    <div className={`card animate-fade-up flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
      <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h3 className="font-title text-base font-semibold text-text sm:text-lg">{title}</h3>
      {copy && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{copy}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
