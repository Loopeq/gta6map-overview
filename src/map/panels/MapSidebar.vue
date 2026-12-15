<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Category } from '../data/types'
import { categoryDetails, categoryGroups, promotedSubtypeKeys, subtypeTypeKey } from '../data/categories'
import { markerColor } from '../markers/marker-palette'
import { useMapTranslations } from '../../i18n/map-content'
import BlipBadge from '../markers/BlipBadge.vue'
import AppIcon from '../../ui/AppIcon.vue'

const props = defineProps<{
  categories: Record<string, Category>
  counts: Record<string, number>
  visibleKeys: Set<string>
}>()
const emit = defineEmits<{ 'update:visibleKeys': [value: Set<string>] }>()

const { locale, t } = useI18n({ useScope: 'global' })
const { categoryName, typeName } = useMapTranslations(locale)
const query = ref('')
const collapsedGroups = ref<Set<string>>(new Set())
const expandedKinds = ref<Record<string, boolean>>({})

function typeLabel(kind: string, id: string) {
  if (id === 'other') return t('sidebar.other')
  return typeName(subtypeTypeKey(kind, id))
}

function keysForKind(kind: string) {
  const details = categoryDetails[kind]
  const keys = details
    ? [...details.map((subtype) => subtype.id), 'other'].map((id) => `${kind}|${id}`)
    : [kind]
  return keys.filter((key) => !promotedSubtypeKeys.has(key) && (props.counts[key] ?? 0) > 0)
}

function itemLabel(key: string) {
  const [kind, id] = key.split('|')
  return id ? typeLabel(kind, id) : categoryName(kind)
}

function countFor(keys: string[]) {
  return keys.reduce((sum, key) => sum + (props.counts[key] ?? 0), 0)
}

const groups = computed(() => {
  const queryText = query.value.trim().toLowerCase()
  return categoryGroups.map((group) => {
    const search = t(`sidebar.groups.${group.id}`).toLowerCase().includes(queryText) ? '' : queryText
    const rows = [
      ...(group.subtypes ?? []).map(([key, ...aliases]) => ({ key, keys: [key, ...aliases], nested: false })),
      ...group.kinds.filter((kind) => props.categories[kind]).map((key) => ({
        key, keys: keysForKind(key), nested: Boolean(categoryDetails[key]),
      })),
    ].map(({ key, keys, nested }) => {
      keys = keys.filter((key) => props.counts[key] > 0)
      const name = itemLabel(key)
      const nameMatch = name.toLowerCase().includes(search) || key.includes(search)
      const children = nested ? keys.map((childKey) => ({
        key: childKey,
        name: itemLabel(childKey),
        count: props.counts[childKey],
        visible: props.visibleKeys.has(childKey),
      })) : []
      const matchedChildren = nameMatch ? children : children.filter((child) => child.name.toLowerCase().includes(search))
      return {
        key, name, keys,
        kind: key.split('|')[0],
        children: matchedChildren,
        count: countFor(keys),
        visible: keys.every((key) => props.visibleKeys.has(key)),
        expanded: expandedKinds.value[key] ?? (!nameMatch || children.length <= 4),
        match: nameMatch || matchedChildren.length > 0,
      }
    })
    const keys = rows.flatMap((row) => row.keys)
    return {
      id: group.id,
      categories: rows.filter((row) => row.count > 0 && row.match),
      keys,
      allVisible: keys.every((key) => props.visibleKeys.has(key)),
    }
  }).filter((group) => group.categories.length > 0)
})

function expandedGroup(id: string) {
  return query.value.trim().length > 0 || !collapsedGroups.value.has(id)
}

function setKeys(keys: Iterable<string>) {
  emit('update:visibleKeys', new Set(keys))
}

function toggleKey(key: string) {
  const next = new Set(props.visibleKeys)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  setKeys(next)
}

function toggleKeys(keys: string[]) {
  const next = new Set(props.visibleKeys)
  const hide = keys.length > 0 && keys.every((key) => next.has(key))
  for (const key of keys) {
    if (hide) next.delete(key)
    else next.add(key)
  }
  setKeys(next)
}

function toggleGroupCollapse(id: string) {
  const next = new Set(collapsedGroups.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  collapsedGroups.value = next
}

function toggleKindExpand(key: string, expanded: boolean) {
  expandedKinds.value = { ...expandedKinds.value, [key]: !expanded }
}
</script>

<template>
  <aside class="filters" :aria-label="t('settings.title')">
    <div class="filters-head">
      <div class="brand-row">
        <div class="brand">GTA 6 MAP</div>
        <slot name="header-actions" />
      </div>
      <label class="search">
        <AppIcon name="search" :size="16" />
        <input v-model="query" type="search" :placeholder="t('sidebar.search')" :aria-label="t('sidebar.search')" autocomplete="off" />
      </label>
      <div class="toolbar">
        <button type="button" class="action" @click="setKeys(Object.keys(counts))">{{ t('sidebar.showAll') }}</button>
        <button type="button" class="action" @click="setKeys([])">{{ t('sidebar.hideAll') }}</button>
      </div>
    </div>

    <nav class="groups" aria-label="Categories">
      <section v-for="group in groups" :key="group.id" class="group">
        <div class="group-head">
          <button type="button" class="group-title" :aria-expanded="expandedGroup(group.id)" @click="toggleGroupCollapse(group.id)">
            <AppIcon name="chevron" :size="14" class="chevron" :class="{ collapsed: !expandedGroup(group.id) }" />
            <span>{{ t(`sidebar.groups.${group.id}`) }}</span>
          </button>
          <button
            type="button"
            class="eye"
            :aria-pressed="group.allVisible"
            :aria-label="`${t(`sidebar.groups.${group.id}`)}: ${group.allVisible ? t('sidebar.hideAll') : t('sidebar.showAll')}`"
            :title="group.allVisible ? t('sidebar.hideGroup') : t('sidebar.showGroup')"
            @click="toggleKeys(group.keys)"
          >
            <AppIcon :name="group.allVisible ? 'eye' : 'eye-off'" :size="17" />
          </button>
        </div>
        <div v-if="expandedGroup(group.id)" class="rows">
          <template v-for="category in group.categories" :key="category.key">
            <div class="row">
              <button type="button" class="row-main" :aria-pressed="category.visible" @click="toggleKeys(category.keys)">
                <BlipBadge :item-key="category.key" :color="markerColor(category.kind)" />
                <span class="name">{{ category.name }}</span>
                <span class="count">{{ category.count }}</span>
              </button>
              <button
                v-if="category.children.length"
                type="button"
                class="expand"
                :aria-expanded="category.expanded"
                :aria-label="category.expanded ? t('sidebar.collapse') : t('sidebar.expand')"
                @click="toggleKindExpand(category.key, category.expanded)"
              >
                <AppIcon name="chevron" :size="14" class="chevron" :class="{ collapsed: !category.expanded }" />
              </button>
            </div>
            <div v-if="category.children.length && category.expanded" class="subrows">
              <div v-for="child in category.children" :key="child.key" class="row sub">
                <button type="button" class="row-main" :aria-pressed="child.visible" @click="toggleKey(child.key)">
                  <BlipBadge :item-key="child.key" :color="markerColor(category.kind)" :size="18" />
                  <span class="name">{{ child.name }}</span>
                  <span class="count">{{ child.count }}</span>
                </button>
              </div>
            </div>
          </template>
        </div>
      </section>
    </nav>

    <div class="filters-foot"><slot name="footer" /></div>
  </aside>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--panel-bg);
  color: var(--panel-text);
  font: 14px/1.3 system-ui, sans-serif;
}

.filters-head {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 14px 14px 12px;
  border-bottom: 1px solid var(--panel-border);
}
.filters-head > * { min-width: 0; }

.brand-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.brand { font: 600 17px/1.2 var(--panel-heading-font); letter-spacing: 0.08em; }

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--panel-border);
  border-radius: 6px;
  color: var(--panel-muted);
}

.search:focus-within { border-color: var(--panel-accent); }
.search input { min-width: 0; width: 100%; border: 0; outline: 0; background: transparent; color: var(--panel-text); font: inherit; }
.search input::placeholder { color: var(--panel-muted); }

.toolbar { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; min-width: 0; }
.action {
  min-width: 0;
  min-height: 34px;
  border: 1px solid var(--panel-border);
  border-radius: 6px;
  background: transparent;
  color: var(--panel-text);
  font: inherit;
  cursor: pointer;
  transition: background 0.15s;
}
.action:hover { background: var(--panel-hover); }

.groups { flex: 1; min-width: 0; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 12px 8px; scrollbar-width: thin; }
.group { min-width: 0; max-width: 100%; }
.group + .group { margin-top: 10px; }
.group-head { display: flex; align-items: center; gap: 4px; margin-bottom: 2px; }
.group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
  min-height: 32px;
  padding: 4px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--panel-muted);
  font: 600 12px/1.2 var(--panel-heading-font);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
}
.group-title:hover { background: var(--panel-hover); color: var(--panel-text); }
.group-title span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chevron { transition: transform 0.15s; }
.chevron.collapsed { transform: rotate(-90deg); }
.eye {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 32px;
  flex: none;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--panel-muted);
  cursor: pointer;
}
.eye:hover { background: var(--panel-hover); color: var(--panel-text); }
.eye[aria-pressed="true"] { color: var(--panel-accent); }

.rows { display: grid; gap: 2px; min-width: 0; max-width: 100%; }
.row { display: flex; align-items: stretch; gap: 4px; min-width: 0; max-width: 100%; }
.row-main {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  max-width: 100%;
  flex: 1 1 auto;
  min-height: 34px;
  padding: 4px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--panel-text);
  font: 13px/1.3 system-ui, sans-serif;
  text-align: start;
  cursor: pointer;
}
.row-main:hover { background: var(--panel-hover); }
.row-main[aria-pressed="true"] { background: var(--panel-active); }
.name {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.count { flex: 0 0 auto; color: var(--panel-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.expand {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 30px;
  width: 30px;
  align-self: stretch;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--panel-muted);
  cursor: pointer;
}
.expand:hover { background: var(--panel-hover); color: var(--panel-text); }
.subrows {
  display: grid;
  gap: 2px;
  min-width: 0;
  max-width: 100%;
  margin-inline-start: 16px;
  padding-inline-start: 6px;
  border-inline-start: 1px solid var(--panel-border);
}
.sub .row-main { min-height: 30px; }
.sub .name { color: var(--panel-muted); }

.filters-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-top: 1px solid var(--panel-border); }
</style>
