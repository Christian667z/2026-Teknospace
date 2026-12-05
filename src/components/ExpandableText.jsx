import { useId, useState } from 'react'
import { fr } from '../i18n/fr'

export default function ExpandableText({
  text,
  className = 'text-base leading-relaxed text-text-soft',
  clamp = true,
  threshold = 80,
}) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()
  const content = String(text || '')
  const canExpand = content.length > threshold

  return (
    <div className="max-w-[65ch]">
      <p
        id={contentId}
        className={`${className} ${canExpand && clamp && !expanded ? 'line-clamp-2' : ''}`}
        style={{ whiteSpace: 'pre-line' }}
      >
        {content}
      </p>
      {canExpand && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={contentId}
          className="mt-1 inline-flex min-h-[44px] items-center rounded-lg px-2 text-base font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {expanded ? fr.common.readLess : fr.common.readMore}
        </button>
      )}
    </div>
  )
}
