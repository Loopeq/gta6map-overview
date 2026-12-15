import { MercatorCoordinate, type LngLatLike } from 'maplibre-gl'
import type { Coordinate } from '../data/types'

export const worldSize = 8192
export const gridOrigin = 3072
export const mapBounds = { minX: 160, minY: 160, maxX: 832, maxY: 800 }

export function toLngLat(x: number, y: number): Coordinate {
  return new MercatorCoordinate((x + gridOrigin) / worldSize, (y + gridOrigin) / worldSize, 0).toLngLat().toArray()
}

export function toMapUnits(center: LngLatLike): Coordinate {
  const { x, y } = MercatorCoordinate.fromLngLat(center)
  return [x * worldSize - gridOrigin, y * worldSize - gridOrigin]
}

export function clampCenter(center: LngLatLike): Coordinate {
  const [x, y] = toMapUnits(center)
  const margin = 96
  const clamp = (value: number, min: number, max: number) => Math.min(max + margin, Math.max(min - margin, value))
  return toLngLat(clamp(x, mapBounds.minX, mapBounds.maxX), clamp(y, mapBounds.minY, mapBounds.maxY))
}
