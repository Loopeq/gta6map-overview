import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

function splitMapCatalogues(): Plugin {
  return {
    name: 'split-map-catalogues',
    enforce: 'pre',
    transform(source, id) {
      const part = /\/i18n\/locales\/[^/]+\/map\.json\?mapPart=(labels|descriptions)(?:&|$)/.exec(id)?.[1]
      if (!part) return

      const { locations = {}, ...labels } = JSON.parse(source) as Record<string, unknown> & {
        locations?: Record<string, { name?: string; type?: string; description?: string }>
      }
      if (part === 'descriptions') {
        return JSON.stringify(Object.fromEntries(Object.entries(locations)
          .filter(([, entry]) => entry.description != null)
          .map(([id, entry]) => [id, entry.description])))
      }
      return JSON.stringify({
        ...labels,
        locations: Object.fromEntries(Object.entries(locations)
          .filter(([, entry]) => entry.name != null || entry.type != null)
          .map(([id, { name, type }]) => [id, { name, type }])),
      })
    },
  }
}

const pagesBase = process.env.PAGES_BASE_PATH || '/'

export default defineConfig({
  base: pagesBase.endsWith('/') ? pagesBase : `${pagesBase}/`,
  plugins: [splitMapCatalogues(), vue()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.trycloudflare.com'],
  },
})
