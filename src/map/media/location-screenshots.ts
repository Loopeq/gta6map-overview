import { baseUrl } from '../data/paths'

interface EmbedPermission {
  credit: string
  permissionUrl: string
}

interface ReviewedScreenshot {
  source: 'tracker' | 'gtadb'
  file: string
  marker: string
}

interface Screenshot {
  url: string
  sourceUrl: string
  credit: string
  permissionUrl?: string
}

interface ScreenshotIndex {
  revision: string
  repository?: string
  screenshots: Record<string, string>
  extraScreenshots?: Record<string, string>
  embeds?: Record<string, EmbedPermission>
  reviewedScreenshots?: Record<string, ReviewedScreenshot[]>
}

let indexPromise: Promise<ScreenshotIndex | undefined> | undefined

function reviewedScreenshot({ source, file, marker }: ReviewedScreenshot): Screenshot | undefined {
  if (source === 'tracker' && /^L\d+r?\.jpg\?v=\d+$/.test(file) && /^[a-f\d]{6}$/.test(marker)) {
    return {
      url: `https://gta6tracker.org/img/gtadb/${file}`,
      sourceUrl: `https://gta6tracker.org/ru/?m=${marker}`,
      credit: 'GTA6Tracker',
    }
  }
  if (source === 'gtadb' && /^L\d+$/.test(marker) && file === `${marker},ig.jpg`) {
    return {
      url: `https://gtadb.net/map-assets/gta6-landmarks/photos/${file}`,
      sourceUrl: `https://gtadb.net/gta-6-map/interactive/?marker=${marker}`,
      credit: 'GTADB',
    }
  }
}

function originalScreenshot(index: ScreenshotIndex, id: string): Screenshot | undefined {
  if (!/^[a-f\d]{40}$/.test(index.revision)) return
  const repository = index.repository ?? 'fbritoferreira/gta6'
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) return
  const extra = index.extraScreenshots?.[id]
  const filename = extra ?? index.screenshots[id]
  if (!filename || !/^[\w-]+\.(webp|jpe?g|png)$/.test(filename)) return

  const path = `public/${extra ? 'screenshots-extra' : 'screenshots'}/${filename}`
  const permission = index.embeds?.[filename]
  return {
    url: `https://raw.githubusercontent.com/${repository}/${index.revision}/${path}`,
    sourceUrl: `https://github.com/${repository}/blob/${index.revision}/${path}`,
    credit: permission?.credit ?? (extra ? 'GTABase' : 'Open GTA 6 Map'),
    permissionUrl: permission?.permissionUrl,
  }
}

export async function locationScreenshots(id: string): Promise<Screenshot[]> {
  indexPromise ??= fetch(new URL('data/location-screenshots.json', baseUrl))
    .then(async (response) => {
      if (!response.ok) throw new Error(`Screenshot index: HTTP ${response.status}`)
      return await response.json() as ScreenshotIndex
    })
    .catch(() => {
      indexPromise = undefined
      return undefined
    })

  const index = await indexPromise
  if (!index) return []
  const reviewed = index.reviewedScreenshots?.[id]
  const images = Array.isArray(reviewed) ? reviewed.map(reviewedScreenshot).filter((image) => image !== undefined) : []
  const original = originalScreenshot(index, id)
  if (original) images.push(original)
  return images
}
