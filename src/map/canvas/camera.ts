import type { LngLatLike } from 'maplibre-gl'
import { toLngLat, toMapUnits } from './projection'

export const zoomOffset = 4
export const minZoom = zoomOffset - 1
export const maxZoom = zoomOffset + 9

export function readView(): { center: LngLatLike; zoom: number } | undefined {
  const view = new URLSearchParams(location.search).get('view')?.split('/')
  if (!view || view.length !== 3 || view.some((part) => !part.trim())) return
  const [zoom, x, y] = view.map(Number)
  if (![zoom, x, y].every(Number.isFinite) || x < 0 || x > 1024 || y < 0 || y > 1024) return
  return { center: toLngLat(x, y), zoom: Math.min(maxZoom, Math.max(minZoom, zoom + zoomOffset)) }
}

export function writeView(center: LngLatLike, zoom: number) {
  const [x, y] = toMapUnits(center)
  const url = new URL(location.href)
  url.searchParams.set('view', `${(zoom - zoomOffset).toFixed(2)}/${x.toFixed(1)}/${y.toFixed(1)}`)
  history.replaceState(history.state, '', url)
}
