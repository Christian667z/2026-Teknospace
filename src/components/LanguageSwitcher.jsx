/* Sélecteur de langue : 4 options (fr, ht, en, es).
   Le choix est appliqué immédiatement et enregistré dans le profil si connecté. */
import { Languages } from 'lucide-react'
import { fr, LANGUAGES } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import Select from './ui/Select'

const LANGUAGE_SHORT_CODES = { fr: 'FR', ht: 'KR', en: 'EN', es: 'ES' }

export default function LanguageSwitcher({ className = '', menu = false, compact = false }) {
  const { language, setLanguage, addToast } = useApp()

  const handleChange = async (value) => {
    const ok = await setLanguage(value)
    if (ok) addToast(fr.language.changed, 'info')
  }

  return (
    <Select
      value={language}
      onChange={handleChange}
      options={LANGUAGES.map((item) => ({
        value: item.code,
        label: item.label,
        buttonLabel: LANGUAGE_SHORT_CODES[item.code],
      }))}
      icon={!compact && <Languages size={14} />}
      aria-label={fr.language.label}
      className={`${menu ? 'w-full' : 'w-auto'} ${className}`}
      buttonClassName={`!min-h-[44px] sm:!min-h-[38px] !py-[6px] ${compact ? '!px-[8px]' : '!px-[10px]'} text-sm ${menu ? '!w-full' : '!w-auto'}`}
    />
  )
}
