/* ==========================================================================
   Admin.jsx — espace administrateur (/admin).
   --------------------------------------------------------------------------
   • Connexion administrateur configurée par l’équipe et mot de passe haché côté serveur.
   • Tableau de bord : statistiques, ressources, filières, équipe, journal,
     comptes et changement de mot de passe.
   • Utilise api.* : bascule automatiquement entre le backend réel (base de
     données) et le mode démo (hors ligne). En mode démo, les modifications ne
     sont pas persistées entre les sessions.
   ========================================================================== */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { api, setCsrfToken } from '../lib/api'
import { useApp } from '../context/AppContext'
import {
  checkFirebaseAdminStatus,
  fetchAdminCloudOverview,
  updateSupportMessageStatus,
} from '../lib/firebase'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { PageLoading } from '../components/LoadingState'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import Select from '../components/ui/Select'

const CATEGORY_LABELS = {
  universites: 'Universités et études supérieures',
  technique: 'Formation technique et professionnelle',
  langues: 'Langues',
  'en-ligne': 'Cours et ressources en ligne',
  bourses: 'Bourses et financement',
  emploi: 'Marché du travail',
}

const EMPTY_RESOURCE = {
  title: '',
  category: 'universites',
  subcategory: '',
  url: '',
  summary: '',
  details: '',
  verifiedAt: new Date().toISOString().slice(0, 10),
  source: '',
  enLigne: false,
  tags: [],
}

export default function Admin() {
  const { firebaseUser } = useApp()
  const [phase, setPhase] = useState('loading') // loading | login | dashboard
  const [user, setUser] = useState(null)
  const [cloudAdmin, setCloudAdmin] = useState(false)
  const [cloudOverview, setCloudOverview] = useState(null)
  const [supportNotes, setSupportNotes] = useState({})
  const [supportBusyId, setSupportBusyId] = useState('')
  const [loginForm, setLoginForm] = useState({ identifier: 'admin', password: '' })
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [resources, setResources] = useState([])
  const [categories, setCategories] = useState([])
  const [filieres, setFilieres] = useState(null)
  const [filieresJson, setFilieresJson] = useState('')
  const [filieresError, setFilieresError] = useState('')
  const [members, setMembers] = useState([])
  const [audit, setAudit] = useState([])
  const [admins, setAdmins] = useState([])
  const [editingResource, setEditingResource] = useState(null)
  const [editingMember, setEditingMember] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null) // { type: 'resource' | 'member', item }
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [savingResource, setSavingResource] = useState(false)
  const [savingFilieres, setSavingFilieres] = useState(false)
  const [savingMember, setSavingMember] = useState(false)
  const [creatingAdmin, setCreatingAdmin] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [toast, setToast] = useState(null) // { message, tone }
  const toastTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const isAdmin = useCallback(() => Boolean(user?.role === 'admin'), [user])

  const checkSession = useCallback(async () => {
    let hasDbAdmin = false
    try {
      const data = await api.get('/auth/me')
      if (data?.user?.role === 'admin') {
        setCsrfToken(data.csrfToken)
        setUser(data.user)
        hasDbAdmin = true
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    }
    const isFbAdmin = await checkFirebaseAdminStatus(firebaseUser).catch(() => false)
    setCloudAdmin(isFbAdmin)
    if (hasDbAdmin || isFbAdmin) {
      setPhase('dashboard')
      return true
    }
    setPhase('login')
    return false
  }, [firebaseUser])

  useEffect(() => {
    checkSession()
  }, [checkSession])

  const loadOverview = useCallback(async () => {
    try {
      const data = await api.get('/admin/stats')
      setStats(data.counts || data)
    } catch {
      setStats(null)
    }
  }, [])

  const loadCloudOverview = useCallback(async () => {
    if (!cloudAdmin || !firebaseUser) {
      setCloudOverview(null)
      return
    }
    try {
      const data = await fetchAdminCloudOverview(firebaseUser)
      setCloudOverview(data)
    } catch {
      setCloudOverview(null)
    }
  }, [cloudAdmin, firebaseUser])

  const loadResources = useCallback(async () => {
    try {
      const data = await api.get('/resources')
      setResources(data.resources || [])
    } catch {
      setResources([])
    }
  }, [])

  const loadCategories = useCallback(async () => {
    try {
      const data = await api.get('/resources/categories')
      setCategories(data.categories || [])
    } catch {
      setCategories([])
    }
  }, [])

  const loadFilieres = useCallback(async () => {
    try {
      const data = await api.get('/filieres')
      setFilieres(data)
      setFilieresJson(JSON.stringify(data, null, 2))
      setFilieresError('')
    } catch {
      setFilieres(null)
      setFilieresJson('')
    }
  }, [])

  const loadMembers = useCallback(async () => {
    try {
      const data = await api.get('/team')
      setMembers(data.members || [])
    } catch {
      setMembers([])
    }
  }, [])

  const loadAudit = useCallback(async () => {
    try {
      const data = await api.get('/admin/audit')
      setAudit(data.audit || [])
    } catch {
      setAudit([])
    }
  }, [])

  const loadAdmins = useCallback(async () => {
    try {
      const data = await api.get('/admin/users')
      setAdmins(data.admins || [])
    } catch {
      setAdmins([])
    }
  }, [])

  useEffect(() => {
    if (phase !== 'dashboard') return
    loadResources()
    loadCategories()
    loadFilieres()
    loadMembers()
    if (user?.role === 'admin') {
      loadOverview()
      loadAudit()
      loadAdmins()
    }
    if (cloudAdmin) {
      loadCloudOverview()
    }
  }, [phase, user?.role, cloudAdmin, loadOverview, loadCloudOverview, loadResources, loadCategories, loadFilieres, loadMembers, loadAudit, loadAdmins])

  async function doLogin(event) {
    event.preventDefault()
    setLoginLoading(true)
    setLoginError('')
    try {
      const data = await api.post('/auth/login', {
        identifier: loginForm.identifier,
        password: loginForm.password,
      })
      if (data?.user?.role === 'admin') {
        setCsrfToken(data.csrfToken)
        setUser(data.user)
        setPhase('dashboard')
      } else {
        setLoginError('Ce compte n’a pas les droits administrateur.')
      }
    } catch (error) {
      setLoginError(error.message || 'Identifiant ou mot de passe incorrect.')
    } finally {
      setLoginLoading(false)
    }
  }

  async function doLogout() {
    try {
      await api.post('/auth/logout')
    } catch {
      /* ignore */
    }
    setUser(null)
    setLoginError('')
    setPhase(cloudAdmin ? 'dashboard' : 'login')
    setLoginForm({ identifier: 'admin', password: '' })
  }

  /* === Ressources === */
  async function saveResource(event) {
    event.preventDefault()
    if (!editingResource || savingResource) return
    setSavingResource(true)
    const resource = { ...editingResource }
    try {
      if (resource.id) {
        await api.put(`/resources/${resource.id}`, resource)
      } else {
        await api.post('/resources', resource)
      }
      notify('Ressource enregistrée.')
      setEditingResource(null)
      loadResources()
      loadOverview()
    } catch (error) {
      notify(error.message || 'Impossible d’enregistrer.', 'danger')
    } finally {
      setSavingResource(false)
    }
  }

  function requestDeleteResource(resource) {
    setConfirmDelete({ type: 'resource', item: resource })
  }

  /* === Filières (document JSON complet) === */
  async function saveFilieres() {
    if (savingFilieres) return
    setSavingFilieres(true)
    try {
      const parsed = JSON.parse(filieresJson)
      await api.put('/filieres', parsed)
      setFilieres(parsed)
      setFilieresError('')
      notify('Filières enregistrées.')
      loadOverview()
    } catch (error) {
      const msg = error.message || 'JSON invalide.'
      setFilieresError(msg)
      notify(msg, 'danger')
    } finally {
      setSavingFilieres(false)
    }
  }

  /* === Équipe === */
  async function saveMember(event) {
    event.preventDefault()
    if (!editingMember || savingMember) return
    setSavingMember(true)
    const member = { ...editingMember }
    try {
      if (member.id) {
        await api.put('/team', member)
      } else {
        await api.post('/team', member)
      }
      notify('Membre enregistré.')
      setEditingMember(null)
      loadMembers()
      loadOverview()
    } catch (error) {
      notify(error.message || 'Impossible d’enregistrer.', 'danger')
    } finally {
      setSavingMember(false)
    }
  }

  function requestDeleteMember(member) {
    setConfirmDelete({ type: 'member', item: member })
  }

  async function executeConfirmedDelete() {
    if (!confirmDelete?.item || deleteBusy) return
    setDeleteBusy(true)
    try {
      if (confirmDelete.type === 'resource') {
        await api.delete(`/resources/${confirmDelete.item.id}`)
        notify('Ressource supprimée.')
        loadResources()
        loadOverview()
      } else {
        await api.delete(`/team?id=${encodeURIComponent(confirmDelete.item.id)}`)
        notify('Membre retiré.')
        loadMembers()
        loadOverview()
      }
      setConfirmDelete(null)
    } catch (error) {
      notify(error.message || 'Suppression impossible.', 'danger')
    } finally {
      setDeleteBusy(false)
    }
  }

  /* === Comptes admin === */
  const [newAdmin, setNewAdmin] = useState({ username: '', password: '', firstName: '', email: '' })
  async function createAdmin(event) {
    event.preventDefault()
    if (creatingAdmin) return
    setCreatingAdmin(true)
    try {
      await api.post('/admin/users', newAdmin)
      notify('Compte admin créé.')
      setNewAdmin({ username: '', password: '', firstName: '', email: '' })
      loadAdmins()
    } catch (error) {
      notify(error.message || 'Création impossible.', 'danger')
    } finally {
      setCreatingAdmin(false)
    }
  }

  /* === Support Cloud (Firestore) === */
  async function handleSupportUpdate(item, nextStatus) {
    if (supportBusyId) return
    setSupportBusyId(item.id)
    try {
      const note = supportNotes[item.id] ?? item.adminNote ?? ''
      await updateSupportMessageStatus(item.id, nextStatus, note)
      setCloudOverview((prev) =>
        prev
          ? {
              ...prev,
              supportMessages: prev.supportMessages.map((msg) =>
                msg.id === item.id
                  ? { ...msg, status: nextStatus, adminNote: note, updatedAt: new Date().toISOString() }
                  : msg,
              ),
            }
          : prev,
      )
      notify(nextStatus === 'resolved' ? 'Message marqué comme traité.' : 'Message réouvert.')
    } catch (error) {
      notify(error.message || 'Impossible de mettre à jour ce ticket.', 'danger')
    } finally {
      setSupportBusyId('')
    }
  }

  /* === Mot de passe === */
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' })
  async function changePassword(event) {
    event.preventDefault()
    if (changingPassword) return
    setChangingPassword(true)
    try {
      const data = await api.post('/auth/change-password', pwdForm)
      if (data?.csrfToken) setCsrfToken(data.csrfToken)
      notify('Mot de passe modifié.')
      setPwdForm({ currentPassword: '', newPassword: '' })
    } catch (error) {
      notify(error.message || 'Impossible de changer le mot de passe.', 'danger')
    } finally {
      setChangingPassword(false)
    }
  }

  const seriesList = useMemo(() => {
    if (!filieres) return []
    return [
      ...(filieres.series_generales || []).map((s) => ({ ...s, type: 'generale' })),
      ...(filieres.series_technologiques || []).map((s) => ({ ...s, type: 'technologique' })),
    ]
  }, [filieres])

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen flex-col bg-bg">
        <SiteHeader subtitle="Espace administrateur" />
        <main className="flex flex-1 items-center justify-center">
          <PageLoading label="Chargement de l’espace administrateur…" />
        </main>
        <SiteFooter />
      </div>
    )
  }

  if (phase === 'login') {
    return (
      <div className="flex min-h-screen flex-col bg-bg">
        <SiteHeader subtitle="Espace administrateur" />
        <main className="flex flex-1 items-center justify-center px-[16px] py-8 sm:py-10">
          <div className="w-full max-w-sm animate-fade-up">
            <div className="card overflow-hidden shadow-lift">
              <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary-strong to-accent" aria-hidden="true" />
              <div className="p-[16px] sm:p-6">
                <div className="flex items-center gap-2 text-primary">
                  <ShieldCheck size={20} className="shrink-0" aria-hidden="true" />
                  <h1 className="font-title text-xl font-bold text-text sm:text-2xl">Espace administrateur</h1>
                </div>
                <p className="mt-1.5 text-sm text-muted">
                  Connexion réservée à l’équipe. Le mot de passe est haché et vérifié côté serveur.
                </p>
                <form onSubmit={doLogin} className="mt-5 space-y-[12px]">
                  <label className="block">
                    <span className="label">Identifiant</span>
                    <input
                      className="input"
                      value={loginForm.identifier}
                      onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                      autoComplete="username"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="label">Mot de passe</span>
                    <div className="relative">
                      <input
                        className="input !pr-12"
                        type={showPassword ? 'text' : 'password'}
                        value={loginForm.password}
                        onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1 top-1/2 flex h-[42px] w-[42px] -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:right-1.5 lg:h-9 lg:w-9"
                        aria-label={showPassword ? 'Masquer' : 'Afficher'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>
                  {loginError && <p className="alert alert-danger" role="alert">{loginError}</p>}
                  <button type="submit" className="btn btn-primary w-full" disabled={loginLoading}>
                    {loginLoading ? 'Connexion…' : 'Se connecter'}
                  </button>
                </form>
                <p className="mt-4 text-center text-xs text-muted">
                  Le compte administrateur est configuré par l’équipe du projet.
                </p>
              </div>
            </div>
            <p className="mt-4 text-center">
              <Link to="/" className="link-primary inline-flex min-h-[40px] items-center text-sm lg:min-h-0">
                ← Retour au site
              </Link>
            </p>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const supportMessages = cloudOverview?.supportMessages || []
  const openSupportCount = supportMessages.filter((msg) => msg.status !== 'resolved').length

  const TABS = [
    { id: 'overview', label: 'Vue d’ensemble', icon: BarChart3 },
    ...(cloudAdmin
      ? [{ id: 'support', label: `Support${openSupportCount > 0 ? ` (${openSupportCount})` : ''}`, icon: MessageSquare }]
      : []),
    ...(isAdmin()
      ? [
          { id: 'resources', label: 'Ressources', icon: BookOpen },
          { id: 'filieres', label: 'Filières', icon: BarChart3 },
          { id: 'team', label: 'Équipe', icon: Users },
          { id: 'audit', label: 'Journal', icon: ShieldCheck },
          { id: 'users', label: 'Comptes', icon: Users },
          { id: 'password', label: 'Mot de passe', icon: KeyRound },
        ]
      : []),
  ]
  const activeTab = TABS.some((item) => item.id === tab) ? tab : 'overview'

  const counts = stats || { resources: resources.length, series: seriesList.length, teamMembers: members.length, students: 0 }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SiteHeader subtitle="Espace administrateur" />

      <main className="page-container flex-1 py-6 md:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-[12px] border-b border-line pb-4">
          <div className="min-w-0">
            <p className="eyebrow">Administration</p>
            <h1 className="mt-1 font-title text-2xl font-bold text-text sm:text-3xl">
              Gestion Edupath AI
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-[8px]">
            <span className="chip max-w-full truncate">
              <ShieldCheck size={14} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{user?.firstName || user?.username || firebaseUser?.email || 'Administrateur'}</span>
            </span>
            {user && (
              <button type="button" onClick={doLogout} className="btn btn-secondary btn-sm">
                <LogOut size={14} aria-hidden="true" /> Déconnexion
              </button>
            )}
          </div>
        </div>

        {toast && (
          <div
            role={toast.tone === 'danger' ? 'alert' : 'status'}
            className={`mb-4 flex items-center gap-[8px] rounded-xl border px-[14px] py-2.5 text-sm ${
              toast.tone === 'danger'
                ? 'border-[var(--color-danger)] bg-danger-soft text-danger'
                : 'border-[var(--color-success)] bg-success-soft text-success'
            }`}
          >
            {toast.tone === 'danger' ? (
              <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Onglets */}
        <div
          role="tablist"
          aria-label="Sections d’administration"
          className="tabs-scroll -mx-[16px] mb-6 px-[16px] pb-1 sm:mx-0 sm:px-0"
        >
          {TABS.map((item) => {
            const Icon = item.icon
            const selected = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setTab(item.id)
                  setLoginError('')
                }}
                className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-[14px] py-[8px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:min-h-[38px] ${
                  selected ? 'bg-primary text-on-primary' : 'bg-surface-2 text-text-soft hover:bg-surface-3'
                }`}
              >
                <Icon size={15} aria-hidden="true" /> {item.label}
              </button>
            )
          })}
        </div>

        {/* === VUE D'ENSEMBLE === */}
        {activeTab === 'overview' && (
          <div className="grid gap-[12px] min-[380px]:grid-cols-2 sm:gap-[16px] lg:grid-cols-3">
            {[
              { label: 'Ressources', value: counts.resources || 0 },
              { label: 'Séries', value: counts.series || 0 },
              { label: 'Membres de l’équipe', value: counts.teamMembers || 0 },
              { label: 'Comptes admin', value: counts.admins || 1 },
              { label: 'Élèves inscrits (Base)', value: counts.students || 0 },
              ...(cloudAdmin
                ? [
                    { label: 'Profils élèves (Cloud)', value: cloudOverview?.cloudStudents ?? 0 },
                    { label: 'Messages support ouverts', value: openSupportCount },
                  ]
                : []),
            ].map((item) => (
              <div key={item.label} className="card p-[16px] sm:p-5">
                <p className="font-title text-2xl font-bold tabular-nums text-text sm:text-3xl">{item.value}</p>
                <p className="mt-1 text-xs text-muted sm:text-sm">{item.label}</p>
              </div>
            ))}
            <div className="card p-[16px] min-[380px]:col-span-2 sm:p-5 lg:col-span-3">
              <p className="text-sm text-muted">
                {isAdmin()
                  ? 'Session base de données active : les modifications de ressources, filières et équipe sont enregistrées sur le serveur.'
                  : cloudAdmin
                    ? 'Connecté via compte administrateur Firebase (support et suivi cloud actifs). Connecte aussi le compte serveur ci-dessous pour modifier le catalogue.'
                    : 'Mode démo : les modifications sont enregistrées localement, pas de façon persistante.'}
              </p>
              {cloudAdmin && !isAdmin() && (
                <form onSubmit={doLogin} className="mt-4 grid gap-[12px] border-t border-line pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <label className="block">
                    <span className="label">Identifiant serveur</span>
                    <input
                      className="input"
                      value={loginForm.identifier}
                      onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                      autoComplete="username"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="label">Mot de passe serveur</span>
                    <input
                      className="input"
                      type="password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={loginLoading}>
                    {loginLoading ? 'Connexion…' : 'Débloquer le catalogue'}
                  </button>
                  {loginError && <p className="alert alert-danger sm:col-span-3" role="alert">{loginError}</p>}
                </form>
              )}
            </div>
          </div>
        )}

        {/* === SUPPORT CLOUD === */}
        {activeTab === 'support' && cloudAdmin && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-[10px]">
              <h2 className="font-title text-xl font-bold text-text sm:text-2xl">
                Messages support ({supportMessages.length})
              </h2>
              <button type="button" onClick={loadCloudOverview} className="btn btn-secondary btn-sm">
                Actualiser
              </button>
            </div>
            <div className="space-y-[12px]">
              {supportMessages.map((item) => {
                const noteValue = supportNotes[item.id] ?? item.adminNote ?? ''
                const isResolved = item.status === 'resolved'
                return (
                  <div key={item.id} className="card p-[16px] sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-[8px]">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-title text-base font-semibold text-text">{item.subject}</p>
                        <p className="text-xs text-muted">
                          {item.senderName || 'Élève'} ·{' '}
                          {item.createdAt ? new Date(item.createdAt).toLocaleString('fr-HT') : ''}
                        </p>
                      </div>
                      <span className={`chip shrink-0 ${isResolved ? 'text-success' : 'text-primary'}`}>
                        {isResolved ? 'Traité' : 'Ouvert'}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-soft">{item.message}</p>
                    <div className="mt-3 flex flex-col gap-[8px] sm:flex-row sm:items-center">
                      <input
                        className="input flex-1"
                        value={noteValue}
                        onChange={(e) => setSupportNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="Note ou réponse pour l’élève (facultatif)…"
                        maxLength={500}
                      />
                      <button
                        type="button"
                        disabled={supportBusyId === item.id}
                        onClick={() => handleSupportUpdate(item, isResolved ? 'open' : 'resolved')}
                        className={`btn btn-sm w-full sm:w-auto ${isResolved ? 'btn-secondary' : 'btn-primary'}`}
                      >
                        {supportBusyId === item.id
                          ? 'Enregistrement…'
                          : isResolved
                            ? 'Réouvrir'
                            : 'Marquer traité'}
                      </button>
                    </div>
                  </div>
                )
              })}
              {supportMessages.length === 0 && (
                <EmptyState
                  icon={MessageSquare}
                  title="Aucun message reçu pour le moment"
                  description="Les demandes envoyées depuis la page Aide apparaîtront ici."
                />
              )}
            </div>
          </div>
        )}

        {/* === RESSOURCES === */}
        {activeTab === 'resources' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-[10px]">
              <h2 className="font-title text-xl font-bold text-text sm:text-2xl">Ressources ({resources.length})</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingResource({ ...EMPTY_RESOURCE })}>
                <Plus size={15} /> Ajouter
              </button>
            </div>

            {editingResource && (
              <form onSubmit={saveResource} className="card mb-5 space-y-[12px] p-[16px] sm:p-5">
                <div className="flex items-center justify-between gap-[8px]">
                  <h3 className="font-title text-base font-semibold text-text sm:text-lg">
                    {editingResource.id ? 'Modifier la ressource' : 'Nouvelle ressource'}
                  </h3>
                  <button type="button" disabled={savingResource} className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:h-9 lg:w-9" onClick={() => setEditingResource(null)} aria-label="Fermer">
                    <X size={18} />
                  </button>
                </div>
                <div className="grid gap-[12px] sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="label">Titre</span>
                    <input
                      className="input"
                      value={editingResource.title}
                      onChange={(e) => setEditingResource({ ...editingResource, title: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <span className="label">Catégorie</span>
                    <Select
                      className="w-full"
                      value={editingResource.category}
                      onChange={(value) => setEditingResource({ ...editingResource, category: value })}
                      options={(categories.length ? categories : Object.keys(CATEGORY_LABELS).map((id) => ({ id, label: CATEGORY_LABELS[id] }))).map(
                        (cat) => ({ value: cat.id, label: cat.label }),
                      )}
                    />
                  </label>
                  <label>
                    <span className="label">Sous-catégorie</span>
                    <input
                      className="input"
                      value={editingResource.subcategory || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, subcategory: e.target.value })}
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="label">URL</span>
                    <input
                      className="input"
                      value={editingResource.url || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, url: e.target.value })}
                      placeholder="https://…"
                    />
                  </label>
                  <label>
                    <span className="label">Résumé</span>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={editingResource.summary || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, summary: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className="label">Détails</span>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={editingResource.details || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, details: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className="label">Date de vérification</span>
                    <input
                      type="date"
                      className="input"
                      value={editingResource.verifiedAt || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, verifiedAt: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className="label">Source</span>
                    <input
                      className="input"
                      value={editingResource.source || ''}
                      onChange={(e) => setEditingResource({ ...editingResource, source: e.target.value })}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap justify-end gap-[8px]">
                  <button type="button" disabled={savingResource} className="btn btn-ghost" onClick={() => setEditingResource(null)}>
                    Annuler
                  </button>
                  <button type="submit" disabled={savingResource} className="btn btn-primary">
                    {savingResource ? 'Enregistrement…' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-[8px]">
              {resources.map((resource) => (
                <div key={resource.id} className="card flex items-start justify-between gap-[10px] p-[14px]">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-title text-sm font-semibold text-text sm:text-base">{resource.title}</p>
                    <p className="mt-0.5 text-xs text-muted sm:text-sm">
                      {CATEGORY_LABELS[resource.category] || resource.category} · vérifiée le {resource.verifiedAt}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-text-soft hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:h-9 lg:w-9"
                      onClick={() => setEditingResource({ ...resource })}
                      aria-label="Modifier"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-text-soft hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 lg:h-9 lg:w-9"
                      onClick={() => requestDeleteResource(resource)}
                      aria-label="Supprimer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
              {resources.length === 0 && (
                <EmptyState
                  icon={BookOpen}
                  title="Aucune ressource"
                  description="Ajoute une ressource vérifiée pour l’afficher dans le catalogue."
                />
              )}
            </div>
          </div>
        )}

        {/* === FILIÈRES === */}
        {activeTab === 'filieres' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-[10px]">
              <h2 className="font-title text-xl font-bold text-text sm:text-2xl">Filières ({seriesList.length} séries)</h2>
            </div>
            <div className="mb-4 grid gap-[10px] sm:grid-cols-2">
              {seriesList.map((serie) => (
                <div key={serie.id} className="card p-[14px]">
                  <p className="font-title text-sm font-semibold text-text sm:text-base">
                    <span className="text-primary">{serie.sigle}</span> — {serie.nom}
                  </p>
                  <p className="mt-1 text-xs text-muted sm:text-sm">{serie.phrase}</p>
                </div>
              ))}
            </div>
            <div className="card p-[16px] sm:p-5">
              <p className="text-sm text-muted">
                Édition avancée : modifiez le document JSON complet (séries, organisation, guide, sources). Le JSON est validé avant enregistrement.
              </p>
              <textarea
                className="mt-3 h-72 w-full max-w-full rounded-xl border border-line bg-surface-2 p-[14px] font-mono text-sm text-text outline-none focus:border-primary sm:h-80"
                value={filieresJson}
                onChange={(e) => setFilieresJson(e.target.value)}
                spellCheck={false}
              />
              {filieresError && <p className="alert alert-danger mt-2" role="alert">{filieresError}</p>}
              <button type="button" disabled={savingFilieres} className="btn btn-primary mt-3 w-full sm:w-auto" onClick={saveFilieres}>
                {savingFilieres ? 'Enregistrement…' : 'Enregistrer les filières'}
              </button>
            </div>
          </div>
        )}

        {/* === ÉQUIPE === */}
        {activeTab === 'team' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-[10px]">
              <h2 className="font-title text-xl font-bold text-text sm:text-2xl">Équipe ({members.length})</h2>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setEditingMember({ id: '', name: '', role: '', university: '', photoUrl: '', bio: '', sortOrder: 0 })}
              >
                <Plus size={15} /> Ajouter
              </button>
            </div>

            {editingMember && (
              <form onSubmit={saveMember} className="card mb-5 space-y-[12px] p-[16px] sm:p-5">
                <div className="flex items-center justify-between gap-[8px]">
                  <h3 className="font-title text-base font-semibold text-text sm:text-lg">
                    {editingMember.id ? 'Modifier le membre' : 'Nouveau membre'}
                  </h3>
                  <button type="button" disabled={savingMember} className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:h-9 lg:w-9" onClick={() => setEditingMember(null)} aria-label="Fermer">
                    <X size={18} />
                  </button>
                </div>
                <div className="grid gap-[12px] sm:grid-cols-2">
                  <label>
                    <span className="label">Nom complet</span>
                    <input
                      className="input"
                      value={editingMember.name}
                      onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <span className="label">Rôle</span>
                    <input
                      className="input"
                      value={editingMember.role}
                      onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                      placeholder="Ex. Développeur frontend"
                    />
                  </label>
                  <label>
                    <span className="label">Université</span>
                    <input
                      className="input"
                      value={editingMember.university || ''}
                      onChange={(e) => setEditingMember({ ...editingMember, university: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className="label">Photo (URL, ex. /assets/team/…)</span>
                    <input
                      className="input"
                      value={editingMember.photoUrl || ''}
                      onChange={(e) => setEditingMember({ ...editingMember, photoUrl: e.target.value })}
                      placeholder="/assets/team/nom.jpg"
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="label">Bio (une ligne)</span>
                    <input
                      className="input"
                      value={editingMember.bio || ''}
                      onChange={(e) => setEditingMember({ ...editingMember, bio: e.target.value })}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap justify-end gap-[8px]">
                  <button type="button" disabled={savingMember} className="btn btn-ghost" onClick={() => setEditingMember(null)}>Annuler</button>
                  <button type="submit" disabled={savingMember} className="btn btn-primary">
                    {savingMember ? 'Enregistrement…' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-[8px]">
              {members.map((member) => (
                <div key={member.id} className="card flex items-start justify-between gap-[10px] p-[14px]">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-title text-sm font-semibold text-text sm:text-base">{member.name}</p>
                    <p className="mt-0.5 text-xs text-muted sm:text-sm">
                      {member.role}
                      {member.university ? ` · ${member.university}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-text-soft hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:h-9 lg:w-9"
                      onClick={() => setEditingMember(member)}
                      aria-label="Modifier"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-text-soft hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 lg:h-9 lg:w-9"
                      onClick={() => requestDeleteMember(member)}
                      aria-label="Supprimer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
              {members.length === 0 && (
                <EmptyState
                  icon={Users}
                  title="Aucun membre pour l’instant"
                  description="Ajoutez les noms, rôles et photos de l’équipe. (En mode démo, cette liste n’est pas persistée.)"
                />
              )}
            </div>
          </div>
        )}

        {/* === JOURNAL === */}
        {activeTab === 'audit' && (
          <div>
            <h2 className="mb-4 font-title text-xl font-bold text-text sm:text-2xl">Journal d’activité</h2>
            <div className="space-y-[8px]">
              {audit.map((entry) => (
                <div key={entry.id} className="card flex flex-col gap-[6px] p-[14px] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-text sm:text-base">{entry.action}</p>
                    <p className="break-words text-xs text-muted sm:text-sm">
                      {entry.entityType}
                      {entry.entityId ? ` · ${entry.entityId}` : ''} · {entry.actor}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted tabular-nums">
                    {entry.createdAt ? new Date(entry.createdAt).toLocaleString('fr-HT') : ''}
                  </span>
                </div>
              ))}
              {audit.length === 0 && (
                <EmptyState
                  icon={ShieldCheck}
                  title="Aucune action enregistrée"
                  description="Les opérations effectuées dans l’administration apparaîtront ici."
                />
              )}
            </div>
          </div>
        )}

        {/* === COMPTES === */}
        {activeTab === 'users' && (
          <div>
            <h2 className="mb-4 font-title text-xl font-bold text-text sm:text-2xl">Comptes administrateurs</h2>
            <form onSubmit={createAdmin} className="card mb-5 grid gap-[12px] p-[16px] sm:grid-cols-2 sm:p-5">
              <label className="block">
                <span className="label">Pseudo</span>
                <input
                  className="input"
                  placeholder="Ex. admin2"
                  value={newAdmin.username}
                  onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                  required
                />
              </label>
              <label className="block">
                <span className="label">Mot de passe (8 caractères min.)</span>
                <input
                  className="input"
                  placeholder="••••••••"
                  type="password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  required
                />
              </label>
              <label className="block">
                <span className="label">Prénom</span>
                <input
                  className="input"
                  placeholder="Ex. Marie"
                  value={newAdmin.firstName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, firstName: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="label">Email (facultatif)</span>
                <input
                  className="input"
                  placeholder="nom@edupath.ht"
                  type="email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" disabled={creatingAdmin} className="btn btn-primary w-full sm:w-auto">
                  {creatingAdmin ? 'Création…' : 'Créer le compte'}
                </button>
              </div>
            </form>

            <div className="space-y-[8px]">
              {admins.map((admin) => (
                <div key={admin.id} className="card flex flex-wrap items-center justify-between gap-[10px] p-[14px]">
                  <div className="min-w-0">
                    <p className="break-words font-title text-sm font-semibold text-text sm:text-base">{admin.firstName}</p>
                    <p className="break-all text-xs text-muted sm:text-sm">{admin.username}</p>
                  </div>
                  <span className="chip shrink-0">{admin.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === MOT DE PASSE === */}
        {activeTab === 'password' && (
          <div className="max-w-md">
            <h2 className="mb-4 font-title text-xl font-bold text-text sm:text-2xl">Changer le mot de passe</h2>
            <form onSubmit={changePassword} className="card space-y-[12px] p-[16px] sm:p-5">
              <label className="block">
                <span className="label">Mot de passe actuel</span>
                <input
                  type="password"
                  className="input"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  required
                />
              </label>
              <label className="block">
                <span className="label">Nouveau mot de passe (8 caractères min.)</span>
                <input
                  type="password"
                  className="input"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  required
                />
              </label>
              <button type="submit" disabled={changingPassword} className="btn btn-primary w-full sm:w-auto">
                {changingPassword ? 'Mise à jour…' : 'Mettre à jour'}
              </button>
            </form>
          </div>
        )}
      </main>

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => !deleteBusy && setConfirmDelete(null)}
        title={confirmDelete?.type === 'resource' ? 'Supprimer cette ressource ?' : 'Retirer ce membre ?'}
        description={
          confirmDelete?.type === 'resource'
            ? `Supprimer « ${confirmDelete?.item?.title || ''} » ?`
            : `Retirer « ${confirmDelete?.item?.name || ''} » de l’équipe ?`
        }
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(null)} disabled={deleteBusy}>
              Annuler
            </button>
            <button type="button" className="btn btn-danger" onClick={executeConfirmedDelete} disabled={deleteBusy}>
              {deleteBusy ? 'Suppression…' : 'Confirmer'}
            </button>
          </>
        }
      />

      <SiteFooter />
    </div>
  )
}
