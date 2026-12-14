export interface Subtype {
  id: string
  types: string[]
}

export const categoryDetails: Record<string, Subtype[]> = {
  safehouse: [
    { id: 'garage', types: ['Garage'] },
    { id: 'safehouse', types: ['Safehouse'] },
  ],
  bank: [
    { id: 'bank', types: ['Bank'] },
    { id: 'atm', types: ['ATM'] },
  ],
  waink: [
    { id: 'landmark', types: ['WAiNK landmark'] },
    { id: 'sculpture', types: ['WAiNK sculpture'] },
    { id: 'curiosity', types: ['WAiNK curiosity'] },
  ],
  card: [
    { id: 'nine1nine', types: ['Nine1nine card'] },
    { id: 'jack', types: ['Jack Of Hearts card'] },
    { id: 'delights', types: ['Delights card'] },
    { id: 'rightwing', types: ['Right Wing card'] },
    { id: 'ratface', types: ['Legends Of Ratface card'] },
    { id: 'edcomics', types: ['Ed Comics card'] },
    { id: 'hooker', types: ['Americas Next Top Hooker card'] },
    { id: 'corkers', types: ['Los Santos Corkers card'] },
    { id: 'clubfutbol', types: ['Vice City Club De Futbol card'] },
    { id: 'flamingos', types: ['Vice City Flamingos card'] },
    { id: 'manatees', types: ['Vice City Manatees card'] },
    { id: 'penetrators', types: ['Liberty City Penetrators card'] },
    { id: 'narcos', types: ['Vice City Narcos card'] },
    { id: 'wrath', types: ['Liberty City Wrath card'] },
    { id: 'panic', types: ['Los Santos Panic card'] },
    { id: 'swingers', types: ['Liberty City Swingers card'] },
    { id: 'wrestling', types: ['Backyard Wrestling card'] },
    { id: 'pounders', types: ['Los Santos Pounders card'] },
    { id: 'collectible', types: ['Collectible card'] },
  ],
  vehicle: [
    { id: 'standout', types: ['Standout vehicle'] },
    { id: 'request', types: ['Vehicle request'] },
    { id: 'spawn', types: ['Vehicle spawn'] },
  ],
  shop: [
    { id: 'atm', types: ['ATM'] },
    { id: 'ev', types: ['EV charger'] },
    { id: 'clothes', types: ['Clothes shop'] },
    { id: 'gas', types: ['Gas station'] },
    { id: 'ammu', types: ['Ammu-Nation'] },
    { id: 'hair', types: ['Hair salon'] },
    { id: 'electronics', types: ['Electronics'] },
    { id: 'shoes', types: ['Shoe shop'] },
    { id: 'mod', types: ['Mod shop'] },
    { id: 'request', types: ['Vehicle request'] },
    { id: 'tattoo', types: ['Tattoo parlour'] },
    { id: 'rental', types: ['Vehicle rental'] },
    { id: 'wash', types: ['Car wash'] },
    { id: 'phone', types: ['Phone Store'] },
  ],
  food: [
    { id: 'street', types: ['Street food'] },
    { id: 'bar', types: ['Bar'] },
    { id: 'cafe', types: ['Café and takeout', 'Cafe Takeout'] },
    { id: 'drink', types: ['Food and drink'] },
    { id: 'nightclub', types: ['Nightclub'] },
  ],
  transport: [
    { id: 'bus', types: ['Bus stop', 'Bus Stop'] },
    { id: 'helipad', types: ['Helipad'] },
    { id: 'parking', types: ['Parking Garage'] },
    { id: 'station', types: ['Station'] },
    { id: 'marina', types: ['Marina'] },
    { id: 'airport', types: ['Airport'] },
    { id: 'ferry', types: ['Ferry'] },
  ],
  weapon: [
    { id: 'unique', types: ['Unique Weapon'] },
    { id: 'pickup', types: ['Weapon pickup'] },
  ],
  magazine: [
    { id: 'magazine', types: ['Magazine'] },
    { id: 'tattoo', types: ['Magazine Tattoo'] },
    { id: 'lucia', types: ["Lucia's Magazine Style"] },
    { id: 'jason', types: ["Jason's Magazine Style"] },
    { id: 'comics', types: ['Comics', 'Comic'] },
  ],
  store: [
    { id: 'convenience', types: ['Convenience store'] },
    { id: 'liquor', types: ['Liquor store'] },
  ],
  building: [
    { id: 'landmark', types: ['Landmark'] },
    { id: 'town', types: ['City / Town'] },
  ],
  other: [
    { id: 'wyman', types: ['Wyman Car'] },
    { id: 'portal', types: ['Vice City Portal'] },
    { id: 'shipwreck', types: ['Shipwreck'] },
    { id: 'meet', types: ['Car Meet'] },
    { id: 'mission', types: ['Side Mission'] },
    { id: 'dealership', types: ['Car Dealership'] },
    { id: 'noflusher', types: ['Waink Noflusher'] },
    { id: 'armor', types: ['Armor Spawn'] },
    { id: 'souvenir', types: ['Clothing Souvenir'] },
    { id: 'sportswear', types: ['Clothing Sportswear'] },
  ],
  basejump: [
    { id: 'base', types: ['BASE jump'] },
    { id: 'parachuting', types: ['Parachuting'] },
  ],
  arcade: [
    { id: 'arcade', types: ['Arcade'] },
    { id: 'pool', types: ['Pool'] },
    { id: 'minigolf', types: ['Mini golf'] },
  ],
  civic: [
    { id: 'police', types: ['Police station'] },
    { id: 'fire', types: ['Fire station'] },
    { id: 'hospital', types: ['Hospital'] },
  ],
  gang: [
    { id: 'operation', types: ['Gang operation', 'Gang Operation'] },
    { id: 'compound', types: ['Gang compound'] },
  ],
  fence: [
    { id: 'spray', types: ["Pay 'n' Spray"] },
    { id: 'fence', types: ['Fence'] },
  ],
  leisure: [
    { id: 'gym', types: ['Gym'] },
    { id: 'golf', types: ['Golf'] },
    { id: 'cinema', types: ['Cinema'] },
  ],
}

export function subKey(kind: string, type: string): string {
  const subtypes = categoryDetails[kind]
  if (!subtypes) return kind
  const match = subtypes.find((subtype) => subtype.types.includes(type))
  return `${kind}|${match?.id ?? 'other'}`
}

export function subtypeTypeKey(kind: string, id: string): string {
  return categoryDetails[kind]?.find((subtype) => subtype.id === id)?.types[0] ?? id
}

export interface CategoryGroup {
  id: string
  kinds: string[]
  subtypes?: [string, ...string[]][]
}

export const categoryGroups: CategoryGroup[] = [
  { id: 'important', kinds: ['safehouse', 'event', 'easteregg'] },
  { id: 'robberies', kinds: ['smash', 'store', 'fence', 'gang', 'kittylab', 'safe', 'bank', 'towatm', 'payday'] },
  { id: 'activities', kinds: ['fishing', 'hunting', 'range', 'arcade', 'hoop', 'leisure', 'meditation', 'drone', 'race', 'bret'] },
  { id: 'stunts', kinds: ['stunt', 'bridge', 'knife', 'basejump'] },
  { id: 'collectibles', kinds: ['waink', 'magazine', 'playlist', 'mural', 'streetart', 'meteorite', 'flamingo', 'underwater', 'treasure', 'bottle', 'bookswap', 'kenton', 'loot', 'doubloon', 'scoop', 'watch', 'package'] },
  { id: 'cards', kinds: ['card'] },
  { id: 'vehicles', kinds: ['vehicle', 'transport'], subtypes: [
    ['vehicle|standout'], ['vehicle|request', 'shop|request'], ['vehicle|spawn'],
    ['other|wyman'], ['other|meet'], ['other|dealership'],
    ['shop|gas'], ['shop|ev'], ['shop|mod'], ['fence|spray'], ['shop|wash'],
    ['safehouse|garage'], ['shop|rental'], ['transport|parking'],
    ['transport|station'], ['transport|bus'], ['transport|ferry'],
    ['transport|marina'], ['transport|helipad'], ['transport|airport'],
  ] },
  { id: 'weapons', kinds: ['weapon'] },
  { id: 'style', kinds: ['clothing', 'shop'] },
  { id: 'food', kinds: ['food', 'hotel'] },
  { id: 'places', kinds: ['civic', 'nature', 'building', 'other'] },
]

export const promotedSubtypeKeys = new Set(categoryGroups.flatMap((group) => group.subtypes?.flat() ?? []))
