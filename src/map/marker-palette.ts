const palette = [
  { pin: '#dd8f8f', ring: '#ef7e80', kinds: 'stunt gang smash clothing' },
  { pin: '#d8976f', ring: '#e8894a', kinds: 'scoop hoop playlist food kenton payday' },
  { pin: '#c2a45f', ring: '#cb9d1f', kinds: 'card loot doubloon package treasure safe safehouse bank' },
  { pin: '#a2b06a', ring: '#9db03d', kinds: 'hunting bret easteregg' },
  { pin: '#7eb886', ring: '#60bc71', kinds: 'waink shop nature' },
  { pin: '#59bbad', ring: '#18beac', kinds: 'race towatm streetart' },
  { pin: '#57b7cd', ring: '#12b8d5', kinds: 'meditation underwater bottle drone store fishing transport' },
  { pin: '#7eabe3', ring: '#62a7fa', kinds: 'watch other range bridge knife basejump weapon civic building' },
  { pin: '#ab9cde', ring: '#aa92f3', kinds: 'magazine arcade fence kittylab bookswap leisure' },
  { pin: '#cf91be', ring: '#db80c4', kinds: 'flamingo mural vehicle hotel event meteorite' },
] as const

const groupByKind = new Map(palette.flatMap(({ kinds }, group) => kinds.split(' ').map((kind) => [kind, group] as const)))
const fallbackGroup = groupByKind.get('other')!

export const markerGroup = (kind: string) => groupByKind.get(kind) ?? fallbackGroup
export const markerColor = (kind: string) => palette[markerGroup(kind)].pin
export const clusterRingColors = palette.map(({ ring }) => ring)
export const clusterGroupKeys = palette.map((_, group) => `palette_${group}`)
