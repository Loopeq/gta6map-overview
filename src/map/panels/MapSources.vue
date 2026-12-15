<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppIcon from '../../ui/AppIcon.vue'
import { baseUrl, mapLicenseUrl, mapSourceUrl } from '../data/paths'
import { vehicleCutoutSource } from '../media/vehicle-cutouts'
import { vehiclePhotoSource } from '../media/vehicle-photos'

const { t } = useI18n({ useScope: 'global' })
const dialog = ref<HTMLDialogElement>()
let trigger: HTMLElement | undefined
const creditsUrl = new URL('data/ATTRIBUTION.txt', baseUrl).href

function open(target: EventTarget | null) {
  if (!dialog.value || dialog.value.open) return
  trigger = target instanceof HTMLElement ? target : undefined
  dialog.value.showModal()
}

function restoreFocus() {
  trigger?.focus({ preventScroll: true })
  trigger = undefined
}

defineExpose({ open })
</script>

<template>
  <dialog id="map-sources-dialog" ref="dialog" class="map-sources panel-dark" aria-labelledby="map-sources-title"
    @keydown.esc.stop @close="restoreFocus">
    <header>
      <h2 id="map-sources-title">{{ t('map.attribution') }}</h2>
      <form method="dialog">
        <button type="submit" class="panel-icon-button" :aria-label="t('map.close')" autofocus>
          <AppIcon name="close" :size="20" />
        </button>
      </form>
    </header>
    <p>
      <a :href="mapSourceUrl" target="_blank" rel="noopener">Open GTA 6 Map</a> ·
      {{ t('mapSources.author') }} · <a :href="mapLicenseUrl" target="_blank" rel="noopener">CC BY 4.0</a><br />
      {{ t('mapSources.changes') }}
    </p>
    <p>
      <a :href="vehicleCutoutSource" target="_blank" rel="noopener">GTA6Help Map</a> ·
      <a :href="vehiclePhotoSource" target="_blank" rel="noopener">GTA6Help Vehicles</a> ·
      <a href="https://gta.wiki/" target="_blank" rel="noopener">GTA Wiki</a><br />
      {{ t('mapSources.imagery') }}
    </p>
    <a :href="creditsUrl" target="_blank" rel="noopener">{{ t('mapSources.full') }}</a>
  </dialog>
</template>

<style scoped>
.map-sources {
  box-sizing: border-box;
  width: min(460px, calc(100% - 24px));
  max-height: calc(100% - 24px);
  padding: 16px;
  border: 1px solid var(--panel-border);
  border-radius: 12px;
  background: var(--panel-bg);
  color: var(--panel-text);
  font: 14px/1.5 system-ui, sans-serif;
  overflow: auto;
  overscroll-behavior: contain;
}
.map-sources::backdrop { background: rgb(0 0 0 / 55%); }
header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
h2 { margin: 0; font: 600 24px/1.2 var(--panel-heading-font); }
p { margin: 12px 0; }
a { color: #a9d8ff; text-underline-offset: 3px; }
</style>
