<script setup lang="ts">
import { ref } from 'vue'
import type { BootError } from '../stores/launcher'

defineProps<{ statusText: string; detail?: string; progress?: number; error?: BootError | null }>()
defineEmits<{ retry: [] }>()

const copied = ref(false)
async function copyReport(report: string) {
  try {
    await navigator.clipboard.writeText(report)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch { /* clipboard unavailable */ }
}
</script>

<template>
  <div class="splash-root fixed inset-x-0 bottom-0 top-[36px] z-50 flex flex-col items-center justify-center overflow-hidden p-6">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="aurora aurora--1"></div>
      <div class="aurora aurora--2"></div>
    </div>
    <div class="bg-voxel-grid"></div>
    <div class="vignette"></div>

    <!-- Portal Core -->
    <div class="relative h-[220px] w-[220px]">
      <div class="portal-ring portal-ring--outer"></div>
      <div class="portal-ring portal-ring--inner"></div>
      <div class="portal-core void-corners">
        <img :src="'./logo.jpg'" alt="VoidRP" class="portal-core__img" />
      </div>
    </div>

    <div class="mt-7 flex flex-col items-center gap-1">
      <p class="font-display text-[22px] font-extrabold tracking-[0.26em] text-gradient" style="margin-right: -0.26em;">VOIDRP</p>
      <p class="kicker !text-[10px]">OBSIDIAN PORTAL · LAUNCHER</p>
    </div>

    <!-- Startup error state -->
    <div v-if="error" class="panel panel--strong mt-7 w-full max-w-[460px] p-5 text-center">
      <p class="font-display text-base font-bold text-red-400">Ядро лаунчера не запустилось</p>
      <p class="mt-2 font-mono text-xs t-1">{{ error.message }}</p>
      <p class="mt-1.5 text-xs leading-5 t-2">{{ error.hint }}</p>
      <div class="mt-4 flex justify-center gap-2">
        <button type="button" class="btn-acc rounded-[11px] px-4 py-2 text-xs font-bold" @click="$emit('retry')">
          Повторить
        </button>
        <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" @click="copyReport(error.report)">
          {{ copied ? 'Скопировано' : 'Скопировать отчёт' }}
        </button>
      </div>
    </div>

    <!-- Boot progress -->
    <div v-else class="mt-7 flex w-full max-w-[360px] flex-col items-center gap-2.5">
      <p class="text-sm font-semibold t-1">{{ statusText || 'Инициализация ядра…' }}</p>
      <p class="h-4 max-w-full truncate font-mono text-[11px] t-3">{{ detail || ' ' }}</p>

      <div class="relative h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--hairline)]">
        <div
          v-if="progress && progress > 0"
          class="progress-acc h-full rounded-full transition-all duration-300"
          :style="{ width: `${Math.min(progress, 100)}%` }"
        />
        <div v-else class="splash-indet h-full w-2/5 rounded-full progress-acc" />
      </div>

      <p class="font-mono text-xs font-bold tabular-nums t-acc" :class="{ 'opacity-0': !progress || progress <= 0 }">
        {{ Math.round(progress || 0) }}%
      </p>
    </div>
  </div>
</template>

<style scoped>
.splash-root {
  background: var(--bg-0);
}
.portal-ring {
  position: absolute;
  inset: 0;
  border-radius: 36px;
  border: 1.5px solid rgba(var(--acc-rgb), 0.25);
}
.portal-ring--outer {
  inset: 6px;
  border-color: rgba(var(--acc-rgb), 0.35);
  box-shadow: 0 0 40px rgba(var(--acc-rgb), 0.16);
  animation: spinSlow 14s linear infinite;
}
.portal-ring--inner {
  inset: 28px;
  border-radius: 26px;
  border-color: rgba(var(--acc-soft-rgb), 0.42);
  border-style: dashed;
  animation: spinRev 9s linear infinite;
}
.portal-core {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 102px;
  height: 102px;
  transform: translate(-50%, -50%);
  border-radius: 24px;
  display: grid;
  place-items: center;
  background: var(--panel-strong);
  border: 1px solid rgba(var(--acc-rgb), 0.45);
  box-shadow: 0 0 44px rgba(var(--acc-rgb), 0.35), 0 20px 44px rgba(0, 0, 0, 0.4);
  animation: corePulse 2.8s ease-in-out infinite;
}
.portal-core__img {
  width: 68px;
  height: 68px;
  border-radius: 16px;
  object-fit: cover;
}
.splash-indet {
  animation: indetSlide 1.4s ease-in-out infinite;
}
@keyframes spinSlow { to { transform: rotate(360deg); } }
@keyframes spinRev { to { transform: rotate(-360deg); } }
@keyframes corePulse {
  0%, 100% { box-shadow: 0 0 28px rgba(var(--acc-rgb), 0.28), 0 18px 42px rgba(0, 0, 0, 0.4); }
  50% { box-shadow: 0 0 54px rgba(var(--acc-rgb), 0.52), 0 18px 42px rgba(0, 0, 0, 0.4); }
}
@keyframes indetSlide {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(270%); }
}
</style>
