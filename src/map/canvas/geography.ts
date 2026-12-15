import type { FeatureCollection, Point } from 'geojson'
import type { Map as GLMap, SymbolLayerSpecification } from 'maplibre-gl'
import { minZoom, zoomOffset } from './camera'
import { toLngLat } from './projection'

type GeographyKind = 'county' | 'land' | 'water'
type Scale = 'overview' | 'region' | 'area' | 'local' | 'street' | 'point'
type Label = [key: string, x: number, y: number, kind: GeographyKind]

const labels: Record<Scale, Label[]> = {
  overview: [
    ['Catalan Key', 506.8, 575.1, 'land'],
    ['Hyde Island', 432.2, 233.4, 'land'],
    ['Kelly County', 350.1, 403.2, 'county'],
    ['Leonard County', 479.3, 381.1, 'county'],
    ['Leonida', 413.3, 454.2, 'land'],
    ['Leonida Straits', 430.6, 774.5, 'water'],
    ['Lummox County', 409.9, 289.3, 'county'],
    ['Mariana County', 355.9, 632.1, 'county'],
    ['Mile Zero Air Station', 292.9, 717.6, 'land'],
    ['Vice-Dale County', 510.4, 518.2, 'county'],
    ['Leonida Keys', 356, 709, 'land'],
  ],
  region: [
    ['Belville', 473.2, 416.5, 'land'],
    ['Bonanza', 387.6, 248.8, 'land'],
    ['Crude Islands', 248.1, 439.9, 'land'],
    ['Draper Island', 276.9, 357.8, 'land'],
    ['Gambit Bay', 430.8, 676.6, 'water'],
    ['Grassrivers', 371.2, 591, 'land'],
    ['Gulf of Leonida', 204.9, 475.9, 'water'],
    ['Little Hardin Island', 527.2, 327.9, 'land'],
    ['Tequesta', 483.5, 546.1, 'land'],
    ['Tola Bay', 319.8, 561.1, 'water'],
    ['Zephyr Islands', 285.6, 329.3, 'land'],
  ],
  area: [
    ['Abismo Key', 371.6, 740.3, 'land'],
    ['Belpoint', 244.8, 515.3, 'land'],
    ['Bluegrass', 429.8, 574.9, 'land'],
    ['Bobcat Bight', 295.4, 546.3, 'water'],
    ['Bobcat Key', 315.7, 579.2, 'land'],
    ['Borrachero Sound', 260.3, 427.5, 'water'],
    ['Buckskin Swamp', 390.5, 474, 'land'],
    ['Capri Sound', 262.6, 487.2, 'water'],
    ['Catalan Bay', 538.7, 542.7, 'water'],
    ['Corsair Key', 482.5, 638.7, 'land'],
    ['Decor District', 507, 443.1, 'land'],
    ['East Lummox County', 464.8, 272.6, 'land'],
    ['Emerald Springs', 393.9, 430.3, 'land'],
    ['Flamingo Island', 545.4, 416.2, 'land'],
    ['Frampton Islands', 459.8, 253.6, 'land'],
    ['Gellhorn', 327, 444.2, 'land'],
    ['Grayson', 336.1, 299.2, 'land'],
    ['La Perle', 483.4, 463.6, 'land'],
    ['Lake Leonida', 452.2, 359.5, 'water'],
    ['Leonida Bay', 329.2, 662.3, 'water'],
    ['Millport', 471, 309.3, 'land'],
    ['North Kelly County', 396.1, 342.8, 'land'],
    ['Ocean Beach', 567.8, 496.6, 'land'],
    ['Oldby Island', 561.5, 458.9, 'land'],
    ['Partridge Bay', 449, 236.4, 'water'],
    ['Peacock Estates', 473.5, 591.8, 'land'],
    ['Riquezas Keys', 262.1, 697.1, 'land'],
    ['Shoeless Keys', 440.2, 662.8, 'land'],
    ['VCIA', 429.8, 533, 'land'],
    ['West Vice-Dale County', 378.3, 512.5, 'land'],
  ],
  local: [
    ['Atlantic Island', 538.7, 419.7, 'land'],
    ['Atlantic Ocean', 610.7, 476.8, 'water'],
    ['Balsero', 439.6, 480.3, 'land'],
    ['Bayside', 502.9, 467.5, 'land'],
    ['Big Pine', 352.6, 564.3, 'land'],
    ['Crosstown', 489.4, 483.2, 'land'],
    ['Dalton Island', 569.1, 553, 'land'],
    ['Dawson Dam', 423, 297.4, 'land'],
    ['Downtown', 496.1, 511.3, 'land'],
    ['Draper Bay', 281.3, 378.5, 'water'],
    ['Featherstone Islands', 339.3, 257.5, 'land'],
    ['Frogswater', 370.7, 380.1, 'land'],
    ['Gellhorn Raceway', 298.1, 451.8, 'land'],
    ['Gullet Marsh', 395.8, 629.8, 'land'],
    ['Lake Tallaloko', 461.6, 290.6, 'water'],
    ['Leaf Links', 532, 433.6, 'land'],
    ['Leith River', 518.2, 376.5, 'water'],
    ['Leonida State Prison', 350.7, 459.8, 'land'],
    ['Manifest Canyon', 342.2, 349.4, 'land'],
    ['Maroon Key', 374.2, 724.3, 'land'],
    ['Millport Basin', 508, 306.6, 'water'],
    ['Moreau', 401.5, 265.8, 'land'],
    ['Moreau River', 428.8, 254.7, 'water'],
    ['Mount Hailes Club', 479.5, 343.6, 'land'],
    ['Mount Kalaga National Park', 393.1, 310, 'land'],
    ['Nehrling River', 331.7, 524.5, 'water'],
    ['North Mariana County', 365.4, 538.9, 'land'],
    ['Okchiloha Bay', 373.4, 240.5, 'water'],
    ['Permit Keys', 330.5, 706.8, 'land'],
    ['Port Vice City', 535.4, 529.1, 'land'],
    ['Richard Barebone State Park', 505.5, 335, 'land'],
    ['Salton', 455.1, 511.9, 'land'],
    ['Salton Memorial Island', 536.8, 483.1, 'land'],
    ['Sandbars', 224.3, 418.9, 'land'],
    ['South Kelly County', 336.6, 486.4, 'land'],
    ['South Leonard County', 447.8, 442.8, 'land'],
    ['South Vice-Dale County', 444.4, 597.3, 'land'],
    ['Southside', 454.6, 578.7, 'land'],
    ['Stockyard', 501.3, 452.9, 'land'],
    ['T.H. Power Station', 463.8, 624.1, 'land'],
    ['Tallaloko', 454.1, 282.6, 'land'],
    ['Three Toe Lake', 390.2, 523.5, 'water'],
    ['Washington Beach', 566.9, 449.6, 'land'],
    ['Waxman Island', 530.5, 508.5, 'land'],
    ['Wetman Bay', 379.2, 654.9, 'water'],
    ['Wild Hog Point', 276.1, 410.2, 'land'],
  ],
  street: [
    ['Boone Speedway', 415.6, 618.6, 'land'],
    ['Breakwater Quarry', 389.9, 542.7, 'land'],
    ['Catalan Island', 518.8, 474.7, 'land'],
    ['Cottonmouth Lake', 403.2, 662.2, 'water'],
    ['Emerald River', 373.3, 453.6, 'water'],
    ['Kalaga Reservoir', 421.7, 302.2, 'water'],
    ['Little Cuba', 473, 508, 'land'],
    ['North Leonard County', 445.6, 335.7, 'land'],
    ['Panos Plaza', 503.1, 489.8, 'land'],
    ['Peacock Bay', 475.8, 573.2, 'water'],
    ['Pelican River', 383.3, 616.4, 'water'],
    ['Pelican Valley', 395.6, 638.5, 'land'],
    ['Penmarch Isle', 545.1, 449.2, 'land'],
    ['Peregrine Bay', 468.5, 642.9, 'water'],
    ['Rialto Islands', 528.3, 469.2, 'land'],
    ['Rockridge', 471.8, 484.4, 'land'],
    ['Saint Attaway Islands', 410.8, 242.4, 'land'],
    ['San Malo Bay', 322.8, 295.6, 'water'],
    ['South West Lummox County', 347.8, 309.5, 'land'],
    ['Southwind', 313.1, 712, 'land'],
    ['Starfish Island', 536.3, 497.4, 'land'],
    ['Tequesta Retreat', 506.9, 545.3, 'land'],
    ['Tortoise Lake', 307.9, 501.4, 'water'],
    ['Vinewood Beach', 530.9, 373.7, 'land'],
    ['Washington Island', 556.9, 443.4, 'land'],
    ['Belpoint Strait', 272, 536, 'water'],
    ['Burial Creek', 327, 466, 'water'],
  ],
  point: [
    ['Casanova Island', 539, 470.4, 'land'],
    ['Goose Key', 292.9, 720.8, 'land'],
    ['MacAlister Gold Mine', 383.2, 267.2, 'land'],
    ['Vespucci Island', 528.7, 473, 'land'],
  ],
}

export const geographySource = 'geographic-labels'

export const geographicLabelLayout = {
  'icon-anchor': 'center',
  'icon-padding': 4,
  'icon-allow-overlap': false,
  'icon-size': ['interpolate', ['linear'], ['zoom'], minZoom, 0.88, zoomOffset + 3, 1.1],
} satisfies NonNullable<SymbolLayerSpecification['layout']>

export function geographicFeatures(translate: (name: string) => string): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: (Object.keys(labels) as Scale[]).flatMap((scale) => labels[scale].map(([name, x, y, kind]) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(x, y) },
      properties: {
        scale,
        sprite: `geo-${kind === 'water' ? 'water' : 'land'}:${translate(name)}`,
        priority: kind === 'county' ? 0 : 1,
      },
    }))),
  }
}

const layers = [
  ['point', zoomOffset + 3.4],
  ['street', zoomOffset + 2.4],
  ['local', zoomOffset + 1.4],
  ['area', zoomOffset + 0.4],
  ['region', zoomOffset - 0.6],
  ['overview', minZoom],
] as const

export function addGeographicLayers(map: GLMap, translate: (name: string) => string) {
  map.addSource(geographySource, { type: 'geojson', data: geographicFeatures(translate) })
  for (const [scale, minzoom] of layers) {
    map.addLayer({
      id: `${geographySource}-${scale}`, type: 'symbol', source: geographySource, minzoom,
      filter: ['==', ['get', 'scale'], scale],
      layout: {
        ...geographicLabelLayout,
        'icon-image': ['get', 'sprite'],
        'symbol-sort-key': ['get', 'priority'],
      },
    })
  }
}
