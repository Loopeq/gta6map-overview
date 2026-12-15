<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { LngLat, Map as GLMap, NavigationControl, setWorkerUrl, type RasterTileSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useMapTranslations } from '../../i18n/map-content'
import { loadMapData, type MapData } from '../data/load-map-data'
import type { Category, LocationSelection, MapTheme } from '../data/types'
import { maxZoom, minZoom, readView, writeView } from './camera'
import { bindLocationInteractions } from './interactions'
import { installOverlays, prepareLocations } from './overlays'
import { clampCenter, toLngLat } from './projection'
import { baseStyle, tileUrl, transformTile, waterColor } from './tiles'

setWorkerUrl(workerUrl)

const props = defineProps<{ theme: MapTheme; visibleKeys: Set<string>; selection: LocationSelection | null }>()
const emit = defineEmits<{
  ready: [payload: { categories: Record<string, Category>; counts: Record<string, number> }]
  'update:selection': [value: LocationSelection | null]
}>()
const { locale, t } = useI18n({ useScope: 'global' })
const { labels, locationLabel, districtName, geographicName } = useMapTranslations(locale)
const container = ref<HTMLElement | null>(null)
const errorKey = ref<'errors.locations' | 'errors.webgl'>()
const dataRequest = new AbortController()
let map: GLMap | undefined
let baseTheme = props.theme
let overlays: ReturnType<typeof installOverlays> | undefined
let interactions: ReturnType<typeof bindLocationInteractions> | undefined

const selectedId = () => props.selection?.location.id ?? ''

function refreshControlLabels() {
  const root = container.value
  if (!root) return
  root.querySelector('.maplibregl-canvas')?.setAttribute('aria-label', t('map.title'))
  const buttons = [
    ['.maplibregl-ctrl-zoom-in', t('map.zoomIn')],
    ['.maplibregl-ctrl-zoom-out', t('map.zoomOut')],
  ]
  for (const [selector, label] of buttons) {
    const element = root.querySelector(selector)
    element?.setAttribute('title', label)
    element?.setAttribute('aria-label', label)
  }
}

watch(locale, refreshControlLabels)
watch(labels, () => {
  overlays?.refreshLabels()
  interactions?.refreshTooltip()
})
watch(() => props.visibleKeys, (keys) => {
  interactions?.clearHover()
  overlays?.setVisibleKeys(keys)
})
watch(selectedId, (id) => overlays?.setSelectedId(id))

async function installMapData(target: GLMap, { categories, locations, districts }: MapData, signal: AbortSignal) {
  if (signal.aborted) return

  const { counts, byId, visibleLocations } = prepareLocations(locations)
  emit('ready', { categories, counts })
  await nextTick()
  if (signal.aborted) return

  overlays = installOverlays(target, {
    districts, byId, visibleLocations, visibleKeys: props.visibleKeys, selectedId: selectedId(), districtName, geographicName, signal,
  })
  interactions = bindLocationInteractions(target, {
    byId, selectedId, signal,
    tooltipText: (location) => {
      const { name, type } = locationLabel(location)
      return name || type
    },
    selectLocation: (selection) => emit('update:selection', selection),
  })
}

function switchTiles(theme: MapTheme) {
  const raster = map?.getSource<RasterTileSource>('base')
  if (!raster || baseTheme === theme) return
  baseTheme = theme
  raster.setTiles([tileUrl(theme)])
  map?.setPaintProperty('water', 'background-color', waterColor(theme))
}

watch(() => props.theme, switchTiles)

onMounted(() => {
  const element = container.value
  if (!element) return

  try {
    const target = new GLMap({
      container: element,
      style: baseStyle(props.theme),
      ...(readView() ?? { bounds: [toLngLat(200, 785), toLngLat(625, 220)], fitBoundsOptions: { padding: 16 } }),
      minZoom, maxZoom, maxPitch: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      renderWorldCopies: false, attributionControl: false,
      locale: {
        'Map.Title': t('map.title'), 'NavigationControl.ZoomIn': t('map.zoomIn'), 'NavigationControl.ZoomOut': t('map.zoomOut'),
      },
      transformRequest: transformTile,
      transformCameraUpdate: ({ center }) => ({ center: LngLat.convert(clampCenter(center)) }),
    })
    map = target
    target.touchZoomRotate.disableRotation()
    target.keyboard.disableRotation()
    target.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')
    target.on('moveend', () => writeView(target.getCenter(), target.getZoom()))
    const signal = dataRequest.signal
    const styleReady = Promise.resolve(target.once('style.load')).then(() => {
      if (signal.aborted) return
      refreshControlLabels()
      switchTiles(props.theme)
    })
    void Promise.all([loadMapData(signal), styleReady]).then(([data]) => installMapData(target, data, signal)).catch((error: unknown) => {
      if (signal.aborted) return
      errorKey.value = 'errors.locations'
      console.error(error)
    })
  } catch (error) {
    errorKey.value = 'errors.webgl'
    console.error(error)
  }
})

onBeforeUnmount(() => {
  dataRequest.abort()
  overlays = undefined
  interactions = undefined
  map?.remove()
})
</script>

<template>
  <div class="map-view" role="region" :aria-label="t('map.title')">
    <div ref="container" class="map-canvas" />
    <p v-if="errorKey" class="map-error" role="status">{{ t(errorKey) }}</p>
  </div>
</template>

<style>
.map-view { position: relative; height: 100%; background: #015a90; }
.map-canvas { width: 100%; height: 100%; }
.map-error { position: absolute; top: 0; left: 12px; right: 12px; padding: 12px; background: var(--panel-bg); color: var(--panel-text); }
.location-tooltip { pointer-events: none; }
[data-map-theme="dark"] .map-view { background: #09182c; }
[data-map-theme="dark"] .maplibregl-popup-content,
[data-map-theme="dark"] .maplibregl-ctrl-group { background: var(--panel-bg); color: var(--panel-text); }
[data-map-theme="dark"] .maplibregl-popup-anchor-bottom .maplibregl-popup-tip { border-top-color: var(--panel-bg); }
[data-map-theme="dark"] .maplibregl-popup-anchor-top .maplibregl-popup-tip { border-bottom-color: var(--panel-bg); }
[data-map-theme="dark"] .maplibregl-ctrl-icon { filter: invert(1); }
</style>
