/* ==========================================================================
   Login.jsx — page de connexion et création de compte TeknoSpace (/connexion).
   --------------------------------------------------------------------------
   • Authentification Google (popup sécurisée)
   • Authentification E-mail & Mot de passe (connexion, inscription, mot de passe oublié)
   • Accès rapide hors ligne (sans mot de passe, stockage local)
   • Accès Équipe / Administration (/admin)
   ========================================================================== */
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  WifiOff,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { api, setCsrfToken } from '../lib/api'
import {
  formatFirebaseAuthError,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  syncUserProfileToFirestore,
} from '../lib/firebase'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import Logo from '../components/Logo'

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Synchronisation multi-appareils',
    text: 'Retrouve tes séries favorites, ton questionnaire et ton profil sur téléphone ou ordinateur.',
  },
  {
    icon: WifiOff,
    title: 'Toujours prêt hors ligne',
    text: 'En cas de coupure réseau, tes repères restent enregistrés localement sans perte.',
  },
  {
    icon: ShieldCheck,
    title: 'Contrôle total de tes données',
    text: 'Aucune décision imposée par l’IA : ton parcours reste privé et modifiable à tout moment.',
  },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    user,
    firebaseUser,
    isAuthenticated,
    profile,
    updateProfile,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
    addToast,
  } = useApp()

  const initialTab = location.state?.mode === 'register' ? 'register' : 'signin'
  const [authTab, setAuthTab] = useState(initialTab) // signin | register | forgot | offline | admin
  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [localName, setLocalName] = useState('')
  const [adminId, setAdminId] = useState('admin')
  const [adminPassword, setAdminPassword] = useState('')
  const [showAdminPass, setShowAdminPass] = useState(false)

  const [busyMethod, setBusyMethod] = useState('') // '' | 'google' | 'email' | 'reset' | 'offline' | 'admin' | 'verify'
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (profile?.firstName && profile.firstName !== 'Élève') {
      setLocalName((prev) => prev || profile.firstName)
    }
  }, [profile?.firstName])

  const resetFeedback = () => {
    setError('')
    setNotice('')
  }

  const switchTab = (nextTab) => {
    setAuthTab(nextTab)
    resetFeedback()
  }

  const handleGoogleLogin = async () => {
    resetFeedback()
    setBusyMethod('google')
    try {
      const fbUser = await signInWithGoogle()
      await syncUserProfileToFirestore(fbUser, { firstName: fbUser.displayName || '' }).catch(() => null)
      addToast(`Bienvenue, ${fbUser.displayName || fbUser.email || 'Élève'} !`)
      navigate(location.state?.from || '/tableau-de-bord')
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setBusyMethod('')
    }
  }

  const handleEmailSubmit = async (event) => {
    event.preventDefault()
    resetFeedback()

    const cleanEmail = email.trim()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Entre une adresse e-mail valide.')
      return
    }

    if (authTab === 'forgot') {
      setBusyMethod('reset')
      try {
        await requestPasswordReset(cleanEmail)
        setNotice('Un lien de réinitialisation vient d’être envoyé à ton adresse e-mail.')
      } catch (err) {
        setError(formatFirebaseAuthError(err))
      } finally {
        setBusyMethod('')
      }
      return
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }

    if (authTab === 'register') {
      const cleanName = firstName.trim()
      if (!cleanName) {
        setError('Indique ton prénom pour personnaliser ton espace.')
        return
      }
      setBusyMethod('email')
      try {
        const fbUser = await signUpWithEmail({ email: cleanEmail, password, firstName: cleanName })
        await updateProfile({ firstName: cleanName }).catch(() => {})
        addToast(`Compte créé ! Bienvenue, ${cleanName}.`)
        if (fbUser && !fbUser.emailVerified) {
          setNotice('Compte créé. Un e-mail de vérification a été envoyé pour activer la synchronisation sur tous tes appareils.')
        } else {
          navigate(location.state?.from || '/tableau-de-bord')
        }
      } catch (err) {
        setError(formatFirebaseAuthError(err))
      } finally {
        setBusyMethod('')
      }
      return
    }

    setBusyMethod('email')
    try {
      const fbUser = await signInWithEmail(cleanEmail, password)
      if (fbUser.emailVerified) {
        await syncUserProfileToFirestore(fbUser, {}).catch(() => null)
      }
      addToast(`Content de te revoir, ${fbUser.displayName || cleanEmail.split('@')[0]} !`)
      navigate(location.state?.from || '/tableau-de-bord')
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setBusyMethod('')
    }
  }

  const handleOfflineSubmit = async (event) => {
    event.preventDefault()
    resetFeedback()
    const trimmed = localName.trim()
    if (!trimmed) {
      setError('Indique ton prénom pour continuer en mode local.')
      return
    }
    setBusyMethod('offline')
    try {
      await updateProfile({ firstName: trimmed })
      addToast(`Bienvenue, ${trimmed} !`)
      navigate('/tableau-de-bord')
    } catch (err) {
      setError(err?.message || 'Impossible de préparer ton espace local.')
    } finally {
      setBusyMethod('')
    }
  }

  const handleAdminSubmit = async (event) => {
    event.preventDefault()
    resetFeedback()
    if (!adminId.trim() || !adminPassword) {
      setError('Renseigne ton identifiant et ton mot de passe administrateur.')
      return
    }
    setBusyMethod('admin')
    try {
      const data = await api.post('/auth/login', {
        identifier: adminId.trim(),
        password: adminPassword,
      })
      if (data?.user?.role === 'admin') {
        setCsrfToken(data.csrfToken)
        addToast('Connexion administrateur réussie.')
        navigate('/admin')
      } else {
        setError('Accès réservé aux administrateurs.')
      }
    } catch (err) {
      setError(err?.message || 'Identifiant ou mot de passe incorrect.')
    } finally {
      setBusyMethod('')
    }
  }

  const handleResendVerification = async () => {
    resetFeedback()
    setBusyMethod('verify')
    try {
      await resendVerificationEmail()
      setNotice('E-mail de vérification renvoyé. Pense à vérifier tes spams.')
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setBusyMethod('')
    }
  }

  const handleCheckVerification = async () => {
    resetFeedback()
    setBusyMethod('verify')
    try {
      const verified = await refreshVerificationStatus()
      if (verified) {
        addToast('Adresse e-mail vérifiée ! Synchronisation activée.')
        navigate('/tableau-de-bord')
      } else {
        setNotice('Pas encore vérifiée. Clique sur le lien reçu par e-mail puis réessaie.')
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setBusyMethod('')
    }
  }

  const handleLogout = async () => {
    resetFeedback()
    await logout()
    addToast('Tu es déconnecté(e).', 'info')
  }

  const isBusy = Boolean(busyMethod)

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1 lg:grid lg:grid-cols-[1.04fr_0.96fr]">
        {/* === PANNEAU GAUCHE : UNIVERS TEKNOSPACE === */}
        <aside className="hero-canvas relative flex flex-col justify-between overflow-hidden px-[16px] py-[20px] text-white sm:px-6 md:px-10 md:py-10 lg:px-12 lg:py-12">
          <HeroConstellationCanvas variant="stars" />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_28%_40%,rgba(81,65,223,0.28)_0%,rgba(7,5,28,0.45)_70%)]"
            aria-hidden="true"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-[8px]">
            <Logo inverted showBadge={false} />
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.07] px-[12px] py-[8px] text-sm font-semibold text-white/85 backdrop-blur-sm transition-colors hover:border-white/35 hover:text-accent whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden min-[380px]:inline">Retour à l’accueil</span>
              <span className="min-[380px]:hidden">Accueil</span>
            </Link>
          </div>

          <div className="relative my-[16px] max-w-lg lg:my-auto">
            <p className="animate-fade-up text-xs font-semibold uppercase tracking-[0.15em] text-accent">
              Compte Edupath AI · TeknoSpace · Ayiti AI 2026
            </p>
            <h1 className="text-2xl min-[380px]:text-3xl sm:text-4xl lg:text-5xl animate-fade-up delay-1 mt-3 font-title font-bold leading-[1.08] tracking-[-0.03em] !text-white">
              Reprends ton parcours là où tu l’as laissé.
            </h1>
            <p className="animate-fade-up delay-2 mt-3 lg:mt-4 text-sm sm:text-base leading-relaxed text-white/85">
              Connecte-toi en un clic avec Google ou ton adresse e-mail pour synchroniser tes séries du Nouveau Secondaire, tes pistes et tes notes.
            </p>

            <div className="animate-fade-up delay-3 mt-8 hidden space-y-3.5 lg:block">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md transition-colors hover:border-accent/50"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-sm">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-title text-base font-semibold !text-white">{item.title}</h2>
                      <p className="mt-0.5 text-sm leading-relaxed text-white/80">{item.text}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="relative mt-2 hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75 lg:mt-6 lg:flex">
            <span>100 % gratuit</span>
            <span aria-hidden="true" className="text-accent">·</span>
            <span>Compatible hors ligne</span>
            <span aria-hidden="true" className="text-accent">·</span>
            <span>Données protégées</span>
          </div>
        </aside>

        {/* === PANNEAU DROIT : FORMULAIRE DE CONNEXION === */}
        <main className="flex items-center justify-center px-[16px] py-[20px] sm:px-6 md:py-12 lg:px-10">
          <div className="animate-fade-up w-full max-w-[460px]">
            <div className="card overflow-hidden border border-line bg-surface shadow-lift">
              <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary-strong to-accent" aria-hidden="true" />

              <div className="p-[18px] sm:p-8">
                {isAuthenticated && firebaseUser ? (
                  <div className="space-y-5">
                    <div className="flex items-center gap-3.5">
                      {firebaseUser.photoURL ? (
                        <img
                          src={firebaseUser.photoURL}
                          alt={user?.firstName || 'Profil'}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 rounded-2xl object-cover ring-2 ring-primary/25"
                        />
                      ) : (
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary font-title text-lg font-bold text-on-primary">
                          {(user?.firstName || firebaseUser.email || 'E').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Session active
                        </p>
                        <h2 className="truncate font-title text-xl font-bold text-text sm:text-2xl">
                          {user?.firstName || firebaseUser.displayName || 'Élève'}
                        </h2>
                        <p className="truncate text-sm text-muted">{firebaseUser.email}</p>
                      </div>
                    </div>

                    {firebaseUser.emailVerified ? (
                      <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success-soft p-3.5 text-sm text-success">
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>Ton adresse e-mail est vérifiée. Ton profil et tes séries sont synchronisés.</span>
                      </div>
                    ) : (
                      <div className="space-y-3 rounded-xl border border-accent bg-accent-soft p-4 text-on-accent">
                      <p className="text-sm font-semibold">
                        Vérifie ton adresse e-mail pour activer la sauvegarde cloud
                      </p>
                      <p className="text-sm leading-relaxed">
                        Un lien de confirmation a été envoyé à <strong>{firebaseUser.email}</strong>. Tu peux déjà utiliser l’app localement.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleCheckVerification}
                          disabled={isBusy}
                          className="btn btn-primary btn-sm"
                        >
                          <RefreshCw size={14} aria-hidden="true" />
                          {busyMethod === 'verify' ? 'Vérification...' : 'J’ai vérifié'}
                        </button>
                        <button
                          type="button"
                          onClick={handleResendVerification}
                          disabled={isBusy}
                          className="btn btn-secondary btn-sm"
                        >
                          Renvoyer le lien
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div role="alert" className="alert alert-danger font-medium">
                      {error}
                    </div>
                  )}
                  {notice && (
                    <div role="status" className="alert alert-info font-medium">
                      {notice}
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <Link to="/tableau-de-bord" className="btn btn-primary w-full">
                      Accéder à mon tableau de bord <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="btn btn-secondary w-full"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      Changer de compte / Se déconnecter
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-title text-xl font-bold text-text sm:text-2xl">
                        {authTab === 'register'
                          ? 'Créer ton compte'
                          : authTab === 'forgot'
                            ? 'Mot de passe oublié'
                            : authTab === 'offline'
                              ? 'Accès rapide local'
                              : authTab === 'admin'
                                ? 'Espace Équipe / Admin'
                                : 'Connexion à Edupath AI'}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {authTab === 'register'
                          ? 'Gratuit et sans engagement — en moins d’une minute.'
                          : authTab === 'forgot'
                            ? 'Reçois un lien par e-mail pour choisir un nouveau mot de passe.'
                            : authTab === 'offline'
                              ? 'Sans e-mail ni mot de passe : idéal sur connexion faible.'
                              : authTab === 'admin'
                                ? 'Réservé aux membres de l’équipe éditoriale.'
                                : 'Choisis Google, ton adresse e-mail ou le mode hors ligne.'}
                      </p>
                    </div>
                  </div>

                  {/* Onglets principaux Connexion / Inscription */}
                  {(authTab === 'signin' || authTab === 'register') && (
                    <>
                      <div className="mt-5 grid grid-cols-2 gap-[4px] rounded-xl bg-surface-2 p-[4px]" role="tablist" aria-label="Mode d’authentification">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={authTab === 'signin'}
                          onClick={() => switchTab('signin')}
                          className={`min-h-[44px] rounded-lg px-[8px] py-[8px] text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                            authTab === 'signin'
                              ? 'bg-surface text-primary shadow-sm'
                              : 'text-muted hover:text-text'
                          }`}
                        >
                          Se connecter
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={authTab === 'register'}
                          onClick={() => switchTab('register')}
                          className={`min-h-[44px] rounded-lg px-[8px] py-[8px] text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                            authTab === 'register'
                              ? 'bg-surface text-primary shadow-sm'
                              : 'text-muted hover:text-text'
                          }`}
                        >
                          Créer un compte
                        </button>
                      </div>

                      {/* Bouton Google */}
                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isBusy}
                        className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface px-4 font-title text-sm font-semibold text-text shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-primary hover:bg-surface-2"
                      >
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white font-title text-sm font-extrabold text-primary shadow-sm"
                          aria-hidden="true"
                        >
                          G
                        </span>
                        <span>
                          {busyMethod === 'google' ? 'Ouverture de Google...' : 'Continuer avec Google'}
                        </span>
                      </button>

                      <div className="my-5 flex items-center gap-3">
                        <span className="h-px flex-1 bg-line" aria-hidden="true" />
                        <span className="text-xs font-medium uppercase tracking-wider text-muted">
                          ou avec ton e-mail
                        </span>
                        <span className="h-px flex-1 bg-line" aria-hidden="true" />
                      </div>
                    </>
                  )}

                  {error && (
                    <div role="alert" className="alert alert-danger mt-4 font-medium">
                      {error}
                    </div>
                  )}

                  {notice && (
                    <div role="status" className="alert alert-info mt-4 font-medium">
                      {notice}
                    </div>
                  )}

                  {/* Formulaire E-mail / Inscription / Mot de passe oublié */}
                  {(authTab === 'signin' || authTab === 'register' || authTab === 'forgot') && (
                    <form onSubmit={handleEmailSubmit} className="mt-4 space-y-4" noValidate>
                      {authTab === 'register' && (
                        <div>
                          <label htmlFor="auth-firstname" className="label">
                            Ton prénom
                          </label>
                          <div className="relative">
                            <UserRound
                              size={16}
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                              aria-hidden="true"
                            />
                            <input
                              id="auth-firstname"
                              type="text"
                              value={firstName}
                              onChange={(event) => setFirstName(event.target.value)}
                              placeholder="Ex. Jean-Marc"
                              className="input !pl-10"
                              autoComplete="given-name"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label htmlFor="auth-email" className="label">
                          Adresse e-mail
                        </label>
                        <div className="relative">
                          <Mail
                            size={16}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="prenom@exemple.com"
                            className="input !pl-10"
                            autoComplete="email"
                          />
                        </div>
                      </div>

                      {authTab !== 'forgot' && (
                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label htmlFor="auth-password" className="text-sm font-semibold text-text-soft">
                              Mot de passe
                            </label>
                            {authTab === 'signin' && (
                              <button
                                type="button"
                                onClick={() => switchTab('forgot')}
                                className="text-sm font-semibold text-primary hover:underline"
                              >
                                Mot de passe oublié ?
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <KeyRound
                              size={16}
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                              aria-hidden="true"
                            />
                            <input
                              id="auth-password"
                              type={showPass ? 'text' : 'password'}
                              value={password}
                              onChange={(event) => setPassword(event.target.value)}
                              placeholder={authTab === 'register' ? 'Minimum 6 caractères' : '••••••••'}
                              className="input !pl-10 !pr-12"
                              autoComplete={authTab === 'register' ? 'new-password' : 'current-password'}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPass((v) => !v)}
                              className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                              aria-label={showPass ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                            >
                              {showPass ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                            </button>
                          </div>
                        </div>
                      )}

                      <button type="submit" disabled={isBusy} className="btn btn-primary w-full">
                        {busyMethod === 'email' || busyMethod === 'reset'
                          ? 'Traitement...'
                          : authTab === 'register'
                            ? 'Créer mon compte par e-mail'
                            : authTab === 'forgot'
                              ? 'Envoyer le lien de réinitialisation'
                              : 'Se connecter avec mon e-mail'}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>

                      {authTab === 'forgot' && (
                        <button
                          type="button"
                          onClick={() => switchTab('signin')}
                          className="btn btn-ghost w-full text-sm"
                        >
                          <ArrowLeft size={14} aria-hidden="true" /> Retour à la connexion
                        </button>
                      )}
                    </form>
                  )}

                  {/* Formulaire Accès rapide hors ligne */}
                  {authTab === 'offline' && (
                    <form onSubmit={handleOfflineSubmit} className="mt-5 space-y-4">
                      <div>
                        <label htmlFor="local-firstname" className="label">
                          Ton prénom
                        </label>
                        <input
                          id="local-firstname"
                          type="text"
                          value={localName}
                          onChange={(event) => setLocalName(event.target.value)}
                          placeholder="Ex. Jean-Marc"
                          className="input"
                          autoFocus
                        />
                        <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted">
                          Tes réponses et pistes restent enregistrées directement sur cet appareil, même sans réseau.
                        </p>
                      </div>
                      <button type="submit" disabled={isBusy} className="btn btn-primary w-full">
                        {busyMethod === 'offline' ? 'Ouverture...' : 'Continuer sur cet appareil'}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab('signin')}
                        className="btn btn-ghost w-full text-sm"
                      >
                        <ArrowLeft size={14} aria-hidden="true" /> Revenir à Google / E-mail
                      </button>
                    </form>
                  )}

                  {/* Formulaire Admin */}
                  {authTab === 'admin' && (
                    <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
                      <div>
                        <label htmlFor="admin-id" className="label">
                          Identifiant administrateur
                        </label>
                        <input
                          id="admin-id"
                          type="text"
                          value={adminId}
                          onChange={(event) => setAdminId(event.target.value)}
                          className="input"
                          autoComplete="username"
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-pwd" className="label">
                          Mot de passe
                        </label>
                        <div className="relative">
                          <input
                            id="admin-pwd"
                            type={showAdminPass ? 'text' : 'password'}
                            value={adminPassword}
                            onChange={(event) => setAdminPassword(event.target.value)}
                            placeholder="••••••••••••"
                            className="input !pr-12"
                            autoComplete="current-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAdminPass((v) => !v)}
                            className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            aria-label={showAdminPass ? 'Masquer' : 'Afficher'}
                          >
                            {showAdminPass ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                          </button>
                        </div>
                      </div>
                      <button type="submit" disabled={isBusy} className="btn btn-primary w-full">
                        {busyMethod === 'admin' ? 'Connexion...' : 'Accéder à l’administration'}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab('signin')}
                        className="btn btn-ghost w-full text-sm"
                      >
                        <ArrowLeft size={14} aria-hidden="true" /> Revenir à l’espace élève
                      </button>
                    </form>
                  )}

                  {/* Autres modes d'accès */}
                  <div className="mt-6 border-t border-line pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">
                      Autres options d’accès
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 min-[360px]:grid-cols-2 gap-[8px]">
                      <button
                        type="button"
                        onClick={() => switchTab(authTab === 'offline' ? 'signin' : 'offline')}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-[12px] py-[8px] text-sm font-semibold transition-colors ${
                          authTab === 'offline'
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-line bg-surface-2 text-text-soft hover:border-primary-muted hover:text-text'
                        }`}
                      >
                        <WifiOff size={14} aria-hidden="true" />
                        Mode hors ligne
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab(authTab === 'admin' ? 'signin' : 'admin')}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-[12px] py-[8px] text-sm font-semibold transition-colors ${
                          authTab === 'admin'
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-line bg-surface-2 text-text-soft hover:border-primary-muted hover:text-text'
                        }`}
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        Équipe / Admin
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="mt-5 text-center text-sm text-muted">
            Première visite sur Edupath AI ?{' '}
            <Link to="/bienvenue" className="font-semibold text-primary hover:underline">
              Commencer le quiz d’orientation
            </Link>
          </p>
        </div>
        </main>
      </div>
    </div>
  )
}
