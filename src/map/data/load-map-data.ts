import { baseUrl } from './paths'
import type { Category, District, Location } from './types'

interface LocationData {
  categories: Record<string, Category>
  locations: Location[]
}

export interface MapData extends LocationData {
  districts: District[]
}

async function readJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const url = new URL(path, baseUrl)
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url.pathname}: HTTP ${response.status}`)
  return response.json()
}

export async function loadMapData(signal: AbortSignal): Promise<MapData> {
  const [{ categories, locations }, districts] = await Promise.all([
    readJson<LocationData>('data/open-gta6-map.json', signal),
    readJson<District[]>('data/districts.json', signal),
  ])
  return { categories, locations, districts }
}
