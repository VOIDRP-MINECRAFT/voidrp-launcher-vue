<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { SERVER_SIDE_CRASH_ACTIONS, useLauncherStore, type CrashAction } from '../stores/launcher'

const launcher = useLauncherStore()
const router = useRouter()
const crash = computed(() => launcher.activeCrash)
const copied = ref(false)
const runningIndex = ref<number | null>(null)
const fixedIndexes = ref<number[]>([])

watch(() => crash.value?.id, () => {
  runningIndex.value = null
  fixedIndexes.value = []
  copied.value = false
})

const actions = computed<CrashAction[]>(() => (crash.value?.actions ?? []).filter((a) => a.type !== 'copy_report'))
const wantsCopyHighlight = computed(() => (crash.value?.actions ?? []).some((a) => a.type === 'copy_report'))
const anyFixed = computed(() => fixedIndexes.value.length > 0)

const primaryIndex = computed(() => {
  const list = actions.value
  if (anyFixed.value) return list.find((a) => a.type === 'relaunch')?.index ?? -1
  return (list.find((a) => SERVER_SIDE_CRASH_ACTIONS.has(a.type) || a.type === 'open_settings') ?? list[0])?.index ?? -1
})

function close() {
  launcher.dismissCrash()
}

async function copyDetails() {
  const c = crash.value
  if (!c) return
  const text = `VoidRP — отчёт о сбое\n${c.title}\nКод: ${c.exitCode} (${c.exitCodeHex})\nПравило: ${c.ruleKey || 'не распознано'}, повторов: ${c.repeatCount}\n\nПричина:\n${c.cause}\n\nРешение:\n${c.solution}`
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 2000)
  } catch { /* ignore */ }
}

async function runAction(action: CrashAction) {
  const c = crash.value
  if (!c || runningIndex.value !== null) return

  switch (action.type) {
    case 'relaunch':
      close()
      await launcher.requestPlay()
      return
    case 'open_settings':
      close()
      await router.push('/settings')
      return
    case 'copy_report':
      await copyDetails()
      return
  }

  if (!SERVER_SIDE_CRASH_ACTIONS.has(action.type)) return
  runningIndex.value = action.index
  try {
    const response = await launcher.runCrashAction(c.id, action.index)
    if (response?.ok) fixedIndexes.value = [...fixedIndexes.value, action.index]
  } finally {
    runningIndex.value = null
  }
}
</script>

<template>
  <Transition name="crash-fade">
    <div
      v-if="crash"
      class="fixed inset-x-0 bottom-0 top-[36px] z-[200] flex items-center justify-center p-6"
      style="background: rgba(4, 6, 12, 0.74); backdrop-filter: blur(8px);"
      @click.self="close"
    >
      <div class="panel panel--strong panel--edge void-corners w-full max-w-[550px] overflow-hidden">
        <!-- Header -->
        <div class="flex items-start gap-3.5 px-6 pt-6">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-amber-500/35 bg-amber-500/12 text-amber-500">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.4 18a1.8 1.8 0 0 0 1.6 2.7h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.8 1.8 0 0 0-3.1 0Z" />
            </svg>
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="font-display text-base font-extrabold leading-tight t-1">{{ crash.title }}</h2>
            <p class="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] t-3">
              <span>Код {{ crash.exitCode }} · {{ crash.exitCodeHex }}</span>
              <span v-if="crash.repeatCount > 1" class="rounded-full border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 font-bold text-rose-500">
                ×{{ crash.repeatCount }}
              </span>
            </p>
          </div>
        </div>

        <!-- Body -->
        <div class="px-6 pt-4">
          <div class="v-subcard p-4">
            <p class="font-mono text-[10px] font-bold uppercase tracking-wider t-3">Что произошло</p>
            <p class="mt-1.5 whitespace-pre-line text-xs leading-6 t-1">{{ crash.cause }}</p>
          </div>
          <div class="mt-3 rounded-[13px] border border-emerald-500/30 bg-emerald-500/10 p-4">
            <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-500">Как исправить</p>
            <p class="mt-1.5 whitespace-pre-line text-xs leading-6 t-1">{{ crash.solution }}</p>
          </div>
          <p v-if="anyFixed" class="mt-3 text-xs font-bold text-emerald-500">
            Исправление применено — можно запускать игру.
          </p>
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap items-center justify-between gap-2 px-6 pb-6 pt-5">
          <button
            type="button"
            class="rounded-[11px] px-3.5 py-2 text-xs font-semibold"
            :class="wantsCopyHighlight ? 'btn-acc font-bold' : 'btn-glass'"
            @click="copyDetails"
          >
            {{ copied ? 'Скопировано' : 'Скопировать отчёт' }}
          </button>
          <div class="flex flex-wrap justify-end gap-2">
            <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" @click="close">
              Закрыть
            </button>
            <button
              v-for="action in actions"
              :key="action.index"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-[11px] px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              :class="action.index === primaryIndex ? 'btn-acc font-bold' : 'btn-glass font-semibold'"
              :disabled="launcher.isBusy || runningIndex !== null || fixedIndexes.includes(action.index)"
              @click="runAction(action)"
            >
              <svg v-if="fixedIndexes.includes(action.index)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" width="13" height="13">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>{{ runningIndex === action.index ? 'Выполняем…' : action.label }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.crash-fade-enter-active, .crash-fade-leave-active { transition: opacity 0.18s ease; }
.crash-fade-enter-from, .crash-fade-leave-to { opacity: 0; }
</style>
