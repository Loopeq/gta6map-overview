<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocationDescription, useMapTranslations } from '../../i18n/map-content'
import { subKey } from '../data/categories'
import { locationScreenshots } from '../media/location-screenshots'
import { markerColor } from '../markers/marker-palette'
import { vehicleModel } from '../media/vehicle-photos'
import { baseUrl } from '../data/paths'
import type { LocationSelection, MapTheme } from '../data/types'
import AppIcon from '../../ui/AppIcon.vue'
import BlipBadge from '../markers/BlipBadge.vue'
import LocationMiniMap from './LocationMiniMap.vue'

const props = defineProps<{ selection: LocationSelection; theme: MapTheme }>()
const emit = defineEmits<{ close: []; 'open-sources': [event: MouseEvent] }>()
const { locale, t } = useI18n({ useScope: 'global' })
const { categoryName: categoryLabel, locationLabel, originalLocationName } = useMapTranslations(locale)
const marker = computed(() => props.selection.location)
const detail = computed(() => locationLabel(marker.value))
const description = useLocationDescription(locale, () => marker.value.id)
const categoryName = computed(() => categoryLabel(marker.value.kind))
const itemKey = computed(() => subKey(marker.value.kind, marker.value.type))
const color = computed(() => markerColor(marker.value.kind))
const model = computed(() => vehicleModel(marker.value.id))

const screenshots = ref<Awaited<ReturnType<typeof locationScreenshots>>>([])
const slide = ref(0)
const unavailable = ref(new Set<string>())
const images = computed(() => {
  const local = (marker.value.images ?? []).map((image) => ({ url: new URL(image, baseUrl).href }))
  return [...screenshots.value, ...local].filter((image) => !unavailable.value.has(image.url))
})
const activeImage = computed(() => images.value[slide.value])
const linkedScreenshots = computed(() => screenshots.value.filter((image) => image.credit !== 'Open GTA 6 Map'))
const activeSource = computed(() => linkedScreenshots.value.find((image) => image.url === activeImage.value?.url))
function markImageUnavailable(event: Event) {
  if (!(event.currentTarget instanceof HTMLImageElement)) return
  unavailable.value.add(event.currentTarget.src)
  if (slide.value >= images.value.length) slide.value = 0
}
const slideNumber = computed(() => t('locationCard.slide', { current: slide.value + 1, total: images.value.length }))

function step(offset: number) {
  const count = images.value.length
  if (count > 1) slide.value = (slide.value + offset + count) % count
}

const panel = ref<HTMLElement>()
const title = ref<HTMLElement>()
let previousFocus: HTMLElement | null = null
onMounted(() => {
  if (document.activeElement instanceof HTMLElement) previousFocus = document.activeElement
  title.value?.focus({ preventScroll: true })
  void locationScreenshots(marker.value.id).then((result) => {
    screenshots.value = result
    if (result.length) slide.value = 0
  })
})
onBeforeUnmount(() => {
  if (panel.value?.contains(document.activeElement)) previousFocus?.focus({ preventScroll: true })
})
</script>

<template>
  <aside ref="panel" class="location-card panel-dark" aria-labelledby="location-card-title">
    <header class="card-head">
      <div>
        <div class="category">
          <BlipBadge :item-key="itemKey" :vehicle-model="model" :color="color" :size="24" />
          <span>{{ categoryName }}</span>
        </div>
        <h2 id="location-card-title" ref="title" tabindex="-1">{{ detail.name || detail.type }}</h2>
        <p v-if="detail.type && detail.type !== categoryName && detail.type !== detail.name" class="marker-type">{{ detail.type }}</p>
      </div>
      <button type="button" class="panel-icon-button" :aria-label="t('map.close')" :title="t('map.close')" @click="emit('close')">
        <AppIcon name="close" :size="20" />
      </button>
    </header>

    <div
      class="gallery" role="group" :aria-label="t('locationCard.gallery')"
      @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)"
    >
      <img v-if="activeImage" :key="activeImage.url" :src="activeImage.url" :alt="detail.name || detail.type" decoding="async" referrerpolicy="no-referrer" @error="markImageUnavailable" />
      <div v-else class="placeholder">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
        <span>{{ t(unavailable.size ? 'locationCard.imageUnavailable' : 'locationCard.noImages') }}</span>
        <a v-if="linkedScreenshots[0]" :href="linkedScreenshots[0].sourceUrl" target="_blank" rel="noopener noreferrer">{{ t('locationCard.openScreenshot') }}</a>
      </div>
      <template v-if="images.length > 1">
        <button type="button" class="panel-icon-button gallery-arrow previous" :aria-label="t('locationCard.previous')" @click="step(-1)">
          <AppIcon name="chevron" :size="18" />
        </button>
        <button type="button" class="panel-icon-button gallery-arrow next" :aria-label="t('locationCard.next')" @click="step(1)">
          <AppIcon name="chevron" :size="18" />
        </button>
        <span class="slide-index" role="status">{{ slideNumber }}</span>
      </template>
    </div>
    <a v-if="activeSource" class="photo-source" :href="activeSource.sourceUrl" :aria-label="`${t('locationCard.openScreenshot')}: ${activeSource.credit}`" target="_blank" rel="noopener noreferrer">{{ activeSource.credit }}</a>

    <p v-if="description" class="description">{{ description }}</p>
    <ul v-if="selection.members.length" class="members">
      <li v-for="member in selection.members" :key="member.id">
        {{ locationLabel(member).name.replace(` (${originalLocationName(marker)})`, '') }}
      </li>
    </ul>
    <LocationMiniMap
      class="preview-map" :theme="theme" :x="marker.x" :y="marker.y"
      :name="detail.name || detail.type" :item-key="itemKey" :vehicle-model="model" :color="color"
      @open-sources="emit('open-sources', $event)"
    />
  </aside>
</template>

<style scoped>
.location-card {
  --card-inset: 12px;
  position: absolute;
  z-index: 3;
  inset-block: var(--card-inset);
  inset-inline-end: 56px;
  width: clamp(290px, 30vw, 380px);
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 18px;
  padding-bottom: max(18px, env(safe-area-inset-bottom));
  border: 1px solid var(--panel-border);
  border-radius: 12px;
  box-shadow: 0 4px 20px rgb(0 0 0 / 24%);
  background: var(--panel-bg);
  color: var(--panel-text);
  font: 14px/1.5 system-ui, sans-serif;
  text-align: start;
  overflow-wrap: anywhere;
}
.details-slide-enter-active {
  transition: transform var(--panel-slide-duration) var(--panel-slide-easing);
}
.details-slide-enter-from { transform: translateY(calc(100% + var(--card-inset))); }
.location-card > * { flex-shrink: 0; }
.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.category { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
h2 { margin: 10px 0 0; font: 600 24px/1.2 var(--panel-heading-font); }
h2:focus { outline: none; }
.marker-type { margin: 4px 0 0; }
.gallery {
  position: relative;
  display: grid;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--panel-border);
  border-radius: 10px;
  background: var(--panel-subtle);
}
.gallery img { position: absolute; width: 100%; height: 100%; object-fit: contain; }
.gallery a, .photo-source { color: inherit; text-underline-offset: 3px; }
.photo-source { align-self: flex-start; margin-block-start: -8px; font-size: 12px; }
.placeholder { display: grid; place-content: center; justify-items: center; gap: 6px; padding: 12px; text-align: center; }
.placeholder, .marker-type { color: var(--panel-muted); }
.gallery-arrow { position: absolute; top: 50%; transform: translateY(-50%); }
.previous { left: 8px; }
.next { right: 8px; }
.previous .app-icon { transform: rotate(90deg); }
.next .app-icon { transform: rotate(-90deg); }
.slide-index {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 12px;
  background: #18212de6;
  color: #fff;
  font-size: 12px;
}
.description { margin: 0; white-space: pre-line; }
.members { margin: 0; padding-inline-start: 22px; }
.preview-map { margin-block-start: auto; }
@media (max-width: 900px) {
  .location-card {
    inset-block: auto var(--card-inset);
    inset-inline-start: 12px;
    width: auto;
    max-height: 48dvh;
  }
  .gallery, .preview-map { max-width: 380px; }
}
@media (max-width: 600px) {
  .location-card {
    --card-inset: 0px;
    inset: 0;
    max-height: none;
    padding: max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right))
      max(18px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left));
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  .gallery, .preview-map { max-width: none; }
}
</style>
