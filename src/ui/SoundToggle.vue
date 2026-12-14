<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { soundsEnabled, toggleUiSound } from './sounds'

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <button
    type="button" class="panel-icon-button sound-toggle" data-sound-toggle
    :aria-label="t('settings.sounds')" :title="t('settings.sounds')"
    :aria-pressed="soundsEnabled" @click="toggleUiSound"
  >
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      <path v-if="soundsEnabled" d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
      <path v-else d="m16 9 5 6m0-6-5 6" />
    </svg>
  </button>
</template>

<style scoped>
.sound-toggle { width: 32px; height: 32px; border-radius: 6px; }
.sound-toggle[aria-pressed="false"] { color: var(--panel-muted); }
</style>
