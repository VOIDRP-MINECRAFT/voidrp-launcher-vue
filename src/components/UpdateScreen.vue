<script setup lang="ts">
import { computed } from 'vue'

interface UpdaterStatus {
  available?: boolean
  downloading?: boolean
  downloaded?: boolean
  progressPercent?: number
  message?: string
  notes?: string
  version?: string
}

const props = defineProps<{ status: UpdaterStatus | null }>()

const percent = computed(() => Math.max(0, Math.min(100, Math.round(props.status?.progressPercent ?? 0))))
const done = computed(() => !!props.status?.downloaded || percent.value >= 100)
const message = computed(() => props.status?.message || 'Проверяем обновления…')
const version = computed(() => props.status?.version || '')
const notes = computed(() => (props.status?.notes || '').trim())

const notesLines = computed(() =>
  notes.value
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean),
)
</script>

<template>
  <div class="relative z-20 flex min-h-0 flex-1 items-center justify-center p-6">
    <div class="panel panel--strong panel--edge void-corners flex w-full max-w-[470px] flex-col items-center p-7 text-center">
      <!-- Emblem -->
      <div class="upd-emblem" :class="{ 'is-done': done }">
        <div class="upd-ring" />
        <div class="upd-ring upd-ring--2" />
        <div class="upd-core">
          <img v-if="!done" :src="'./logo.jpg'" alt="VoidRP" class="h-11 w-11 rounded-xl object-cover" />
          <svg v-else viewBox="0 0 24 24" class="h-8 w-8 text-emerald-400">
            <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>

      <!-- Title -->
      <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
        <h1 class="font-display text-xl font-extrabold t-1">Обновление VoidRP</h1>
        <span v-if="version" class="rounded-full border border-[rgba(var(--acc-rgb),0.35)] bg-[rgba(var(--acc-rgb),0.14)] px-2.5 py-0.5 font-mono text-[11px] font-bold t-acc">
          v{{ version }}
        </span>
      </div>

      <p class="mt-2 min-h-[1.4em] text-sm t-2">{{ message }}</p>

      <!-- Progress -->
      <div class="mt-5 w-full">
        <div class="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--hairline)]">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="done ? 'bg-emerald-500' : 'progress-acc'"
            :style="{ width: `${Math.max(4, percent)}%` }"
          />
        </div>
        <div class="mt-2 flex items-center justify-between font-mono text-xs">
          <span class="t-3">{{ done ? 'Готово · перезапуск' : 'Загрузка обновления' }}</span>
          <span class="font-bold tabular-nums t-acc">{{ percent }}%</span>
        </div>
      </div>

      <!-- Release notes -->
      <div v-if="notesLines.length" class="mt-5 w-full rounded-[14px] border border-[var(--hairline)] bg-[var(--surface-1)] p-3.5 text-left">
        <p class="kicker mb-2 !text-[9px]">Что нового</p>
        <ul class="max-h-44 space-y-1.5 overflow-y-auto text-xs leading-5 t-2">
          <li v-for="(line, i) in notesLines" :key="i" class="flex items-start gap-2">
            <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--acc)]"></span>
            <span>{{ line.replace(/^[•\-–]\s*/, '') }}</span>
          </li>
        </ul>
      </div>

      <p class="mt-5 text-[11px] t-3">Не закрывай окно — лаунчер перезапустится автоматически.</p>
    </div>
  </div>
</template>

<style scoped>
.upd-emblem {
  position: relative;
  width: 92px;
  height: 92px;
  display: grid;
  place-items: center;
}
.upd-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(from 0deg, transparent 0deg, rgba(var(--acc-rgb), 0.1) 100deg, var(--acc) 310deg, var(--acc-pale) 355deg, transparent 360deg);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));
  animation: upd-spin 2.2s linear infinite;
}
.upd-ring--2 {
  inset: 9px;
  opacity: 0.5;
  animation-duration: 3.4s;
  animation-direction: reverse;
}
.upd-emblem.is-done .upd-ring { animation-play-state: paused; opacity: 0.3; }
@keyframes upd-spin { to { transform: rotate(360deg); } }

.upd-core {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--panel-strong);
  border: 1px solid rgba(var(--acc-rgb), 0.4);
  box-shadow: 0 0 28px rgba(var(--acc-rgb), 0.28);
}
</style>
