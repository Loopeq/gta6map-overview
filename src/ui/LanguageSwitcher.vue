<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { languageOptions } from '../i18n'
import AppIcon from './AppIcon.vue'

const flags = import.meta.glob<string>('../assets/flags/*.svg', {
  eager: true, query: '?url', import: 'default',
})

const { locale, t } = useI18n({ useScope: 'global' })
const root = ref<HTMLElement | null>(null)
const open = ref(false)

const current = computed(() => languageOptions.find((option) => option.code === locale.value) ?? languageOptions[0])

function flagUrl(code: string) {
  return flags[`../assets/flags/${code}.svg`] ?? ''
}

function select(code: string) {
  locale.value = code
  open.value = false
}

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="root" class="language">
    <button type="button" class="language-current" :aria-expanded="open" :aria-label="t('settings.language')" @click="open = !open">
      <img :src="flagUrl(current.flag)" alt="" width="20" height="15" draggable="false" />
      <span class="name">{{ current.name }}</span>
      <span class="code">{{ current.codeLabel }}</span>
      <AppIcon name="chevron" :size="14" class="chevron" :class="{ open }" />
    </button>
    <ul v-if="open" class="language-list">
      <li v-for="option in languageOptions" :key="option.code">
        <button type="button" :class="{ active: option.code === locale }" @click="select(option.code)">
          <img :src="flagUrl(option.flag)" alt="" width="20" height="15" draggable="false" />
          <span class="name">{{ option.name }}</span>
          <span class="code">{{ option.codeLabel }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.language { position: relative; min-width: 0; flex: 1; }

.language-current,
.language-list button {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 32px;
  padding: 4px 6px;
  border: 1px solid var(--panel-border);
  border-radius: 6px;
  background: transparent;
  color: var(--panel-text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.language-current:hover,
.language-list button:hover { background: var(--panel-hover); }
.language-current img,
.language-list img { flex: none; border-radius: 2px; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3); }
.name { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.code { flex: none; color: var(--panel-muted); font-size: 11px; font-weight: 700; letter-spacing: 0.06em; }
.chevron { transition: transform 0.15s; }
.chevron.open { transform: rotate(180deg); }

.language-list {
  position: absolute;
  inset-block-end: calc(100% + 6px);
  inset-inline: 0;
  z-index: 5;
  display: grid;
  gap: 2px;
  max-height: 264px;
  margin: 0;
  padding: 4px;
  overflow-y: auto;
  list-style: none;
  border: 1px solid var(--panel-border);
  border-radius: 8px;
  background: var(--panel-bg);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}
.language-list button { border-color: transparent; }
.language-list button.active { background: var(--panel-active); }
.language-list button.active .code { color: var(--panel-accent); }
</style>
