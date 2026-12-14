import { baseUrl } from './open-gta6'

interface EmbedPermission {
  credit: string
  permissionUrl: string
}

interface ScreenshotIndex {
  revision: string
  repository?: string
  screenshots: Record<string, string>
  extraScreenshots?: Record<string, string>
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
  const repository = index.repository ?? 'fbritoferreira/gta6'
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) return
  const extra = index.extraScreenshots?.[id]
  const filename = extra ?? index.screenshots[id]
  if (!filename || !/^[\w-]+\.(webp|jpe?g|png)$/.test(filename)) return

  const folder = extra ? 'screenshots-extra' : 'screenshots'
  const blob = `${repository}/blob/${index.revision}/public/${folder}/${filename}`
  const sourceUrl = `https://github.com/${blob}`
  const permission = index.embeds?.[filename]
  const image = {
    url: `https://raw.githubusercontent.com/${repository}/${index.revision}/public/${folder}/${filename}`,
    sourceUrl,
    credit: permission?.credit ?? (extra ? 'GTABase' : 'Open GTA 6 Map'),
    permissionUrl: permission?.permissionUrl,
  }
  return { sourceUrl, image }
}
