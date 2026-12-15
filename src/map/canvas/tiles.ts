import type { RequestTransformFunction, StyleSpecification } from 'maplibre-gl'
import { baseUrl } from '../data/paths'
import type { MapTheme } from '../data/types'
import { gridOrigin, mapBounds, toLngLat, worldSize } from './projection'

const assets = new URL('open-gta6/', baseUrl)
const tilePrefix = new URL('tile-request/', assets).href
const nativeZoomZero = Math.log2(worldSize / 256)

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
  for (let row = Math.floor(Math.max(top, mapBounds.minY) / size); row < Math.ceil(Math.min(bottom, mapBounds.maxY) / size); row++) {
    for (let col = Math.floor(Math.max(left, mapBounds.minX) / size); col < Math.ceil(Math.min(right, mapBounds.maxX) / size); col++) {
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
        bounds: [...toLngLat(mapBounds.minX, mapBounds.maxY), ...toLngLat(mapBounds.maxX, mapBounds.minY)],
      },
    },
    layers: [
      { id: 'water', type: 'background', paint: { 'background-color': waterColor(theme) } },
      { id: 'base', source: 'base', type: 'raster' },
    ],
  }
}
