<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocationDescription, useMapTranslations } from '../i18n/map-content'
import { subKey } from './categories'
import { locationScreenshot } from './location-screenshots'
import { markerColor } from './marker-palette'
import { vehicleModel } from './vehicle-photos'
import { baseUrl, type LocationSelection, type MapTheme } from './open-gta6'
import AppIcon from '../ui/AppIcon.vue'
import BlipBadge from './BlipBadge.vue'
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

const screenshot = ref<Awaited<ReturnType<typeof locationScreenshot>>>()
const images = computed(() => {
  const local: { url: string; sourceUrl?: string; credit?: string; permissionUrl?: string }[] =
    (marker.value.images ?? []).map((image) => ({ url: new URL(image, baseUrl).href }))
  return screenshot.value ? [screenshot.value.image, ...local] : local
})
const slide = ref(0)
const unavailable = ref(new Set<string>())
const activeImage = computed(() => {
  const image = images.value[slide.value]
  return image && !unavailable.value.has(image.url) ? image : undefined
})
function markImageUnavailable(event: Event) {
  if (event.currentTarget instanceof HTMLImageElement) unavailable.value.add(event.currentTarget.src)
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
  void locationScreenshot(marker.value.id).then((result) => { screenshot.value = result })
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
      <template v-if="activeImage">
        <img :key="activeImage.url" :src="activeImage.url" :alt="detail.name || detail.type" decoding="async" referrerpolicy="no-referrer" @error="markImageUnavailable" />
        <div v-if="activeImage.credit" class="screenshot-credit">
          <a :href="activeImage.sourceUrl" target="_blank" rel="noopener noreferrer">{{ activeImage.credit }}</a>
          <template v-if="activeImage.permissionUrl">
            · <a :href="activeImage.permissionUrl" target="_blank" rel="noopener noreferrer">{{ t('locationCard.screenshotPermission') }}</a>
          </template>
        </div>
      </template>
      <div v-else class="placeholder">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
        <span v-if="images.length || !screenshot">{{ t(images.length ? 'locationCard.imageUnavailable' : 'locationCard.noImages') }}</span>
        <a v-if="screenshot" :href="screenshot.sourceUrl" target="_blank" rel="noopener noreferrer">{{ t('locationCard.openScreenshot') }}</a>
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
.gallery a { color: inherit; text-underline-offset: 3px; }
.screenshot-credit {
  position: absolute;
  inset-block-start: 6px;
  inset-inline-end: 6px;
  max-width: calc(100% - 12px);
  padding: 2px 6px;
  border-radius: 6px;
  background: #18212de6;
  color: #fff;
  font-size: 11px;
}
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
