import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

const root = process.argv[2]
if (root !== 'public' && root !== 'dist') {
  console.error('Usage: node scripts/verify-deploy.mjs public|dist')
  process.exit(1)
}

const required = new Set([
  'data/ATTRIBUTION.txt',
  'data/districts.json',
  'data/location-screenshots.json',
  'data/open-gta6-map.json',
  'licenses/flagpack.txt',
  'licenses/lucide.txt',
  'licenses/oswald.txt',
  'open-gta6/LICENSE',
])
if (root === 'dist') required.add('index.html')

const tileLevels = new Set(['day', 'night'].flatMap((theme) =>
  Array.from({ length: 8 }, (_, i) => `${theme}/${i - 2}`),
))
const tilePath = /^open-gta6\/(tiles|tiles-low)\/(day|night)\/(-[12]|[0-5])\/\3,\d+,\d+\.webp$/
const bundlePath = /^assets\/[\w-]+-[\w-]{8}\.(?:js|mjs|css|svg|webp)$/
const fontPath = /^assets\/oswald-600-(latin|cyrillic)-[\w-]{8}\.woff2$/
const fontSubsets = new Set(root === 'dist' ? ['latin', 'cyrillic'] : [])
let bundles = 0
let files = 0
let bytes = 0
const unexpected = []

async function check(directory = '') {
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = directory ? `${directory}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      await check(path)
      continue
    }
    if (entry.isFile()) {
      files++
      bytes += (await stat(join(root, path))).size
      if (required.delete(path)) continue
      const tile = path.match(tilePath)
      if (tile && (tile[1] === 'tiles-low') === tile[3].startsWith('-')) {
        tileLevels.delete(`${tile[2]}/${tile[3]}`)
        continue
      }
      if (root === 'dist' && bundlePath.test(path)) {
        if (path.endsWith('.js')) bundles++
        continue
      }
      const font = path.match(fontPath)
      if (font && fontSubsets.delete(font[1])) continue
    }
    unexpected.push(path)
  }
}

try {
  await check()
  if (unexpected.length) {
    console.error(`${root}: unexpected files (${unexpected.length}):\n${unexpected.slice(0, 10).join('\n')}`)
  }
  if (required.size) console.error(`${root}: missing required files: ${[...required].join(', ')}`)
  if (tileLevels.size) console.error(`${root}: missing tile levels: ${[...tileLevels].join(', ')}`)
  if (fontSubsets.size) console.error(`dist: missing Oswald font subsets: ${[...fontSubsets].join(', ')}`)
  if (root === 'dist' && !bundles) console.error('dist: no JavaScript bundles found')
  if (unexpected.length || required.size || tileLevels.size || fontSubsets.size || (root === 'dist' && !bundles)) {
    process.exitCode = 1
  } else {
    console.log(`${root}: verified ${files} files (${(bytes / 1024 ** 2).toFixed(2)} MiB)`)
  }
} catch (error) {
  console.error(`${root}: ${error.message}`)
  process.exitCode = 1
}
