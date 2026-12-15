import type { Map as GLMap } from 'maplibre-gl'
import { blipUrl } from './blip-icons'
import { clusterRingColors, markerColor } from './marker-palette'
import { loadVehicleCutout } from '../media/vehicle-cutouts'

const ink = '#18292c'
const paper = '#fff3d4'
const mono = 'ui-monospace, SFMono-Regular, Consolas, monospace'
const labelFont = '600 13px system-ui, sans-serif'
export const selectedPinImage = 'selected-pin'
export const selectedVehicleImage = 'selected-vehicle'
const vehicleWidth = 72
const vehicleHeight = 60
type VehicleCutout = NonNullable<Awaited<ReturnType<typeof loadVehicleCutout>>>

export function installSprites(map: GLMap, signal: AbortSignal) {
  const ratio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2))
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const mask = document.createElement('canvas')
  const maskCtx = mask.getContext('2d')!
  const decoded = new Map<string, Promise<HTMLImageElement | undefined>>()

  async function blipFor(key: string) {
    const url = blipUrl(key)
    if (!url) return
    let pending = decoded.get(key)
    if (!pending) {
      const image = new Image()
      image.src = url
      pending = image.decode().then(() => image, () => undefined)
      decoded.set(key, pending)
    }
    return pending
  }

  function render(w: number, h: number, draw: () => void) {
    canvas.width = Math.ceil(w * ratio)
    canvas.height = Math.ceil(h * ratio)
    ctx.scale(ratio, ratio)
    draw()
    return ctx.getImageData(0, 0, canvas.width, canvas.height)
  }

  function save(key: string, w: number, h: number, draw: () => void) {
    if (signal.aborted || map.hasImage(key)) return
    map.addImage(key, render(w, h, draw), { pixelRatio: ratio })
  }

  function drawPin(kind: string, blip?: HTMLImageElement) {
    const disc = new Path2D()
    disc.arc(20, 20, 15, 0, Math.PI * 2)
    ctx.fillStyle = markerColor(kind)
    ctx.fill(disc)
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    ctx.stroke(disc)

    if (blip) {
      ctx.save()
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
      ctx.shadowBlur = 2
      ctx.drawImage(blip, 8, 8, 24, 24)
      ctx.restore()
    } else {
      ctx.fillStyle = paper
      ctx.font = `700 12px ${mono}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(kind.slice(0, 2).toUpperCase(), 20, 20)
    }
  }

  function drawVehicle({ image, crop: [x, y, width, height] }: VehicleCutout) {
    const scale = Math.min(50 / width, 38 / height)
    const w = width * scale
    const h = height * scale
    const left = (vehicleWidth - w) / 2
    const top = (vehicleHeight - h) / 2
    mask.width = canvas.width
    mask.height = canvas.height
    const maskWidth = mask.width / ratio
    const maskHeight = mask.height / ratio
    maskCtx.scale(ratio, ratio)
    maskCtx.drawImage(image, x, y, width, height, left, top, w, h)
    maskCtx.globalCompositeOperation = 'source-in'
    maskCtx.fillStyle = '#fff'
    maskCtx.fillRect(0, 0, maskWidth, maskHeight)

    ctx.save()
    ctx.shadowColor = '#f637a8'
    ctx.shadowBlur = 9 * ratio
    ctx.shadowOffsetX = mask.width
    for (let i = 0; i < 2; i++) ctx.drawImage(mask, -maskWidth, 0, maskWidth, maskHeight)
    ctx.restore()

    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      ctx.drawImage(mask, 1.65 * Math.cos(angle), 1.65 * Math.sin(angle), maskWidth, maskHeight)
    }
    ctx.drawImage(image, x, y, width, height, left, top, w, h)
  }

  map.setMissingStyleImageResolver(async (key) => {
    if (signal.aborted || map.hasImage(key)) return
    const split = key.indexOf(':')
    const type = key.slice(0, split)
    const value = key.slice(split + 1)

    if (key === selectedPinImage || key === selectedVehicleImage) {
      const radius = key === selectedVehicleImage ? 40 : 21
      const center = radius + 3
      const segment = Math.PI / 2
      const gap = 0.11
      save(key, 2 * center, 2 * center, () => {
        const arc = new Path2D()
        for (let i = 0; i < 4; i++) {
          const start = i * segment + gap
          arc.moveTo(center + radius * Math.cos(start), center + radius * Math.sin(start))
          arc.arc(center, center, radius, start, (i + 1) * segment - gap)
        }
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(24, 41, 44, 0.7)'
        ctx.lineWidth = 4
        ctx.stroke(arc)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2.3
        ctx.stroke(arc)
      })
    } else if (type === 'tag') {
      const [itemKey, model] = value.split(':')
      const kind = itemKey.split('|')[0]
      const blip = await blipFor(itemKey)
      if (signal.aborted || map.hasImage(key)) return
      const [width, height] = model ? [vehicleWidth, vehicleHeight] : [40, 40]
      save(key, width, height, () => {
        ctx.translate(width / 2 - 20, height / 2 - 20)
        drawPin(kind, blip)
      })
      if (model) void loadVehicleCutout(model).then((cutout) => {
        if (!cutout || signal.aborted || !map.hasImage(key)) return
        map.updateImage(key, render(width, height, () => drawVehicle(cutout)))
        map.triggerRepaint()
      })
    } else if (type === 'ring') {
      const [count, ...groups] = value.split(':').map(Number)
      if (!Number.isInteger(count) || count < 2) return
      const center = count >= 1000 ? 31 : count >= 100 ? 27 : 23
      save(key, center * 2, center * 2, () => {
        const ringRadius = center - 5
        ctx.beginPath()
        ctx.arc(center, center, center - 2, 0, Math.PI * 2)
        ctx.fillStyle = ink
        ctx.fill()
        ctx.beginPath()
        ctx.arc(center, center, ringRadius - 4, 0, Math.PI * 2)
        ctx.fillStyle = paper
        ctx.fill()

        const fullTurn = Math.PI * 2
        const hasMultiple = groups.filter((group) => group > 0).length > 1
        let start = -Math.PI * 0.75
        ctx.lineWidth = 3.5
        for (const [group, size] of groups.entries()) {
          if (size <= 0) continue
          const sweep = size / count * fullTurn
          const gap = hasMultiple ? Math.min(0.055, sweep / 4) : 0
          ctx.beginPath()
          ctx.arc(center, center, ringRadius, start + gap, start + sweep - gap)
          ctx.strokeStyle = clusterRingColors[group] ?? paper
          ctx.stroke()
          start += sweep
        }

        ctx.fillStyle = ink
        ctx.font = `700 ${count >= 100 ? 15 : 14}px ${mono}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(count), center, center + 0.5)
      })
    } else if (type === 'geo-land' || type === 'geo-water') {
      const water = type === 'geo-water'
      const font = water ? `italic ${labelFont}` : labelFont
      ctx.font = font
      const w = Math.ceil(ctx.measureText(value).width) + 14
      save(key, w, 24, () => {
        ctx.font = font
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#102630'
        ctx.lineWidth = 3.5
        ctx.strokeText(value, w / 2, 12)
        ctx.fillStyle = water ? '#d3efff' : paper
        ctx.fillText(value, w / 2, 12)
      })
    }
  })
}
