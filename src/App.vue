<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import MapView from './map/canvas/MapView.vue'
import MapSidebar from './map/panels/MapSidebar.vue'
import LocationDetails from './map/panels/LocationDetails.vue'
import MapSources from './map/panels/MapSources.vue'
import ThemeToggle from './ui/ThemeToggle.vue'
import LanguageSwitcher from './ui/LanguageSwitcher.vue'
import SoundToggle from './ui/SoundToggle.vue'
import AppIcon from './ui/AppIcon.vue'
import type { Category, LocationSelection } from './map/data/types'
import { subKey } from './map/data/categories'
import { clickUiControl, hoverUiControl, unlockUiSound } from './ui/sounds'

const { t } = useI18n({ useScope: 'global' })
const themeKey = 'mapgta6-theme'

function initialTheme(): 'light' | 'dark' {
  const style = new URLSearchParams(location.search).get('style')
  if (style === 'day' || style === 'night') return style === 'night' ? 'dark' : 'light'
  try {
    return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

const theme = ref(initialTheme())
watch(theme, (value) => {
  const url = new URL(location.href)
  url.searchParams.set('style', value === 'dark' ? 'night' : 'day')
  history.replaceState(history.state, '', url)
  try {
    localStorage.setItem(themeKey, value)
  } catch {}
})

const categories = ref<Record<string, Category>>({})
const counts = ref<Record<string, number>>({})
const visibleKeys = ref<Set<string>>(new Set())
const selection = shallowRef<LocationSelection | null>(null)

watch(visibleKeys, (keys) => {
  const marker = selection.value?.location
  if (marker && !keys.has(subKey(marker.kind, marker.type))) selection.value = null
})

function onReady(payload: { categories: Record<string, Category>; counts: Record<string, number> }) {
  categories.value = payload.categories
  counts.value = payload.counts
  visibleKeys.value = new Set(Object.keys(payload.counts))
}

const menuOpen = ref(false)
const sources = ref<InstanceType<typeof MapSources>>()
function openSources(event: MouseEvent) {
  sources.value?.open(event.currentTarget)
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (menuOpen.value) menuOpen.value = false
  else selection.value = null
}
onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div
    class="map-layout" :data-map-theme="theme" :class="{ 'menu-open': menuOpen, 'details-open': selection }"
    @pointerover="hoverUiControl" @click.capture="clickUiControl"
    @pointerup.capture="unlockUiSound" @keydown.capture="unlockUiSound"
  >
    <button
      type="button"
      class="panel-icon-button menu-fab"
      :aria-label="t('sidebar.openMenu')"
      :aria-expanded="menuOpen"
      aria-controls="map-sidebar"
      @click="menuOpen = true"
    >
      <AppIcon name="menu" :size="22" />
    </button>

    <div id="map-sidebar" class="sidebar-panel panel-dark">
      <MapSidebar v-model:visible-keys="visibleKeys" :categories="categories" :counts="counts">
        <template #header-actions>
          <button type="button" class="panel-icon-button menu-close" :aria-label="t('sidebar.closeMenu')" :title="t('sidebar.closeMenu')" @click="menuOpen = false">
            <AppIcon name="close" :size="20" />
          </button>
        </template>
        <template #footer>
          <ThemeToggle :model-value="theme" @update:model-value="theme = $event" />
          <LanguageSwitcher />
          <SoundToggle />
        </template>
      </MapSidebar>
    </div>

    <main class="map-content">
      <MapView v-model:selection="selection" :theme="theme" :visible-keys="visibleKeys" @ready="onReady" />
      <button type="button" class="panel-icon-button map-sources-trigger" aria-haspopup="dialog" aria-controls="map-sources-dialog" @click="openSources">
        <span aria-hidden="true">ⓘ</span>
        {{ t('map.attribution') }}
      </button>
      <Transition name="details-slide">
        <LocationDetails
          v-if="selection"
          :key="selection.location.id"
          :selection="selection"
          :theme="theme"
          @close="selection = null"
          @open-sources="openSources"
        />
      </Transition>
    </main>
    <MapSources ref="sources" />
  </div>
</template>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}

.map-layout {
  --panel-slide-duration: 250ms;
  --panel-slide-easing: ease;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100%;
}

.map-content { position: relative; isolation: isolate; min-width: 0; min-height: 0; overflow: clip; }
.map-sources-trigger {
  position: absolute;
  inset-inline-start: 10px;
  inset-block-end: max(10px, env(safe-area-inset-bottom));
  z-index: 1;
  display: flex;
  gap: 5px;
  width: auto;
  height: 30px;
  padding-inline: 8px;
  font: 600 12px/1 system-ui, sans-serif;
}
.map-sources-trigger span { font-size: 15px; }
.sidebar-panel { min-width: 0; min-height: 0; }
.menu-fab,
.menu-close { display: none; }

@media (max-width: 600px) {
  .map-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .menu-fab {
    display: grid;
    position: fixed;
    inset-block-start: 50%;
    inset-inline-start: 12px;
    z-index: 20;
    width: 46px;
    height: 46px;
    transform: translateY(-50%);
    border-radius: 50%;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  }

  .menu-open .menu-fab,
  .details-open .menu-fab { visibility: hidden; }

  .sidebar-panel {
    position: fixed;
    inset: 0;
    z-index: 30;
    visibility: hidden;
    transform: translateX(-100%);
    transition: transform var(--panel-slide-duration) var(--panel-slide-easing), visibility var(--panel-slide-duration);
  }

  .menu-open .sidebar-panel { visibility: visible; transform: translateX(0); }

  .menu-close { display: grid; }
}

@media (prefers-reduced-motion: reduce) {
  .map-layout { --panel-slide-duration: 0ms; }
}
</style>
