/* « Mes documents » : relevés, diplômes et certificats personnels.
   Les fichiers ne sont accessibles qu’au propriétaire connecté.
   L’admin et l’agent de chat n’y ont aucun accès. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Download,
  FileCheck2,
  FileText,
  Info,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Select from '../components/ui/Select'
import DisclaimerBanner from '../components/DisclaimerBanner'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { PageLoading } from '../components/LoadingState'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { toDateLabel } from '../lib/search'

function formatBytes(bytes) {
  if (!bytes) return '—'
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export default function MyDocuments() {
  const { authLoading, addToast } = useApp()
  const [documents, setDocuments] = useState([])
  const [consentAt, setConsentAt] = useState(null)
  const [limits, setLimits] = useState({ maxBytes: 5 * 1024 * 1024, maxDocuments: 20 })
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('releve')
  const [displayName, setDisplayName] = useState('')
  const [file, setFile] = useState(null)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const fileRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await api.get('/documents')
      setDocuments(data.documents || [])
      setConsentAt(data.consentAt || null)
      setLimits((prev) => data.limits || prev)
      if (data.consentAt) setConsent(true)
    } catch (apiError) {
      setLoadError(apiError.message || 'Impossible de charger tes documents.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authLoading) load()
  }, [authLoading, load])

  const handleUpload = async (event) => {
    event.preventDefault()
    setError('')
    if (!file) {
      setError(fr.documents.chooseFileError)
      return
    }
    if (!consent) {
      setError(fr.documents.consentError)
      return
    }
    if (file.size > limits.maxBytes) {
      setError(fr.documents.tooLarge)
      return
    }
    const validMime = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)
    const validExt = !file.type && /\.(pdf|jpe?g|png)$/i.test(file.name || '')
    if (!validMime && !validExt) {
      setError(fr.documents.badType)
      return
    }
    setBusy(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)
    formData.append('displayName', displayName || file.name)
    formData.append('consent', 'true')
    try {
      await api.upload('/documents', formData)
      addToast(fr.documents.uploaded)
      setFile(null)
      setDisplayName('')
      if (fileRef.current) fileRef.current.value = ''
      await load()
    } catch (apiError) {
      setError(apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const download = async (doc) => {
    try {
      const blob = await api.download(`/documents/${doc.id}/file`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = doc.displayName
      window.document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (apiError) {
      addToast(apiError.message, 'danger')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(`/documents/${deleteTarget.id}`)
      addToast(fr.documents.deleted, 'info')
      setDeleteTarget(null)
      await load()
    } catch (apiError) {
      addToast(apiError.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const confirmDeleteAll = async () => {
    setBusy(true)
    try {
      const data = await api.delete('/documents')
      addToast(fr.documents.allDeleted.replace('{count}', data.deleted || 0), 'info')
      setDeleteAllOpen(false)
      await load()
    } catch (apiError) {
      addToast(apiError.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (authLoading || loading) return <PageLoading label={fr.common.loading} />

  const types = [
    { id: 'releve', label: fr.documents.types.releve },
    { id: 'diplome', label: fr.documents.types.diplome },
    { id: 'certificat', label: fr.documents.types.certificat },
    { id: 'bulletin', label: fr.documents.types.bulletin },
    { id: 'autre', label: fr.documents.types.autre },
  ]

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader eyebrow={fr.documents.eyebrow} title={fr.documents.title} copy={fr.documents.copy} actions={<><Badge tone="success" icon="verified">{fr.documents.privateBadge}</Badge><Link to="/profil" className="btn btn-ghost">{fr.nav.profile}</Link></>} />

      <DisclaimerBanner tone="warning" className="mb-5">{fr.documents.demoWarning}</DisclaimerBanner>

      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="card p-[16px] sm:p-5">
          <div className="flex items-center gap-2"><Upload size={17} className="shrink-0 text-primary" aria-hidden="true" /><h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.documents.addTitle}</h2></div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.documents.addCopy}</p>

          {!consentAt && (
            <div className="mt-3 rounded-xl border border-[var(--color-primary-muted)] bg-primary-soft p-[12px] text-xs leading-relaxed text-text-soft">
              <p className="flex items-center gap-1.5 font-semibold"><Info size={13} className="shrink-0 text-primary" aria-hidden="true" /> {fr.documents.consentTitle}</p>
              <p className="mt-1">{fr.documents.consentCopy}</p>
            </div>
          )}

          <form onSubmit={handleUpload} className="mt-4 space-y-3">
            <div>
              <label htmlFor="doc-type" className="label">{fr.documents.typeLabel}</label>
              <Select
                id="doc-type"
                value={type}
                onChange={setType}
                options={types.map((item) => ({ value: item.id, label: item.label }))}
              />
            </div>
            <div>
              <label htmlFor="doc-name" className="label">{fr.documents.displayName}</label>
              <input id="doc-name" className="input" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder={fr.documents.displayNamePlaceholder} />
            </div>
            <div>
              <label htmlFor="doc-file" className="label">{fr.documents.fileLabel}</label>
              <input id="doc-file" ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] || null)} className="input min-h-[44px] max-w-full overflow-hidden !py-2 !text-base sm:!text-sm" />
              <p className="mt-1 text-xs text-muted sm:text-sm">{fr.documents.fileHint.replace('{max}', formatBytes(limits.maxBytes))}</p>
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl bg-surface-2 p-[12px] text-xs leading-relaxed text-text-soft">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
              <span>{fr.documents.consentCheckbox}</span>
            </label>
            {error && <div className="alert alert-danger font-medium" role="alert">{error}</div>}
            <button type="submit" className="btn btn-primary min-h-[44px] w-full" disabled={busy || documents.length >= limits.maxDocuments}><Upload size={15} aria-hidden="true" /> {busy ? fr.documents.uploading : fr.documents.upload}</button>
            <p className="text-xs text-muted sm:text-sm">{fr.documents.quota.replace('{count}', documents.length).replace('{max}', limits.maxDocuments)}</p>
          </form>

          <div className="mt-4 rounded-xl bg-surface-2 p-[12px] text-xs leading-relaxed text-muted">
            <p className="flex items-start gap-1.5"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{fr.documents.demoNotice}</p>
            <p className="mt-2 flex items-start gap-1.5"><AlertTriangle size={13} className="mt-0.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />{fr.documents.aiNote}</p>
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <div><h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.documents.myTitle}</h2><p className="text-sm text-muted">{fr.documents.myCopy}</p></div>
            {documents.length > 0 && <button type="button" onClick={() => setDeleteAllOpen(true)} className="btn btn-ghost btn-sm !min-h-[44px] !text-danger"><Trash2 size={13} aria-hidden="true" /> {fr.documents.deleteAll}</button>}
          </div>

          {loadError ? (
            <div className="mt-3 rounded-xl border border-[var(--color-danger)] bg-danger-soft p-[16px] text-sm text-danger" role="alert">
              <p className="font-medium">{loadError}</p>
              <button type="button" onClick={load} className="btn btn-secondary btn-sm mt-3">
                Réessayer
              </button>
            </div>
          ) : documents.length === 0 ? (
            <div className="mt-3"><EmptyState icon={FileCheck2} title={fr.documents.emptyTitle} copy={fr.documents.emptyCopy} /></div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {documents.map((document) => (
                <article key={document.id} className="card p-[16px]">
                  <div className="flex flex-wrap items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><FileText size={18} aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-title text-sm font-semibold text-text sm:text-base">{document.displayName}</p>
                      <p className="mt-0.5 text-xs text-muted sm:text-sm">{fr.documents.types[document.type] || document.type} · {formatBytes(document.size)} · {toDateLabel(document.createdAt)}</p>
                    </div>
                    <Badge tone="success" icon="verified">{fr.documents.privateBadge}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-[8px]">
                    <button type="button" onClick={() => download(document)} className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]"><Download size={13} aria-hidden="true" /> {fr.documents.download}</button>
                    <button type="button" onClick={() => setDeleteTarget(document)} className="btn btn-ghost btn-sm !min-h-[44px] !text-danger lg:!min-h-[38px]"><Trash2 size={13} aria-hidden="true" /> {fr.documents.deleteOne}</button>
                  </div>
                </article>
              ))}
            </div>
          )}

        </section>
      </div>

      <Modal open={Boolean(deleteTarget)} onClose={() => !busy && setDeleteTarget(null)} title={fr.documents.deleteTitle} description={fr.documents.deleteCopy} size="sm" footer={<><button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)} disabled={busy}>{fr.common.cancel}</button><button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? fr.common.loading : fr.common.delete}</button></>}>
        {deleteTarget && <p className="rounded-lg bg-surface-2 p-3 text-sm font-medium text-text">{deleteTarget.displayName}</p>}
      </Modal>
      <Modal open={deleteAllOpen} onClose={() => !busy && setDeleteAllOpen(false)} title={fr.documents.deleteAllTitle} description={fr.documents.deleteAllCopy} size="sm" footer={<><button type="button" className="btn btn-secondary" onClick={() => setDeleteAllOpen(false)} disabled={busy}>{fr.common.cancel}</button><button type="button" className="btn btn-danger" onClick={confirmDeleteAll} disabled={busy}>{busy ? fr.common.loading : fr.common.delete}</button></>}>
        <DisclaimerBanner tone="warning">{fr.documents.deleteAllWarning}</DisclaimerBanner>
      </Modal>
    </div>
  )
}
