import { Fragment, useId, useState } from 'react'
import { fr } from '../i18n/fr'

export default function ExpandableItems({
  items = [],
  maxVisible = 3,
  renderItem = (item) => <span className="chip" key={item}>{item}</span>,
  className = 'flex flex-wrap gap-2',
}) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()
  const visibleItems = expanded ? items : items.slice(0, maxVisible)
  const remaining = items.length - maxVisible

  return (
    <>
      <div id={contentId} className={className}>
        {visibleItems.map((item, index) => (
          <Fragment key={`${String(item)}-${index}`}>
            {renderItem(item, index)}
          </Fragment>
        ))}
        {items.length > maxVisible && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls={contentId}
            className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-base font-semibold text-primary hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {expanded ? fr.common.readLess : fr.common.compactMore.replace('{n}', String(remaining))}
          </button>
        )}
      </div>
    </>
  )
}
