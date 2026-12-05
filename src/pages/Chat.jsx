/**
 * [TSA:FICHIER] Chat.jsx
 * RÔLE      : Page dédiée /chat en plein espace de travail : intègre l'interface conversationnelle TS-Agent 01 et transmet les paramètres URL (?q=, ?langue=).
 * MODIFIER SI : « je veux changer le comportement d'arrivée par URL sur /chat » → éditer Chat ci-dessous.
 * DÉPEND DE : react, react-router-dom, ../components/chat/ChatPanel
 */
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ChatPanel from '../components/chat/ChatPanel'

export default function Chat() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [pendingPrompt, setPendingPrompt] = useState(null)

  useEffect(() => {
    const incomingQ = searchParams.get('q')
    if (incomingQ && incomingQ.trim()) {
      setPendingPrompt({
        id: `url-${Date.now()}`,
        text: incomingQ.trim(),
        langue: searchParams.get('langue') || null,
        forceNewThread: true,
      })
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const handleHandledPrompt = useCallback(() => {
    setPendingPrompt(null)
  }, [])

  return (
    <section className="h-full w-full overflow-hidden bg-bg" aria-label="Espace de discussion TS-Agent 01">
      <ChatPanel
        variant="page"
        externalPrompt={pendingPrompt}
        onExternalPromptHandled={handleHandledPrompt}
      />
    </section>
  )
}
