import { Popup, type GeoJSONSource, type Map as GLMap } from 'maplibre-gl'
import { playUiSound } from '../../ui/sounds'
import type { Location, LocationSelection } from '../data/types'
import { locationLayers } from './overlays'
import { toLngLat } from './projection'

interface InteractionOptions {
  byId: ReadonlyMap<string, Location>
  selectedId: () => string
  tooltipText: (location: Location) => string
  selectLocation: (selection: LocationSelection | null) => void
  signal: AbortSignal
}

export function bindLocationInteractions(target: GLMap, options: InteractionOptions) {
  const { byId, selectedId, tooltipText, selectLocation, signal } = options
  const { pins, clusters, source } = locationLayers
  const tooltip = new Popup({ closeButton: false, closeOnClick: false, offset: 24, className: 'location-tooltip' })
  const hitLayers = [pins, clusters]
  let pointerType = 'mouse'
  let hovered: Location | undefined
  let hoveredKey: string | undefined

  const trackPointer = (event: PointerEvent) => { pointerType = event.pointerType }
  const canvas = target.getCanvasContainer()
  canvas.addEventListener('pointerdown', trackPointer, { signal })
  canvas.addEventListener('pointermove', trackPointer, { signal })

  const clearHover = () => {
    hovered = undefined
    hoveredKey = undefined
    target.getCanvas().style.cursor = ''
    tooltip.remove()
  }

  target.on('mousemove', ({ point }) => {
    if (pointerType === 'touch' || target.isMoving()) return
    const feature = target.queryRenderedFeatures(point, { layers: hitLayers })[0]
    if (!feature || feature.geometry.type !== 'Point') {
      if (hoveredKey) clearHover()
      return
    }

    const p = feature.properties
    const cluster = feature.layer.id === clusters
    const key = cluster ? `cluster:${p.cluster_id}` : `pin:${p.id}`
    if (key === hoveredKey) return
    hoveredKey = key
    target.getCanvas().style.cursor = 'pointer'
    tooltip.remove()
    playUiSound('hover')

    hovered = cluster ? undefined : byId.get(String(p.id))
    if (hovered && hovered.id !== selectedId()) {
      tooltip.setLngLat(toLngLat(hovered.x, hovered.y)).setText(tooltipText(hovered)).addTo(target)
    }
  })
  target.on('mouseout', clearHover)
  target.on('movestart', clearHover)
  signal.addEventListener('abort', clearHover, { once: true })

  target.on('click', async ({ point, originalEvent }) => {
    const feature = target.queryRenderedFeatures(point, { layers: hitLayers })[0]
    if (!feature) {
      selectLocation(null)
      return
    }
    if (feature.layer.id === clusters && feature.geometry.type === 'Point') {
      playUiSound('click', originalEvent)
      selectLocation(null)
      try {
        const zoom = await target.getSource<GeoJSONSource>(source)!.getClusterExpansionZoom(Number(feature.properties.cluster_id))
        if (!signal.aborted) target.easeTo({ center: [feature.geometry.coordinates[0], feature.geometry.coordinates[1]], zoom })
      } catch (error) {
        if (!signal.aborted) console.error(error)
      }
      return
    }
    const location = byId.get(String(feature.properties.id))
    if (location) {
      playUiSound('click', originalEvent)
      clearHover()
      const members = (location.memberIds ?? []).flatMap((id) => byId.get(id) ?? [])
      selectLocation({ location, members })
    }
  })

  return {
    clearHover,
    refreshTooltip() {
      if (hovered) tooltip.setText(tooltipText(hovered))
    },
  }
}
