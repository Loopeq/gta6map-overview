export const vehiclePhotoSource = 'https://gta6help.com/vehicles/'
const vehicleImageDirectory = 'https://gta6help.com/images/vehicles/'

const byLocation: Record<string, string> = {
  'standout-vehicle-010': 'buccaneer-1965',
  'standout-vehicle-025': 'caracara-4x4',
  'standout-vehicle-027': 'gauntlet-hellfire',
  'standout-vehicle-028': 'stallion-1968',
  'standout-vehicle-029': 'dominator',
  'standout-vehicle-033': 'zombie-bobber',
  'standout-vehicle-035': 'walton-1981',
  'standout-vehicle-036': 'caracara-4x4',
  'standout-vehicle-038': 'jugular',
  'standout-vehicle-040': 'windsor-drop',
  'standout-vehicle-041': 'toros',
  'standout-vehicle-044': 'emerus',
  'standout-vehicle-048': 'kamacho',
  'standout-vehicle-049': 'thrax',
  'standout-vehicle-050': 'benefactor-schafter-s',
  'standout-vehicle-051': 'emerus',
  'standout-vehicle-054': 'chino-1965',
  'standout-vehicle-060': 'vapid-sandking-xt',
  'standout-vehicle-062': 'phoenix-1977',
  'standout-vehicle-071': 'kamacho',
  'standout-vehicle-076': 'manana-1977',
  'standout-vehicle-108': 'bravado-bison-900-1995',
  'standout-vehicle-114': 'emperor-1985',
  'standout-vehicle-122': 'maibatsu-boomazoom',
  'standout-vehicle-141': 'growler',
  'standout-vehicle-160': 'bravado-youga-xl-1979',
  'standout-vehicle-163': 'maibatsu-boomazoom',
  'standout-vehicle-179': 'squalo',
  'standout-vehicle-182': 'picador-1972',
  'standout-vehicle-186': 'caracara-4x4',
  'standout-vehicle-187': 'maibatsu-boomazoom',
  'standout-vehicle-195': 'sanchez',
  'standout-vehicle-196': 'paragon',
  'standout-vehicle-198': 'albany-devanity-1959',
  'standout-vehicle-201': 'jubilee',
  'standout-vehicle-202': 'apoc',
  'standout-vehicle-210': 'benefactor-schutzen',
  'standout-vehicle-215': 'furia',
  'standout-vehicle-217': 'zombie-bobber',
  'standout-vehicle-221': 'dinka-chavos-xs',
  'standout-vehicle-228': 'picador-1972',
  'standout-vehicle-231': 'elegy-1990',
  'standout-vehicle-233': 'dominator-asp',
  'standout-vehicle-238': 'boxville',
  'standout-vehicle-241': 'cypher',
  'standout-vehicle-245': 'tempesta',
  'standout-vehicle-249': 'comet-1988',
  'standout-vehicle-250': 'dubsta',
  'standout-vehicle-253': 'sirius-sungrazer-1961',
  'standout-vehicle-267': 'bobcat-xl-1984',
  'standout-vehicle-271': 'tempesta',
  'standout-vehicle-272': 'comet-s2',
  'standout-vehicle-302': 'maibatsu-boomazoom',
  'vehicle-request-001': 'vamos-1974',
  'vehicle-request-002': 'tempesta',
  'vehicle-request-003': 'futo-1985',
  'vehicle-request-004': 'canis-crawler-1982',
  'vehicle-request-006': 'pegassi-vitello',
  'vehicle-request-007': 'yosemite-1500',
  'vehicle-request-008': 'paragon',
  'vehicle-request-009': 'hellion-1995',
  'vehicle-request-011': 'infernus-1996',
  'vehicle-request-012': 'coquette-d10',
  'vehicle-request-013': 'zorrusso',
  'vehicle-request-014': 'banshee',
  'vehicle-request-015': 'furia',
  'vehicle-request-016': 'gauntlet-hellfire',
}

export function vehicleModel(id: string) {
  return Object.prototype.hasOwnProperty.call(byLocation, id) ? byLocation[id] : undefined
}

const photos = new Map<string, Promise<HTMLImageElement | undefined>>()

export async function loadVehicleImage(src: string, integrity?: string) {
  try {
    const response = await fetch(src, {
      integrity, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000),
    })
    if (!response.ok || response.headers.get('Content-Type') !== 'image/webp') return
    const url = URL.createObjectURL(await response.blob())
    const image = new Image()
    image.src = url
    try {
      await image.decode()
      return image
    } catch {
      URL.revokeObjectURL(url)
    }
  } catch {}
}

export function loadVehiclePhoto(model: string) {
  let photo = photos.get(model)
  if (!photo) {
    photo = loadVehicleImage(`${vehicleImageDirectory}${encodeURIComponent(model)}.webp`)
    photos.set(model, photo)
  }
  return photo
}
