<script setup lang="ts">
type IconName = 'search' | 'chevron' | 'eye' | 'eye-off' | 'menu' | 'close' | 'sun' | 'moon'

withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 16 })
</script>

<template>
  <span
    class="app-icon"
    aria-hidden="true"
    :data-icon="name"
    :style="{ '--icon-size': `${size}px` }"
  />
</template>

<style scoped>
.app-icon {
  display: inline-block;
  flex: none;
  width: var(--icon-size);
  height: var(--icon-size);
  background-color: currentColor;
  -webkit-mask: var(--icon-url) center / contain no-repeat;
  mask: var(--icon-url) center / contain no-repeat;
}
.app-icon[data-icon="search"] { --icon-url: url('../assets/ui-icons/search.svg'); }
.app-icon[data-icon="chevron"] { --icon-url: url('../assets/ui-icons/chevron.svg'); }
.app-icon[data-icon="eye"] { --icon-url: url('../assets/ui-icons/eye.svg'); }
.app-icon[data-icon="eye-off"] { --icon-url: url('../assets/ui-icons/eye-off.svg'); }
.app-icon[data-icon="menu"] { --icon-url: url('../assets/ui-icons/menu.svg'); }
.app-icon[data-icon="close"] { --icon-url: url('../assets/ui-icons/close.svg'); }
.app-icon[data-icon="sun"] { --icon-url: url('../assets/ui-icons/sun.svg'); }
.app-icon[data-icon="moon"] { --icon-url: url('../assets/ui-icons/moon.svg'); }
</style>
