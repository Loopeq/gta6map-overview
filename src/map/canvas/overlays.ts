import type { Feature, FeatureCollection, MultiPolygon, Point } from 'geojson'
import type { ExpressionSpecification, GeoJSONSource, Map as GLMap } from 'maplibre-gl'
import { subKey } from '../data/categories'
import type { District, Location } from '../data/types'
import { clusterGroupKeys, markerGroup } from '../markers/marker-palette'
import { installSprites, selectedPinImage, selectedVehicleImage } from '../markers/sprites'
import { vehicleModel } from '../media/vehicle-photos'
import { minZoom, zoomOffset } from './camera'
import { addGeographicLayers, geographicFeatures, geographicLabelLayout, geographySource } from './geography'
import { toLngLat } from './projection'

export const locationLayers = { source: 'locations', pins: 'pins', clusters: 'clusters', selection: 'pin-selection' }
const hasVehicleCutout: ExpressionSpecification = ['==', ['get', 'vehicleCutout'], true]
const selectedPinFilter = (id: string): ExpressionSpecification => ['==', ['get', 'id'], id]

function pinIconSize(activeId = ''): ExpressionSpecification {
  const sizeAt = (size: number): number | ExpressionSpecification =>
    activeId ? ['case', selectedPinFilter(activeId), size * 1.16, size] : size
  return ['interpolate', ['linear'], ['zoom'], minZoom, sizeAt(0.62), zoomOffset + 4, sizeAt(1)]
}

function locationFeature({ id, kind, x, y }: Location, key: string): Feature<Point> {
  const model = vehicleModel(id)
  return {
    type: 'Feature', id, geometry: { type: 'Point', coordinates: toLngLat(x, y) },
    properties: {
      id, kind, icon: `tag:${key}${model ? `:${model}` : ''}`,
      vehicleCutout: Boolean(model), palette: markerGroup(kind),
    },
  }
}

export function prepareLocations(locations: Location[]) {
  const counts: Record<string, number> = {}
  const points = locations.map((location) => {
    const key = subKey(location.kind, location.type)
    counts[key] = (counts[key] ?? 0) + 1
    return { key, feature: locationFeature(location, key) }
  })
  const allKeys = Object.keys(counts)
  const allFeatures = points.map(({ feature }) => feature)
  const byId = new Map(locations.map((location) => [location.id, location]))
  const visibleLocations = (keys: Set<string>): FeatureCollection<Point> => ({
    type: 'FeatureCollection',
    features: keys.size === allKeys.length && allKeys.every((key) => keys.has(key)) ? allFeatures
      : points.filter(({ key }) => keys.has(key)).map(({ feature }) => feature),
  })
  return { counts, byId, visibleLocations }
}

function districtFeatures(districts: District[]): FeatureCollection<MultiPolygon> {
  return { type: 'FeatureCollection', features: districts.map(({ key, rings }) => ({
    type: 'Feature', properties: { key }, geometry: {
      type: 'MultiPolygon', coordinates: rings.map((ring) => [ring.map(([x, y]) => toLngLat(x, y))]),
    },
  })) }
}

interface OverlayOptions {
  districts: District[]
  visibleLocations: ReturnType<typeof prepareLocations>['visibleLocations']
  visibleKeys: Set<string>
  selectedId: string
  districtName: (key: string) => string
  geographicName: (key: string) => string
  signal: AbortSignal
}

export function installOverlays(target: GLMap, options: OverlayOptions) {
  const { districts, visibleLocations, visibleKeys, selectedId, districtName, geographicName, signal } = options
  const districtLabels = (): FeatureCollection<Point> => ({
    type: 'FeatureCollection', features: districts.map(({ key, x, y }) => ({
      type: 'Feature', properties: { name: districtName(key) }, geometry: { type: 'Point', coordinates: toLngLat(x, y) },
    })),
  })
  const { source, clusters, pins, selection } = locationLayers

  installSprites(target, signal)
  target.addSource('districts', { type: 'geojson', data: districtFeatures(districts) })
  target.addSource('district-names', { type: 'geojson', data: districtLabels() })
  target.addLayer({ id: 'district-outline-shadow', type: 'line', source: 'districts',
    paint: { 'line-color': '#18292c', 'line-width': 3, 'line-opacity': 0.55 } })
  target.addLayer({ id: 'district-outline', type: 'line', source: 'districts',
    paint: { 'line-color': '#ffe1a0', 'line-width': 1, 'line-opacity': 0.7 } })
  target.addLayer({ id: 'district-names', type: 'symbol', source: 'district-names', minzoom: zoomOffset,
    layout: { ...geographicLabelLayout, 'icon-image': ['concat', 'geo-land:', ['get', 'name']] } })

  target.addSource(source, {
    type: 'geojson', data: visibleLocations(visibleKeys), cluster: true,
    clusterMaxZoom: zoomOffset + 2, clusterRadius: 50,
    clusterProperties: Object.fromEntries(clusterGroupKeys.map((key, group) => [
      key, ['+', ['case', ['==', ['get', 'palette'], group], 1, 0]],
    ])),
  })
  const ringImage: ExpressionSpecification = [
    'concat', 'ring:', ['to-string', ['get', 'point_count']],
    ...clusterGroupKeys.map((key): ExpressionSpecification => ['concat', ':', ['to-string', ['get', key]]]),
  ]
  target.addLayer({ id: clusters, type: 'symbol', source, filter: ['has', 'point_count'],
    layout: { 'icon-image': ringImage,
      'icon-allow-overlap': true, 'icon-ignore-placement': true } })
  target.addLayer({ id: pins, type: 'symbol', source, filter: ['!', ['has', 'point_count']], layout: {
    'icon-image': ['get', 'icon'],
    'icon-size': pinIconSize(selectedId),
    'icon-anchor': 'center',
    'symbol-sort-key': ['case', hasVehicleCutout, 1, 0],
    'icon-allow-overlap': true, 'icon-ignore-placement': true,
  } })
  const hideSelectionRing = window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)')
  target.addLayer({ id: selection, type: 'symbol', source, filter: selectedPinFilter(selectedId), layout: {
    visibility: hideSelectionRing.matches ? 'none' : 'visible',
    'icon-image': ['case', hasVehicleCutout, selectedVehicleImage, selectedPinImage],
    'icon-size': pinIconSize(),
    'icon-allow-overlap': true, 'icon-ignore-placement': true,
  } })
  hideSelectionRing.addEventListener('change', ({ matches }) => {
    target.setLayoutProperty(selection, 'visibility', matches ? 'none' : 'visible')
  }, { signal })
  addGeographicLayers(target, geographicName)

  return {
    refreshLabels() {
      target.getSource<GeoJSONSource>('district-names')?.setData(districtLabels())
      target.getSource<GeoJSONSource>(geographySource)?.setData(geographicFeatures(geographicName))
    },
    setVisibleKeys(keys: Set<string>) {
      target.getSource<GeoJSONSource>(source)?.setData(visibleLocations(keys))
    },
    setSelectedId(id: string) {
      if (target.getLayer(pins)) target.setLayoutProperty(pins, 'icon-size', pinIconSize(id))
      if (target.getLayer(selection)) target.setFilter(selection, selectedPinFilter(id))
    },
  }
}
