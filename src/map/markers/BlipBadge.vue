<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { blipUrl } from './blip-icons'
import { loadVehiclePhoto } from '../media/vehicle-photos'

const props = withDefaults(defineProps<{
  itemKey: string
  vehicleModel?: string
  color?: string
  size?: number
}>(), { color: '#2e9d5b', size: 24 })

const src = computed(() => blipUrl(props.itemKey))
const photoSrc = ref<string>()
watch(() => props.vehicleModel, (model, _, onCleanup) => {
  photoSrc.value = undefined
  if (!model) return
  let active = true
  onCleanup(() => { active = false })
  void loadVehiclePhoto(model).then((image) => {
    if (active) photoSrc.value = image?.src
  })
}, { immediate: true })
</script>

<template>
  <span class="blip-badge" :style="{ '--badge-color': color, '--badge-size': `${size}px` }">
    <img :src="photoSrc ?? src" :class="{ 'vehicle-photo': photoSrc }" alt="" aria-hidden="true" draggable="false" />
  </span>
</template>

<style scoped>
.blip-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--badge-size);
  height: var(--badge-size);
  border-radius: 50%;
  background: var(--badge-color);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
}
.blip-badge img { width: 72%; height: 72%; object-fit: contain; filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45)); }
.blip-badge .vehicle-photo { flex: none; width: 100%; height: 72%; }
</style>
