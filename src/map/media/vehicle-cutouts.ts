import { loadVehicleImage } from './vehicle-photos'

export const vehicleCutoutSource = 'https://gta6help.com/map/'
const atlasUrl = 'https://gta6help.com/images/map/vehicles/sheet.webp?v=cffc5569bb'
const atlasIntegrity = 'sha256-z/xVabt7UEhgGusrT+irLvh87rd7Qm7tIC/4kjA8jVo='

const crops: Readonly<Record<string, readonly [number, number, number, number]>> = {
  'albany-devanity-1959': [516, 102, 132, 83],
  apoc: [670, 275, 132, 72],
  banshee: [804, 275, 132, 72],
  'benefactor-schafter-s': [280, 0, 112, 97],
  'benefactor-schutzen': [804, 352, 132, 67],
  'bobcat-xl-1984': [938, 192, 132, 75],
  boxville: [628, 0, 122, 90],
  'bravado-bison-900-1995': [918, 102, 132, 81],
  'bravado-youga-xl-1979': [752, 0, 125, 88],
  'buccaneer-1965': [0, 493, 132, 63],
  'canis-crawler-1982': [0, 102, 125, 88],
  'caracara-4x4': [650, 102, 132, 83],
  'chino-1965': [255, 102, 128, 86],
  'comet-1988': [938, 275, 132, 72],
  'comet-s2': [134, 352, 132, 71],
  'coquette-d10': [0, 426, 132, 65],
  cypher: [536, 192, 132, 77],
  'dinka-chavos-xs': [134, 275, 132, 73],
  dominator: [509, 0, 117, 93],
  'dominator-asp': [670, 192, 132, 76],
  dubsta: [127, 102, 126, 87],
  'elegy-1990': [268, 352, 132, 71],
  emerus: [134, 426, 132, 65],
  'emperor-1985': [134, 493, 132, 63],
  furia: [268, 493, 132, 63],
  'futo-1985': [268, 275, 132, 73],
  'gauntlet-hellfire': [402, 352, 132, 71],
  growler: [536, 352, 132, 71],
  'hellion-1995': [385, 102, 129, 85],
  'infernus-1996': [804, 493, 132, 60],
  jubilee: [784, 102, 132, 82],
  jugular: [670, 352, 132, 68],
  kamacho: [0, 192, 132, 81],
  'maibatsu-boomazoom': [0, 0, 101, 100],
  'manana-1977': [536, 493, 132, 62],
  paragon: [0, 352, 132, 72],
  'pegassi-vitello': [670, 493, 132, 62],
  'phoenix-1977': [670, 426, 132, 64],
  'picador-1972': [804, 426, 132, 64],
  sanchez: [103, 0, 87, 100],
  'sirius-sungrazer-1961': [804, 192, 132, 76],
  squalo: [394, 0, 113, 97],
  'stallion-1968': [402, 493, 132, 63],
  tempesta: [268, 426, 132, 65],
  thrax: [402, 426, 132, 65],
  toros: [134, 192, 132, 80],
  'vamos-1974': [938, 352, 132, 67],
  'vapid-sandking-xt': [268, 192, 132, 78],
  'walton-1981': [402, 192, 132, 78],
  'windsor-drop': [536, 275, 132, 73],
  'yosemite-1500': [0, 275, 132, 75],
  'zombie-bobber': [192, 0, 86, 100],
  zorrusso: [938, 426, 132, 64],
}

let atlas: Promise<HTMLImageElement | undefined> | undefined

export async function loadVehicleCutout(model: string) {
  if (!Object.prototype.hasOwnProperty.call(crops, model)) return
  atlas ??= loadVehicleImage(atlasUrl, atlasIntegrity)
  const image = await atlas
  if (image) return { image, crop: crops[model] }
}
