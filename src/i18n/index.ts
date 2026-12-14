import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import en from './locales/en/ui.json'
import ru from './locales/ru/ui.json'
import de from './locales/de/ui.json'
import fr from './locales/fr/ui.json'
import es from './locales/es/ui.json'
import pt from './locales/pt/ui.json'
import zh from './locales/zh/ui.json'
import ja from './locales/ja/ui.json'

const localeKey = 'mapgta6-locale'
const messages = { en, ru, de, fr, es, pt, zh, ja }
export type MapLocale = keyof typeof messages

export const languageOptions: { code: MapLocale; name: string; codeLabel: string; flag: string }[] = [
  { code: 'en', name: 'English', codeLabel: 'EN', flag: 'en' },
  { code: 'ru', name: 'Русский', codeLabel: 'RU', flag: 'ru' },
  { code: 'de', name: 'Deutsch', codeLabel: 'DE', flag: 'de' },
  { code: 'fr', name: 'Français', codeLabel: 'FR', flag: 'fr' },
  { code: 'es', name: 'Español', codeLabel: 'ES', flag: 'es' },
  { code: 'pt', name: 'Português', codeLabel: 'PT', flag: 'pt' },
  { code: 'zh', name: '简体中文', codeLabel: 'ZH', flag: 'zh' },
  { code: 'ja', name: '日本語', codeLabel: 'JA', flag: 'ja' },
]

export const isMapLocale = (value: string | null): value is MapLocale => value !== null && value in messages

function initialLocale(): MapLocale {
  const requested = new URLSearchParams(location.search).get('lang')
  if (isMapLocale(requested)) return requested

  try {
    const stored = localStorage.getItem(localeKey)
    if (isMapLocale(stored)) return stored
  } catch {}

  const browser = navigator.language.toLowerCase().split('-')[0]
  return isMapLocale(browser) ? browser : 'en'
}

export const i18n = createI18n({ legacy: false, locale: initialLocale(), fallbackLocale: 'en', messages })

watch(i18n.global.locale, (locale, previous) => {
  document.documentElement.lang = locale
  document.title = i18n.global.t('document.title')
  document.querySelector('meta[name="description"]')?.setAttribute('content', i18n.global.t('document.description'))
  if (!previous) return

  const url = new URL(location.href)
  url.searchParams.set('lang', locale)
  history.replaceState(history.state, '', url)
  try {
    localStorage.setItem(localeKey, locale)
  } catch {}
}, { immediate: true })
