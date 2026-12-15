import { computed, shallowRef, watch, type Ref } from 'vue'
import type { Location } from '../map/data/types'

interface LocationLabel { name: string; type: string }
interface MapLabels {
  locations?: Record<string, Partial<LocationLabel>>
  categories?: Record<string, string>
  types?: Record<string, string>
  districts?: Record<string, string>
  areas?: Record<string, string>
  geography?: Record<string, string>
}
type Descriptions = Record<string, string>

const labelFiles = import.meta.glob<MapLabels>('./locales/*/map.json', { query: '?mapPart=labels', import: 'default' })
const descriptionFiles = import.meta.glob<Descriptions>('./locales/*/map.json', { query: '?mapPart=descriptions', import: 'default' })

function cachedCatalogues<T>(files: Record<string, () => Promise<T>>, part: string) {
  const cache = new Map<string, Promise<T | undefined>>()
  return (locale: string) => {
    const load = files[`./locales/${locale}/map.json`]
    if (!load) return
    let pending = cache.get(locale)
    if (!pending) {
      pending = load().catch((error: unknown) => {
        cache.delete(locale)
        console.warn(`Could not load map ${part} (${locale})`, error)
        return undefined
      })
      cache.set(locale, pending)
    }
    return pending
  }
}

const loadLabels = cachedCatalogues(labelFiles, 'labels')
const loadDescriptions = cachedCatalogues(descriptionFiles, 'descriptions')
const english = shallowRef<MapLabels>()

export function useMapTranslations(locale: Ref<string>) {
  const translated = shallowRef<MapLabels>()
  if (!english.value) void loadLabels('en')?.then((labels) => { english.value = labels })

  watch(locale, (language, _, onCleanup) => {
    translated.value = undefined
    if (language === 'en') return

    let active = true
    onCleanup(() => { active = false })
    void loadLabels(language)?.then((labels) => {
      if (active) translated.value = labels
    })
  }, { immediate: true })

  const labels = computed(() => [translated.value, english.value] as const)

  function categoryName(key: string) {
    return translated.value?.categories?.[key] ?? english.value?.categories?.[key] ?? key
  }

  function typeName(key: string) {
    return translated.value?.types?.[key] ?? english.value?.types?.[key] ?? key
  }

  function districtName(key: string) {
    return translated.value?.districts?.[key] ?? english.value?.districts?.[key] ?? key
  }

  function geographicName(key: string) {
    const [data, source] = labels.value
    return data?.geography?.[key] ?? data?.areas?.[key] ?? data?.districts?.[key]
      ?? source?.geography?.[key] ?? source?.areas?.[key] ?? source?.districts?.[key] ?? key
  }

  function originalLocationName(location: Location) {
    return english.value?.locations?.[location.id]?.name ?? location.type
  }

  function locationLabel(location: Location): LocationLabel {
    const entry = translated.value?.locations?.[location.id]
    const original = english.value?.locations?.[location.id]
    const type = entry?.type ?? (location.type ? typeName(location.type) : categoryName(location.kind))
    return {
      name: entry?.name ?? (original?.name === location.type ? type : original?.name ?? type),
      type,
    }
  }

  return { labels, categoryName, typeName, locationLabel, originalLocationName, districtName, geographicName }
}

export function useLocationDescription(locale: Ref<string>, id: () => string) {
  const description = shallowRef('')
  watch([locale, id], async ([language, key], _, onCleanup) => {
    let active = true
    onCleanup(() => { active = false })
    description.value = ''

    const localized = (await loadDescriptions(language))?.[key]
    if (!active) return
    const value = localized ?? (language === 'en' ? undefined : (await loadDescriptions('en'))?.[key])
    if (active) description.value = value?.trim() ?? ''
  }, { immediate: true })
  return description
}
