<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLauncherStore } from '../stores/launcher'
import { sfxEnabled, toggleSfx } from '../services/launcherSfx'

const props = defineProps<{
  compact?: boolean
}>()

const launcher = useLauncherStore()
const maximized = ref(false)
let offWinState: (() => void) | null = null

const activeServerName = computed(() => {
  const s = launcher.serverList.find((x) => x.slug === launcher.selectedSlug)
  return s?.name || ''
})

onMounted(async () => {
  const desktop = window.desktop
  if (desktop?.winIsMaximized) {
    try {
      maximized.value = await desktop.winIsMaximized()
    } catch {
      /* ignore */
    }
  }
  offWinState = desktop?.onWinState?.((st) => {
    maximized.value = Boolean(st?.maximized)
  }) ?? null
})

onBeforeUnmount(() => {
  offWinState?.()
})

function onMinimize() {
  void window.desktop?.winMinimize?.()
}

async function onToggleMaximize() {
  if (props.compact) return
  const res = await window.desktop?.winToggleMaximize?.()
  if (typeof res === 'boolean') maximized.value = res
}

function onClose() {
  void window.desktop?.winClose?.()
}
</script>

<template>
  <div class="vtitlebar app-drag" @dblclick="onToggleMaximize">
    <div class="vtitlebar__left">
      <img :src="'./logo.jpg'" alt="VoidRP" class="vtitlebar__logo" />
      <span class="vtitlebar__brand font-display">VOIDRP</span>
      <span class="vtitlebar__tag font-mono">LAUNCHER</span>
      <span v-if="!compact && activeServerName" class="vtitlebar__sep" aria-hidden="true">/</span>
      <span v-if="!compact && activeServerName" class="vtitlebar__srv">{{ activeServerName }}</span>
    </div>

    <div class="vtitlebar__right app-no-drag">
      <button
        v-if="!compact"
        type="button"
        class="vtitlebar__fx"
        :class="{ 'is-on': sfxEnabled }"
        :title="sfxEnabled ? 'Выключить звуки интерфейса' : 'Включить звуки интерфейса'"
        @click="toggleSfx"
      >
        <svg v-if="sfxEnabled" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
        <span class="font-mono text-[10px] font-bold">SFX</span>
      </button>

      <span v-if="!compact && launcher.launcherVersionText" class="vtitlebar__ver font-mono">
        v{{ launcher.launcherVersionText }}
      </span>

      <div class="vtitlebar__win">
        <button type="button" class="vtitlebar__btn" title="Свернуть" aria-label="Свернуть" @click="onMinimize">
          <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="2" y1="6.5" x2="10" y2="6.5" />
          </svg>
        </button>

        <button
          v-if="!compact"
          type="button"
          class="vtitlebar__btn"
          :title="maximized ? 'Восстановить' : 'Развернуть'"
          :aria-label="maximized ? 'Восстановить' : 'Развернуть'"
          @click="onToggleMaximize"
        >
          <svg v-if="!maximized" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
            <rect x="2" y="2" width="8" height="8" rx="1.2" />
          </svg>
          <svg v-else viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
            <rect x="3.2" y="1.6" width="7.2" height="7.2" rx="1" />
            <path d="M1.6 4.2v5.4a1 1 0 0 0 1 1H8" />
          </svg>
        </button>

        <button type="button" class="vtitlebar__btn vtitlebar__btn--close" title="Закрыть" aria-label="Закрыть" @click="onClose">
          <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6">
            <line x1="2.2" y1="2.2" x2="9.8" y2="9.8" />
            <line x1="9.8" y1="2.2" x2="2.2" y2="9.8" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vtitlebar {
  position: relative;
  z-index: 80;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0 0 12px;
  background: var(--titlebar-bg);
  border-bottom: 1px solid var(--hairline);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.vtitlebar__left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.vtitlebar__logo {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  object-fit: cover;
  box-shadow: 0 0 0 1px rgba(var(--acc-rgb), 0.45);
}
.vtitlebar__brand {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--text-1);
}
.vtitlebar__tag {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
  padding: 2px 6px;
  border-radius: 5px;
  color: var(--acc-soft);
  background: rgba(var(--acc-rgb), 0.14);
  border: 1px solid rgba(var(--acc-rgb), 0.28);
}
.vtitlebar__sep {
  color: var(--text-3);
  font-size: 11px;
}
.vtitlebar__srv {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vtitlebar__right {
  display: flex;
  align-items: center;
  height: 100%;
  gap: 6px;
}
.vtitlebar__fx {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--hairline);
  background: var(--surface-1);
  color: var(--text-3);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.vtitlebar__fx:hover {
  color: var(--text-1);
  border-color: var(--hairline-strong);
}
.vtitlebar__fx.is-on {
  color: #10b981;
  border-color: rgba(16, 185, 129, 0.36);
  background: rgba(16, 185, 129, 0.12);
}
.vtitlebar__ver {
  font-size: 10px;
  color: var(--text-3);
  padding: 0 6px;
}
.vtitlebar__win {
  display: flex;
  align-items: stretch;
  height: 100%;
}
.vtitlebar__btn {
  width: 44px;
  height: 100%;
  display: grid;
  place-items: center;
  background: transparent;
  border: none;
  color: var(--text-1);
  opacity: 0.72;
  cursor: pointer;
  transition: background 0.14s, color 0.14s, opacity 0.14s;
}
.vtitlebar__btn:hover {
  background: var(--surface-hover);
  color: var(--text-1);
  opacity: 1;
}
.vtitlebar__btn--close:hover {
  background: #e11d48;
  color: #ffffff;
  opacity: 1;
}
</style>
