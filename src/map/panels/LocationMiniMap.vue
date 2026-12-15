<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { mapPreviewTiles, waterColor } from '../canvas/tiles'
import type { MapTheme } from '../data/types'
import BlipBadge from '../markers/BlipBadge.vue'

const props = defineProps<{ x: number; y: number; name: string; itemKey: string; vehicleModel?: string; color: string; theme: MapTheme }>()
const emit = defineEmits<{ 'open-sources': [event: MouseEvent] }>()
const { t } = useI18n({ useScope: 'global' })
const width = 100
const height = 50
const left = computed(() => props.x - width / 2)
const top = computed(() => props.y - height / 2)
const tiles = computed(() => mapPreviewTiles(props.theme, [left.value, top.value, left.value + width, top.value + height]))
</script>

<template>
  <div class="mini-map" :style="{ backgroundColor: waterColor(theme) }">
    <svg
      class="tiles" :viewBox="`${left} ${top} ${width} ${height}`" preserveAspectRatio="xMidYMid slice"
      role="img" :aria-label="t('locationCard.miniMap', { name })"
    >
      <image v-for="tile in tiles" :key="tile.url" :href="tile.url" :x="tile.x" :y="tile.y" :width="tile.size" :height="tile.size" />
    </svg>
    <div class="selected-pin" aria-hidden="true">
      <BlipBadge :item-key="itemKey" :vehicle-model="vehicleModel" :color="color" :size="22" />
    </div>
    <button type="button" class="panel-icon-button mini-map-sources" :aria-label="t('map.attribution')" :title="t('map.attribution')"
      aria-haspopup="dialog" aria-controls="map-sources-dialog" @click="emit('open-sources', $event)">
      <span aria-hidden="true">ⓘ</span>
    </button>
  </div>
</template>

<style scoped>
.mini-map {
  position: relative;
  aspect-ratio: 2 / 1;
  overflow: hidden;
  border: 1px solid var(--panel-border);
  border-radius: 10px;
}
.tiles, .selected-pin { position: absolute; inset: 0; width: 100%; height: 100%; }
.selected-pin { display: grid; place-items: center; pointer-events: none; }
.selected-pin .blip-badge { outline: 1px solid #fff; filter: drop-shadow(0 1px 2px #000); }
.mini-map-sources {
  position: absolute;
  inset-inline-end: 5px;
  inset-block-end: 5px;
  width: 28px;
  height: 28px;
  font: 16px/1 system-ui, sans-serif;
}
</style>
