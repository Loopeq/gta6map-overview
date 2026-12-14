<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FeatureCollection, Point } from 'geojson'
import {
  LngLat, Map as GLMap, NavigationControl, Popup, setWorkerUrl,
  type ExpressionSpecification, type GeoJSONSource, type RasterTileSource,
} from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import {
  baseStyle, baseUrl, clampCenter, districtFeatures, locationFeature, maxZoom, minZoom,
  readJson, readView, tileUrl, toLngLat, toMapUnits, transformTile, waterColor, zoomOffset,
  type Category, type District, type Location, type LocationSelection, type MapTheme,
} from './open-gta6'
import { installSprites, selectedPinImage, selectedVehicleImage } from './sprites'
import { clusterGroupKeys } from './marker-palette'
import { subKey } from './categories'
import { useMapTranslations } from '../i18n/map-content'
import { addGeographicLayers, geographicFeatures, geographicLabelLayout, geographySource } from './geography'
import { playUiSound } from '../ui/sounds'

setWorkerUrl(workerUrl)

const props = defineProps<{ theme: MapTheme; visibleKeys: Set<string>; selection: LocationSelection | null }>()
const emit = defineEmits<{
  ready: [payload: { categories: Record<string, Category>; counts: Record<string, number> }]
  'update:selection': [value: LocationSelection | null]
}>()
const { locale, t } = useI18n({ useScope: 'global' })
const { labels, locationLabel, districtName, geographicName } = useMapTranslations(locale)
type LocationData = { categories: Record<string, Category>; locations: Location[] }
const container = ref<HTMLElement | null>(null)
const errorKey = ref<'errors.locations' | 'errors.webgl'>()
const dataRequest = new AbortController()
let map: GLMap | undefined
let baseTheme = props.theme
let refreshMapText: (() => void) | undefined
let applyLocationsFilter: ((keys: Set<string>) => void) | undefined
const hasVehicleCutout: ExpressionSpecification = ['==', ['get', 'vehicleCutout'], true]

const selectedId = () => props.selection?.location.id ?? ''
const selectedPinFilter = (id: string): ExpressionSpecification => ['==', ['get', 'id'], id]
function pinIconSize(activeId = ''): ExpressionSpecification {
  const sizeAt = (size: number): number | ExpressionSpecification =>
    activeId ? ['case', selectedPinFilter(activeId), size * 1.16, size] : size
  return ['interpolate', ['linear'], ['zoom'], minZoom, sizeAt(0.62), zoomOffset + 4, sizeAt(1)]
}

function districtLabels(districts: District[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection', features: districts.map(({ key, x, y }) => ({
      type: 'Feature', properties: { name: districtName(key) }, geometry: { type: 'Point', coordinates: toLngLat(x, y) },
    })),
  }
}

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
watch(labels, () => refreshMapText?.())
watch(() => props.visibleKeys, (keys) => applyLocationsFilter?.(keys))
watch(selectedId, (id) => {
  if (map?.getLayer('pins')) map.setLayoutProperty('pins', 'icon-size', pinIconSize(id))
  if (map?.getLayer('pin-selection')) map.setFilter('pin-selection', selectedPinFilter(id))
})

async function addOverlays(target: GLMap, { categories, locations }: LocationData, districts: District[], signal: AbortSignal) {
  if (signal.aborted) return

  const counts: Record<string, number> = {}
  const points = locations.map((location) => {
    const key = subKey(location.kind, location.type)
    counts[key] = (counts[key] ?? 0) + 1
    return { key, feature: locationFeature(location, key) }
  })
  const allKeys = Object.keys(counts)
  const allFeatures = points.map(({ feature }) => feature)
  const visibleLocations = (keys: Set<string>): FeatureCollection<Point> => ({
    type: 'FeatureCollection',
    features: keys.size === allKeys.length && allKeys.every((key) => keys.has(key)) ? allFeatures
      : points.filter(({ key }) => keys.has(key)).map(({ feature }) => feature),
  })
  emit('ready', { categories, counts })
  await nextTick()
  if (signal.aborted) return

  const byId = new Map(locations.map((location) => [location.id, location]))
  installSprites(target, signal)

  target.addSource('districts', { type: 'geojson', data: districtFeatures(districts) })
  target.addSource('district-names', { type: 'geojson', data: districtLabels(districts) })
  target.addLayer({ id: 'district-outline-shadow', type: 'line', source: 'districts',
    paint: { 'line-color': '#18292c', 'line-width': 3, 'line-opacity': 0.55 } })
  target.addLayer({ id: 'district-outline', type: 'line', source: 'districts',
    paint: { 'line-color': '#ffe1a0', 'line-width': 1, 'line-opacity': 0.7 } })
  target.addLayer({ id: 'district-names', type: 'symbol', source: 'district-names', minzoom: zoomOffset,
    layout: { ...geographicLabelLayout, 'icon-image': ['concat', 'geo-land:', ['get', 'name']] } })

  target.addSource('locations', {
    type: 'geojson', data: visibleLocations(props.visibleKeys), cluster: true,
    clusterMaxZoom: zoomOffset + 2, clusterRadius: 50,
    clusterProperties: Object.fromEntries(clusterGroupKeys.map((key, group) => [
      key, ['+', ['case', ['==', ['get', 'palette'], group], 1, 0]],
    ])),
  })
  const ringImage: ExpressionSpecification = [
    'concat', 'ring:', ['to-string', ['get', 'point_count']],
    ...clusterGroupKeys.map((key): ExpressionSpecification => ['concat', ':', ['to-string', ['get', key]]]),
  ]
  target.addLayer({ id: 'clusters', type: 'symbol', source: 'locations', filter: ['has', 'point_count'],
    layout: { 'icon-image': ringImage,
      'icon-allow-overlap': true, 'icon-ignore-placement': true } })
  target.addLayer({ id: 'pins', type: 'symbol', source: 'locations', filter: ['!', ['has', 'point_count']], layout: {
    'icon-image': ['get', 'icon'],
    'icon-size': pinIconSize(selectedId()),
    'icon-anchor': 'center',
    'symbol-sort-key': ['case', hasVehicleCutout, 1, 0],
    'icon-allow-overlap': true, 'icon-ignore-placement': true,
  } })
  const hideSelectionRing = window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)')
  target.addLayer({ id: 'pin-selection', type: 'symbol', source: 'locations', filter: selectedPinFilter(selectedId()), layout: {
    visibility: hideSelectionRing.matches ? 'none' : 'visible',
    'icon-image': ['case', hasVehicleCutout, selectedVehicleImage, selectedPinImage],
    'icon-size': pinIconSize(),
    'icon-allow-overlap': true, 'icon-ignore-placement': true,
  } })
  hideSelectionRing.addEventListener('change', ({ matches }) => {
    target.setLayoutProperty('pin-selection', 'visibility', matches ? 'none' : 'visible')
  }, { signal })
  addGeographicLayers(target, geographicName)

  const tooltip = new Popup({ closeButton: false, closeOnClick: false, offset: 24, className: 'location-tooltip' })
  const hitLayers = ['pins', 'clusters']
  let pointerType = 'mouse'
  const trackPointer = (event: PointerEvent) => { pointerType = event.pointerType }
  const canvas = target.getCanvasContainer()
  canvas.addEventListener('pointerdown', trackPointer, { signal })
  canvas.addEventListener('pointermove', trackPointer, { signal })
  const tooltipText = (location: Location) => {
    const { name, type } = locationLabel(location)
    return name || type
  }
  let hovered: Location | undefined
  let hoveredKey: string | undefined
  refreshMapText = () => {
    target.getSource<GeoJSONSource>('district-names')?.setData(districtLabels(districts))
    target.getSource<GeoJSONSource>(geographySource)?.setData(geographicFeatures(geographicName))
    if (hovered) tooltip.setText(tooltipText(hovered))
  }
  const clearHover = () => {
    hovered = undefined
    hoveredKey = undefined
    target.getCanvas().style.cursor = ''
    tooltip.remove()
  }
  applyLocationsFilter = (keys) => {
    clearHover()
    target.getSource<GeoJSONSource>('locations')?.setData(visibleLocations(keys))
  }
  target.on('mousemove', ({ point }) => {
    if (pointerType === 'touch' || target.isMoving()) return
    const feature = target.queryRenderedFeatures(point, { layers: hitLayers })[0]
    if (!feature || feature.geometry.type !== 'Point') {
      if (hoveredKey) clearHover()
      return
    }

    const p = feature.properties
    const cluster = feature.layer.id === 'clusters'
    const key = cluster ? `cluster:${p.cluster_id}` : `pin:${p.id}`
    if (key === hoveredKey) return
    hoveredKey = key
    target.getCanvas().style.cursor = 'pointer'
    tooltip.remove()
    playUiSound('hover')

    hovered = cluster ? undefined : byId.get(String(p.id))
    if (hovered && hovered.id !== props.selection?.location.id) {
      tooltip.setLngLat(toLngLat(hovered.x, hovered.y)).setText(tooltipText(hovered)).addTo(target)
    }
  })
  target.on('mouseout', clearHover)
  target.on('movestart', clearHover)
  signal.addEventListener('abort', clearHover, { once: true })

  target.on('click', async ({ point, originalEvent }) => {
    const feature = target.queryRenderedFeatures(point, { layers: hitLayers })[0]
    if (!feature) {
      emit('update:selection', null)
      return
    }
    if (feature.layer.id === 'clusters' && feature.geometry.type === 'Point') {
      playUiSound('click', originalEvent)
      emit('update:selection', null)
      try {
        const source = target.getSource<GeoJSONSource>('locations')!
        const zoom = await source.getClusterExpansionZoom(Number(feature.properties.cluster_id))
        if (!signal.aborted) target.easeTo({ center: [feature.geometry.coordinates[0], feature.geometry.coordinates[1]], zoom })
      } catch (error) {
        if (!signal.aborted) console.error(error)
      }
      return
    }
    const location = byId.get(String(feature.properties.id))
    if (location) {
      playUiSound('click', originalEvent)
      clearHover()
      const members = (location.memberIds ?? []).flatMap((id) => byId.get(id) ?? [])
      emit('update:selection', { location, members })
    }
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
    target.on('moveend', () => {
      const [x, y] = toMapUnits(target.getCenter())
      const url = new URL(location.href)
      url.searchParams.set('view', `${(target.getZoom() - zoomOffset).toFixed(2)}/${x.toFixed(1)}/${y.toFixed(1)}`)
      history.replaceState(history.state, '', url)
    })
    const signal = dataRequest.signal
    const styleReady = Promise.resolve(target.once('style.load')).then(() => {
      if (signal.aborted) return
      refreshControlLabels()
      switchTiles(props.theme)
    })
    void Promise.all([
      readJson<LocationData>(new URL('data/open-gta6-map.json', baseUrl), signal),
      readJson<District[]>(new URL('data/districts.json', baseUrl), signal),
      styleReady,
    ]).then(([locations, districts]) => addOverlays(target, locations, districts, signal)).catch((error: unknown) => {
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
  applyLocationsFilter = undefined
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
