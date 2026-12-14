<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ modelValue: 'light' | 'dark' }>()
const emit = defineEmits<{ 'update:modelValue': [value: 'light' | 'dark'] }>()
const { t } = useI18n({ useScope: 'global' })

const dark = computed(() => props.modelValue === 'dark')
</script>

<template>
  <button
    type="button"
    role="switch"
    class="switch"
    :class="{ dark }"
    :aria-checked="dark"
    :aria-label="t('settings.theme')"
    :title="t('settings.theme')"
    @click="emit('update:modelValue', dark ? 'light' : 'dark')"
  >
    <span class="knob">
      <AppIcon :name="dark ? 'moon' : 'sun'" :size="14" />
    </span>
  </button>
</template>

<style scoped>
.switch {
  display: flex;
  align-items: center;
  width: 46px;
  height: 26px;
  flex: none;
  padding: 0 2px;
  border: 1px solid var(--panel-border);
  border-radius: 999px;
  background: var(--panel-active);
  box-sizing: border-box;
  cursor: pointer;
  transition: background 0.2s;
}
.switch.dark { background: var(--panel-accent); border-color: var(--panel-accent); }
.knob {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 50%;
  background: var(--panel-bg);
  color: var(--panel-accent);
  transition: transform 0.2s;
}
.switch.dark .knob { transform: translateX(20px); }
</style>
