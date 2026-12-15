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
