<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useLauncherStore } from '../stores/launcher'
import { LAUNCHER_THEMES, getTheme } from '../theme/themes'
import { playSlotClick } from '../services/launcherSfx'

const launcher = useLauncherStore()
const route = useRoute()
const themes = LAUNCHER_THEMES
const open = ref(false)
const rootEl = ref<HTMLElement | null>(null)

watch(() => route.path, () => { open.value = false })

const current = computed(() => getTheme(launcher.themeId))

function pick(id: string) {
  playSlotClick()
  launcher.setTheme(id)
  open.value = false
}
function onDocClick(e: MouseEvent) {
  if (open.value && rootEl.value && !rootEl.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}
onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div ref="rootEl" class="relative">
    <button
      type="button"
      class="btn-glass flex h-9 items-center gap-2 rounded-[12px] px-2.5"
      title="Тема оформления"
      @click.stop="open = !open"
    >
      <span
        class="h-4 w-4 rounded-full ring-2 ring-[var(--hairline-strong)]"
        :style="{ backgroundImage: `linear-gradient(135deg, ${current.swatch[0]}, ${current.swatch[1]})` }"
      ></span>
      <svg
        class="h-3 w-3 t-3 transition-transform"
        :class="{ 'rotate-180': open }"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>

    <Transition name="fade">
      <div
        v-if="open"
        class="tp-menu panel panel--strong"
      >
        <p class="kicker px-2.5 pb-1.5 pt-1 !text-[9px]">Тема оформления</p>
        <button
          v-for="t in themes"
          :key="t.id"
          type="button"
          class="tp-item"
          :class="{ 'is-active': launcher.themeId === t.id }"
          @click="pick(t.id)"
        >
          <span
            class="h-5 w-5 shrink-0 rounded-full ring-2 ring-[var(--hairline-strong)]"
            :style="{ backgroundImage: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }"
          ></span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12.5px] font-semibold t-1">{{ t.name }}</span>
            <span class="block text-[10.5px] t-3">{{ t.subtitle }}</span>
          </span>
          <svg
            v-if="launcher.themeId === t.id"
            class="h-3.5 w-3.5 shrink-0 t-acc"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.tp-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 90;
  width: 236px;
  padding: 8px;
  border-radius: 16px;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.45);
}
.tp-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 9px;
  border-radius: 11px;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.tp-item:hover {
  background: var(--surface-2);
}
.tp-item.is-active {
  background: rgba(var(--acc-rgb), 0.14);
  border-color: rgba(var(--acc-rgb), 0.34);
}
</style>
