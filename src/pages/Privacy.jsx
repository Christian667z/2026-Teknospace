/* Politique de confidentialité et contrôle des données du compte.
   L’export est produit par le serveur ; les fichiers personnels n’y sont pas inclus. */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, CheckCircle2, Clock3, Database, Download, FileText, LockKeyhole, MessageCircle, RotateCcw, ShieldCheck, Trash2, UserRound, XCircle } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import Modal from '../components/Modal'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { downloadFile, exportAllData, loadValue } from '../lib/storage'
import { listDemoDocuments } from '../lib/demoDocuments'
import { getDistanceUnit, getEduMapsCompare, getEduMapsFavorites, getRecentSearches } from '../lib/edumaps/storage'
import {
  loadAssessmentFromFirestore,
  loadJourneyPreferencesFromFirestore,
  loadMySupportMessagesFromFirestore,
  loadUserProfileFromFirestore,
} from '../lib/firebase'

function readAgentLocalData() {
  const entries = {}
  try {
    for (let idx = 0; idx < window.localStorage.length; idx += 1) {
      const key = window.localStorage.key(idx)
      if (key && key.startsWith('ts-agent-01.')) {
        try {
          entries[key] = JSON.parse(window.localStorage.getItem(key) || 'null')
        } catch {
          entries[key] = window.localStorage.getItem(key)
        }
      }
    }
  } catch {
    /* ignore */
  }
  return entries
}

export default function Privacy() {
  const { user, firebaseUser, addToast, eraseLocalPreferences, deleteAllUserData } = useApp()
  const [confirmMode, setConfirmMode] = useState('') // '' | 'local' | 'all'
  const [busy, setBusy] = useState(false)

  const handleExport = async () => {
    try {
      const [serverAccount, documentsMetadata, cloudTuple] = await Promise.all([
        api.get('/auth/export').catch(() => null),
        listDemoDocuments().catch(() => []),
        firebaseUser?.emailVerified
          ? Promise.all([
              loadUserProfileFromFirestore(firebaseUser).catch(() => null),
              loadJourneyPreferencesFromFirestore(firebaseUser).catch(() => null),
              loadAssessmentFromFirestore(firebaseUser).catch(() => null),
              loadMySupportMessagesFromFirestore(firebaseUser).catch(() => []),
            ])
          : Promise.resolve([null, null, null, []]),
      ])
      const payload = {
        app: 'Edupath AI',
        exportedAt: new Date().toISOString(),
        account: user ? { id: user.id, email: user.email || '', firstName: user.firstName || '', role: user.role } : null,
        serverAccount,
        localPreferences: exportAllData(),
        assessment: loadValue(`assessment:${user?.id || 'demo-student'}`, null),
        edumaps: {
          favorites: getEduMapsFavorites(),
          compare: getEduMapsCompare(),
          recentSearches: getRecentSearches(),
          unit: getDistanceUnit(),
        },
        helpMessages: loadValue('help-messages', []),
        chatAgent: readAgentLocalData(),
        documentsMetadata,
        cloudFirestore: firebaseUser?.emailVerified
          ? {
              profile: cloudTuple[0],
              journey: cloudTuple[1],
              assessment: cloudTuple[2],
              supportMessages: cloudTuple[3],
            }
          : null,
      }
      downloadFile(`edupath-ai-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2))
      addToast(fr.profile.exportSuccess)
    } catch (error) {
      addToast(error.message, 'danger')
    }
  }

  const handleConfirmAction = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (confirmMode === 'local') {
        eraseLocalPreferences()
        addToast('Préférences locales effacées.')
      } else if (confirmMode === 'all') {
        const res = await deleteAllUserData()
        if (firebaseUser && !res?.cloudDeleted) {
          addToast('Données locales supprimées, mais certaines données cloud n’ont pas pu être supprimées. Reconnecte-toi et réessaie.', 'danger')
        } else if (firebaseUser && !res?.authDeleted) {
          addToast('Données locales et cloud supprimées. Reconnecte-toi si tu veux aussi supprimer l’authentification.', 'info')
        } else {
          addToast(fr.profile.deleted)
        }
      }
      setConfirmMode('')
    } catch (error) {
      addToast(error.message || 'Suppression impossible pour le moment.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-container py-6 md:py-9">
      <PageHeader
        eyebrow={fr.privacy.eyebrow}
        title={fr.privacy.title}
        copy={fr.privacy.copy}
        actions={
          <>
            <Badge tone="success" icon="verified">{fr.privacy.serverBadge}</Badge>
            <Link to="/profil" className="btn btn-ghost">{fr.privacy.back}</Link>
          </>
        }
      />

      <div className="grid gap-[20px] lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-[16px]">
          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex items-start gap-3">
              <span className="icon-box"><Database size={20} aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.privacy.serverTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.serverCopy}</p>
              </div>
            </div>
          </section>

          <div className="grid gap-[16px] md:grid-cols-2">
            <section className="card p-[16px] sm:p-5">
              <div className="flex items-center gap-2">
                <UserRound size={17} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.privacy.collectedTitle}</h2>
              </div>
              <ul className="mt-3 space-y-2">
                {fr.privacy.collected.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-text-soft">
                    <CheckCircle2 size={13} className="mt-1 shrink-0 text-success" aria-hidden="true" /> {item}
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-[16px] sm:p-5">
              <div className="flex items-center gap-2">
                <FileText size={17} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.privacy.documentsTitle}</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.documentsCopy}</p>
            </section>
          </div>

          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex items-center gap-2">
              <MessageCircle size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.privacy.assistantTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.assistantCopy}</p>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft p-[12px] text-xs leading-relaxed text-[var(--color-warning)]">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{fr.privacy.assistantServerCopy}
            </div>

            {/* Détail du fournisseur d'IA (brouillon à vérifier avant publication). */}
            <div className="mt-4 rounded-xl border border-line bg-surface-2 p-[12px]">
              <p className="flex items-center gap-2 text-sm font-semibold text-text">
                <Bot size={15} className="shrink-0 text-primary" aria-hidden="true" /> {fr.privacy.providerTitle}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-text-soft">
                <span className="font-semibold text-text">{fr.privacy.providerLabel} :</span> {fr.privacy.providerValue}
              </p>
            </div>

            <div className="mt-3 grid gap-[12px] md:grid-cols-2">
              <div className="rounded-xl border border-line p-[12px]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{fr.privacy.sentTitle}</h3>
                <ul className="mt-2 space-y-1.5">
                  {fr.privacy.sent.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-sm leading-relaxed text-text-soft">
                      <CheckCircle2 size={12} className="mt-1 shrink-0 text-success" aria-hidden="true" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-line p-[12px]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{fr.privacy.notSentTitle}</h3>
                <ul className="mt-2 space-y-1.5">
                  {fr.privacy.notSent.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-sm leading-relaxed text-text-soft">
                      <XCircle size={12} className="mt-1 shrink-0 text-danger" aria-hidden="true" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-3 space-y-[12px]">
              <div className="rounded-xl border border-line p-[12px]">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
                  <Clock3 size={13} className="shrink-0 text-[var(--color-warning)]" aria-hidden="true" /> {fr.privacy.retentionTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{fr.privacy.retentionCopy}</p>
              </div>
              <div className="rounded-xl border border-line p-[12px]">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
                  <UserRound size={13} className="shrink-0 text-primary" aria-hidden="true" /> {fr.privacy.minorsTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{fr.privacy.minorsCopy}</p>
              </div>
              <div className="rounded-xl border border-line p-[12px]">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
                  <Database size={13} className="shrink-0 text-primary" aria-hidden="true" /> {fr.privacy.localHistoryTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{fr.privacy.localHistoryCopy}</p>
              </div>
            </div>
          </section>

          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex items-center gap-2">
              <LockKeyhole size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.privacy.controlTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.controlCopy}</p>
          </section>
        </div>

        <aside className="space-y-[16px]">
          <section className="card overflow-hidden">
            <div className="bg-primary-soft px-[16px] py-[14px] sm:px-5 sm:py-4">
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.privacy.controlTitle}</h2>
            </div>
            <div className="space-y-[8px] p-[16px] sm:p-5">
              <Link to="/profil" className="btn btn-secondary btn-sm w-full justify-start"><UserRound size={14} className="shrink-0" aria-hidden="true" /> {fr.privacy.modify}</Link>
              <Link to="/mes-documents" className="btn btn-secondary btn-sm w-full justify-start"><FileText size={14} className="shrink-0" aria-hidden="true" /> {fr.documents.title}</Link>
              <button type="button" onClick={handleExport} className="btn btn-secondary btn-sm w-full justify-start"><Download size={14} className="shrink-0" aria-hidden="true" /> {fr.privacy.export}</button>
              <button type="button" onClick={() => setConfirmMode('local')} className="btn btn-ghost btn-sm w-full justify-start"><RotateCcw size={14} className="shrink-0" aria-hidden="true" /> {fr.privacy.deleteLocalCta}</button>
              <button type="button" onClick={() => setConfirmMode('all')} className="btn btn-danger btn-sm w-full justify-start"><Trash2 size={14} className="shrink-0" aria-hidden="true" /> {fr.privacy.delete}</button>
            </div>
          </section>
          <DisclaimerBanner tone="warning"><strong>{fr.privacy.consent}</strong></DisclaimerBanner>
          <section className="card p-[16px] sm:p-5">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.privacy.contactTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.contactCopy}</p>
            <Link to="/aide" className="btn btn-primary btn-sm mt-3 w-full justify-between">{fr.privacy.contactCta} <ArrowRight size={14} className="shrink-0" aria-hidden="true" /></Link>
          </section>
        </aside>
      </div>

      <Modal
        open={Boolean(confirmMode)}
        onClose={() => !busy && setConfirmMode('')}
        title={confirmMode === 'local' ? fr.privacy.deleteLocalTitle : fr.profile.deleteConfirmTitle}
        description={confirmMode === 'local' ? fr.privacy.deleteLocalCopy : fr.profile.deleteConfirmCopy}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmMode('')} disabled={busy}>
              {fr.common.cancel}
            </button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmAction} disabled={busy}>
              {busy ? fr.common.loading : confirmMode === 'local' ? fr.privacy.deleteLocalCta : fr.profile.deleteConfirm}
            </button>
          </>
        }
      />
    </div>
  )
}
