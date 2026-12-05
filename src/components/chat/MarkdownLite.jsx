/* ==========================================================================
   MarkdownLite — rendu Markdown minimal, sans dépendance externe.
   --------------------------------------------------------------------------
   • Titres (##), gras, italique, code inline, listes, citations, séparateurs.
   • Liens cliquables UNIQUEMENT http(s) — jamais de javascript: ou data:.
   • Chaque section (titre) devient un bloc repliable (<details>) avec numéro
     et icône Lucide : pratique pour les 7 sections de l'agent.
   ========================================================================== */
import { Fragment, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

const SAFE_LINK = /^https?:\/\//i

/* Découpe une ligne en morceaux : liens, gras, italique, code. */
const INLINE_PATTERN = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g

function renderInline(text, keyPrefix, onOpenUrl = null) {
  const parts = String(text || '').split(INLINE_PATTERN)
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (!part) return null
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-sm text-text [overflow-wrap:anywhere]">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key} className="font-semibold text-text">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const [, label, href] = link
      if (!SAFE_LINK.test(href)) return <span key={key}>{label}</span>
      if (onOpenUrl) {
        return (
          <button
            key={key}
            type="button"
            onClick={() => onOpenUrl(href, label)}
            className="inline text-left font-medium text-primary underline decoration-primary/40 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-primary"
          >
            {label}
          </button>
        )
      }
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline decoration-primary/40 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-primary"
        >
          {label}
        </a>
      )
    }
    return <Fragment key={key}>{part}</Fragment>
  })
}

/* Regroupe les lignes en blocs : listes, citations, paragraphes. */
function renderBlocks(lines, keyPrefix, textSizeClass = 'text-base', onOpenUrl = null) {
  const blocks = []
  let paragraph = []
  let list = null

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    blocks.push(
      <p key={`${keyPrefix}-p-${blocks.length}`} className={`${textSizeClass} break-words leading-relaxed text-text-soft`}>
        {renderInline(paragraph.join(' '), `${keyPrefix}-p-${blocks.length}`, onOpenUrl)}
      </p>,
    )
    paragraph = []
  }
  const flushList = () => {
    if (!list) return
    const Tag = list.ordered ? 'ol' : 'ul'
    blocks.push(
      <Tag
        key={`${keyPrefix}-l-${blocks.length}`}
        className={`my-[6px] space-y-[4px] pl-5 ${textSizeClass} leading-relaxed text-text-soft ${list.ordered ? 'list-decimal' : 'list-disc'}`}
      >
        {list.items.map((item, index) => (
          <li key={`${keyPrefix}-li-${index}`}>{renderInline(item, `${keyPrefix}-li-${index}`, onOpenUrl)}</li>
        ))}
      </Tag>,
    )
    list = null
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushParagraph()
      flushList()
      blocks.push(<hr key={`${keyPrefix}-hr-${blocks.length}`} className="my-2 border-line" />)
      continue
    }
    if (trimmed.startsWith('> ')) {
      flushParagraph()
      flushList()
      blocks.push(
        <blockquote
          key={`${keyPrefix}-q-${blocks.length}`}
          className={`my-2 rounded-r-lg border-l-2 border-primary bg-primary-soft px-3 py-2 ${textSizeClass} leading-relaxed text-text-soft`}
        >
          {renderInline(trimmed.slice(2), `${keyPrefix}-q-${blocks.length}`, onOpenUrl)}
        </blockquote>,
      )
      continue
    }
    const ordered = trimmed.match(/^\d+[.)]\s+(.*)$/)
    const bullet = trimmed.match(/^[-*+]\s+(.*)$/)
    if (ordered || bullet) {
      flushParagraph()
      const isOrdered = Boolean(ordered)
      if (!list || list.ordered !== isOrdered) {
        flushList()
        list = { ordered: isOrdered, items: [] }
      }
      list.items.push(ordered ? ordered[1] : bullet[1])
      continue
    }
    paragraph.push(trimmed)
  }
  flushParagraph()
  flushList()
  return blocks
}

/* Titre de section : « ## 1. Résumé du profil » ou « **1. Résumé du profil** ». */
function sectionTitle(line) {
  const trimmed = line.trim()
  const heading = trimmed.match(/^#{1,4}\s+(.+)$/)
  if (heading) return heading[1].replace(/^\d+[.)]\s*/, '').replace(/[*_`]/g, '').trim()
  const bold = trimmed.match(/^\*\*(.+)\*\*$/)
  if (bold && /^\d+[.)]\s+/.test(bold[1])) return bold[1].replace(/^\d+[.)]\s*/, '').replace(/[*_`]/g, '').trim()
  return null
}

/* Bloc repliable : `open` n'est appliqué qu'une fois, pour ne pas refermer
   une section que l'élève a ouverte pendant le streaming. */
function Section({ open, number, title, children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (open && ref.current && !ref.current.open) ref.current.open = true
  }, [open])
  return (
    <details ref={ref} className="group rounded-[12px] border border-line bg-surface-2/60 transition-colors open:bg-surface">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-[10px] px-[12px] py-[8px] font-title text-[13.5px] font-semibold text-text transition-colors hover:text-primary lg:min-h-[38px] [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-[8px]">
          <span className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] bg-primary-soft text-[11px] font-bold text-primary tabular-nums">
            {number}
          </span>
          <span className="break-words">{title}</span>
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="min-w-0 border-t border-line px-[12px] pb-[10px] pt-[8px]">{children}</div>
    </details>
  )
}

export function splitSections(text) {
  const lines = String(text || '').split(/\r?\n/)
  const sections = []
  let current = { title: null, lines: [] }
  for (const line of lines) {
    const title = sectionTitle(line)
    if (title) {
      if (current.title || current.lines.some((item) => item.trim())) sections.push(current)
      current = { title, lines: [] }
    } else {
      current.lines.push(line)
    }
  }
  if (current.title || current.lines.some((item) => item.trim())) sections.push(current)
  return sections
}

export default function MarkdownLite({ text, collapsible = true, className = '', size = 'base', onOpenUrl = null }) {
  const textSizeClass = size === 'sm' ? 'text-[14px]' : 'text-base'
  const sections = splitSections(text)
  const hasSections = sections.some((section) => section.title)
  if (!hasSections) {
    return <div className={`space-y-[8px] ${className}`}>{renderBlocks(String(text || '').split(/\r?\n/), 'md', textSizeClass, onOpenUrl)}</div>
  }

  // Sur mobile, on laisse ouvertes la première section et la dernière
  // (Sources vérifiables) ; les autres sont repliées pour raccourcir la lecture.
  const compact = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches
  let sectionOrder = 0

  return (
    <div className={`space-y-[8px] ${className}`}>
      {sections.map((section, index) => {
        if (!section.title) {
          return <div key={`intro-${index}`} className="space-y-[8px]">{renderBlocks(section.lines, `intro-${index}`, textSizeClass, onOpenUrl)}</div>
        }
        sectionOrder += 1
        const currentNumber = sectionOrder
        const content = <div className="space-y-[8px]">{renderBlocks(section.lines, `s-${index}`, textSizeClass, onOpenUrl)}</div>
        if (!collapsible) {
          return (
            <section key={`sec-${index}`} className="rounded-[12px] border border-line bg-surface">
              <h4 className="text-[14px] md:text-[15px] flex items-center gap-[8px] border-b border-line px-[12px] py-[8px] font-title font-semibold text-text">
                <span className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] bg-primary-soft text-[11px] font-bold text-primary tabular-nums">
                  {currentNumber}
                </span>
                <span>{section.title}</span>
              </h4>
              <div className="px-[12px] py-[10px]">{content}</div>
            </section>
          )
        }
        const open = !compact || index === 0 || index === sections.length - 1
        return (
          <Section key={`sec-${index}`} open={open} number={currentNumber} title={section.title}>
            {content}
          </Section>
        )
      })}
    </div>
  )
}
