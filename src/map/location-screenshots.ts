import { baseUrl } from './open-gta6'

interface EmbedPermission {
  credit: string
  permissionUrl: string
}

interface ScreenshotIndex {
  revision: string
  screenshots: Record<string, string>
  embeds?: Record<string, EmbedPermission>
}

let indexPromise: Promise<ScreenshotIndex | undefined> | undefined

export async function locationScreenshot(id: string) {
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
  if (!index || !/^[a-f\d]{40}$/.test(index.revision)) return
  const filename = index.screenshots[id]
  if (!filename || !/^[\w-]+\.(webp|jpe?g|png)$/.test(filename)) return

  const path = `${index.revision}/public/screenshots/${filename}`
  const sourceUrl = `https://github.com/fbritoferreira/gta6/blob/${path}`
  const permission = index.embeds?.[filename]
  const image = {
    url: `https://raw.githubusercontent.com/fbritoferreira/gta6/${path}`,
    sourceUrl,
    credit: permission?.credit ?? 'Open GTA 6 Map',
    permissionUrl: permission?.permissionUrl,
  }
  return { sourceUrl, image }
}
