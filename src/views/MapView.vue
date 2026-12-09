<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { SITE_BASE, useLauncherStore } from '../stores/launcher'

const launcher = useLauncherStore()
const loaded = ref(false)
const failed = ref(false)

const MAP_URL = computed(() => {
  const active = launcher.serverList.find((s) => s.slug === launcher.selectedSlug)
  return active?.mapUrl || `${SITE_BASE}/map/`
})

// Reset frame state when switching active server
watch(MAP_URL, () => {
  loaded.value = false
  failed.value = false
})

function onLoad() { loaded.value = true }
function onLoadFail(_e: unknown, _code: number, _desc: string, _url: string, isMainFrame: boolean) {
  if (isMainFrame) failed.value = true
}

function openInBrowser() {
  void launcher.openExternal(MAP_URL.value)
}
</script>

<template>
  <div class="flex flex-1 flex-col gap-3" style="min-height: 440px;">
    <div class="flex items-center justify-between gap-3">
      <div>
        <span class="kicker">BLUEMAP 3D</span>
        <h1 class="font-display text-lg font-extrabold leading-tight t-1">Онлайн-карта мира</h1>
      </div>
      <button
        type="button"
        class="btn-glass inline-flex items-center gap-1.5 rounded-[11px] px-3.5 py-2 text-xs font-semibold"
        @click="openInBrowser"
      >
        <span>Открыть в браузере</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="13" height="13">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
        </svg>
      </button>
    </div>

    <div class="on-dark relative min-h-0 flex-1 overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[#060a14]">
      <div v-if="!loaded && !failed" class="absolute inset-0 flex items-center justify-center">
        <div class="flex flex-col items-center gap-3">
          <div class="h-8 w-8 animate-spin rounded-full border-2 border-[rgba(var(--acc-rgb),0.25)] border-t-[var(--acc)]"></div>
          <p class="font-mono text-xs on-dark-dim">Загрузка 3D-карты…</p>
        </div>
      </div>

      <div v-if="failed" class="absolute inset-0 flex items-center justify-center p-6">
        <div class="flex flex-col items-center gap-3 text-center">
          <p class="text-sm font-semibold text-white">Не удалось встроить карту в окне.</p>
          <button type="button" class="btn-acc rounded-[12px] px-5 py-2.5 text-xs font-bold" @click="openInBrowser">
            Открыть карту в браузере
          </button>
        </div>
      </div>

      <webview
        v-if="!failed"
        :key="MAP_URL"
        :src="MAP_URL"
        class="h-full w-full"
        style="height: 100%; width: 100%;"
        webpreferences="webgl=yes, accelerated2dCanvas=yes"
        @did-finish-load="onLoad"
        @did-fail-load="onLoadFail"
      ></webview>
    </div>
  </div>
</template>
