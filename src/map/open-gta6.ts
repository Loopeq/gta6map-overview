import type { Feature, FeatureCollection, MultiPolygon, Point } from 'geojson'
import { MercatorCoordinate } from 'maplibre-gl'
import type { LngLatLike, RequestTransformFunction, StyleSpecification } from 'maplibre-gl'
import { markerGroup } from './marker-palette'
import { vehicleModel } from './vehicle-photos'

export type MapTheme = 'light' | 'dark'
export type Coordinate = [number, number]
export interface Location {
  id: string
  kind: string
  x: number
  y: number
  area?: string
  type: string
  memberIds?: string[]
  images?: string[]
}
export interface LocationSelection { location: Location; members: Location[] }
export interface Category { icon?: string; colour?: string }
export interface District { key: string; x: number; y: number; rings: Coordinate[][] }

export const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin)
export const assets = new URL('open-gta6/', baseUrl)
const tilePrefix = new URL('tile-request/', assets).href
export const mapSourceUrl = 'https://github.com/fbritoferreira/gta6'
export const mapLicenseUrl = 'https://creativecommons.org/licenses/by/4.0/'

const worldSize = 8192
const gridOrigin = 3072
const nativeZoomZero = Math.log2(worldSize / 256)
export const zoomOffset = 4
export const minZoom = zoomOffset - 1
export const maxZoom = zoomOffset + 7
export function toLngLat(x: number, y: number): Coordinate {
  return new MercatorCoordinate((x + gridOrigin) / worldSize, (y + gridOrigin) / worldSize, 0).toLngLat().toArray()
}
export function toMapUnits(center: LngLatLike): Coordinate {
  const { x, y } = MercatorCoordinate.fromLngLat(center)
  return [x * worldSize - gridOrigin, y * worldSize - gridOrigin]
}

export function readView(): { center: LngLatLike; zoom: number } | undefined {
  const view = new URLSearchParams(location.search).get('view')?.split('/')
  if (!view || view.length !== 3 || view.some((part) => !part.trim())) return
  const [zoom, x, y] = view.map(Number)
  if (![zoom, x, y].every(Number.isFinite) || x < 0 || x > 1024 || y < 0 || y > 1024) return
  return { center: toLngLat(x, y), zoom: Math.min(maxZoom, Math.max(minZoom, zoom + zoomOffset)) }
}

const bounds = { minX: 160, minY: 160, maxX: 832, maxY: 800 }
export function clampCenter(center: LngLatLike): Coordinate {
  const [x, y] = toMapUnits(center)
  const margin = 96
  const clamp = (value: number, min: number, max: number) => Math.min(max + margin, Math.max(min - margin, value))
  return toLngLat(clamp(x, bounds.minX, bounds.maxX), clamp(y, bounds.minY, bounds.maxY))
}

const tileTheme = (theme: MapTheme) => theme === 'dark' ? 'night' : 'day'
const tileImageUrl = (theme: string, zoom: number, row: number, column: number) => {
  const directory = zoom < 0 ? 'tiles-low' : 'tiles'
  return new URL(`${directory}/${theme}/${zoom}/${zoom},${row},${column}.webp`, assets).href
}
export const tileUrl = (theme: MapTheme) => `${tilePrefix}${tileTheme(theme)}/{z}/{x}/{y}`
export const waterColor = (theme: MapTheme) => theme === 'dark' ? '#09182c' : '#015a90'
export const transformTile: RequestTransformFunction = (url) => {
  if (!url.startsWith(tilePrefix)) return
  const [theme, z, column, row] = url.slice(tilePrefix.length).split('/')
  const zoom = Number(z) - nativeZoomZero
  const originIndex = gridOrigin * 2 ** Number(z) / worldSize
  return { url: tileImageUrl(theme, zoom, Number(row) - originIndex, Number(column) - originIndex) }
}

export function mapPreviewTiles(theme: MapTheme, [left, top, right, bottom]: [number, number, number, number]) {
  const zoom = 2
  const size = 256 / 2 ** zoom
  const tiles: { x: number; y: number; size: number; url: string }[] = []
  for (let row = Math.floor(Math.max(top, bounds.minY) / size); row < Math.ceil(Math.min(bottom, bounds.maxY) / size); row++) {
    for (let col = Math.floor(Math.max(left, bounds.minX) / size); col < Math.ceil(Math.min(right, bounds.maxX) / size); col++) {
      tiles.push({ x: col * size, y: row * size, size, url: tileImageUrl(tileTheme(theme), zoom, row, col) })
    }
  }
  return tiles
}

export function baseStyle(theme: MapTheme): StyleSpecification {
  return {
    version: 8,
    sources: {
      base: {
        type: 'raster', tiles: [tileUrl(theme)], tileSize: 512, minzoom: 3, maxzoom: 10,
        bounds: [...toLngLat(bounds.minX, bounds.maxY), ...toLngLat(bounds.maxX, bounds.minY)],
      },
    },
    layers: [
      { id: 'water', type: 'background', paint: { 'background-color': waterColor(theme) } },
      { id: 'base', source: 'base', type: 'raster' },
    ],
  }
}

export async function readJson<T>(url: URL, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url.pathname}: HTTP ${response.status}`)
  return response.json()
}

export function locationFeature({ id, kind, x, y }: Location, key: string): Feature<Point> {
  const model = vehicleModel(id)
  return {
    type: 'Feature', id, geometry: { type: 'Point', coordinates: toLngLat(x, y) },
    properties: {
      id, kind, icon: `tag:${key}${model ? `:${model}` : ''}`,
      vehicleCutout: Boolean(model), palette: markerGroup(kind),
    },
  }
}

export function districtFeatures(districts: District[]): FeatureCollection<MultiPolygon> {
  return { type: 'FeatureCollection', features: districts.map(({ key, rings }) => ({
    type: 'Feature', properties: { key }, geometry: {
      type: 'MultiPolygon', coordinates: rings.map((ring) => [ring.map(([x, y]) => toLngLat(x, y))]),
    },
  })) }
}
