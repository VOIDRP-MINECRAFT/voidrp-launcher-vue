<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useLauncherStore, type CrashAction, type PreflightWarning } from '../stores/launcher'

const launcher = useLauncherStore()
const router = useRouter()
const open = computed(() => launcher.preflightOpen)
const warnings = computed<PreflightWarning[]>(() => launcher.preflightWarnings)
const mute = ref(false)

watch(open, (value) => { if (value) mute.value = false })

const hasCritical = computed(() => warnings.value.some((w) => w.severity === 'critical'))
const canMute = computed(() => warnings.value.some((w) => w.severity !== 'critical'))

const tone: Record<PreflightWarning['severity'], { box: string; title: string }> = {
  critical: { box: 'border-rose-500/35 bg-rose-500/10', title: 'text-rose-500' },
  warning:  { box: 'border-amber-500/35 bg-amber-500/10', title: 'text-amber-500' },
  info:     { box: 'border-sky-500/35 bg-sky-500/10', title: 'text-sky-500' },
}

async function runAction(action: CrashAction) {
  if (action.type === 'open_settings') {
    launcher.closePreflight()
    await router.push('/settings')
  } else if (action.type === 'show_crash') {
    launcher.closePreflight()
    await launcher.restoreCrash()
  }
}
</script>

<template>
  <Transition name="preflight-fade">
    <div
      v-if="open"
      class="fixed inset-x-0 bottom-0 top-[36px] z-[190] flex items-center justify-center p-6"
      style="background: rgba(4, 6, 12, 0.72); backdrop-filter: blur(8px);"
      @click.self="launcher.closePreflight()"
    >
      <div class="panel panel--strong panel--edge void-corners w-full max-w-[540px] overflow-hidden">
        <div class="px-6 pt-6">
          <span class="kicker">ПРОВЕРКА СИСТЕМЫ</span>
          <h2 class="font-display mt-1 text-lg font-extrabold leading-tight t-1">Перед запуском</h2>
          <p class="mt-1 text-xs leading-5 t-2">
            Лаунчер нашёл проблемы, из-за которых игра может упасть. Лучше исправить их сейчас.
          </p>
        </div>

        <div class="flex flex-col gap-3 px-6 pt-4">
          <div
            v-for="warning in warnings"
            :key="warning.id"
            class="rounded-[13px] border p-4"
            :class="(tone[warning.severity] ?? tone.warning).box"
          >
            <p class="text-[13px] font-bold" :class="(tone[warning.severity] ?? tone.warning).title">{{ warning.title }}</p>
            <p class="mt-1 text-xs leading-5 t-1">{{ warning.message }}</p>
            <div v-if="warning.actions.length" class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="action in warning.actions"
                :key="action.index"
                type="button"
                class="btn-glass rounded-[10px] px-3 py-1.5 text-xs font-semibold"
                @click="runAction(action)"
              >
                {{ action.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 px-6 pb-6 pt-5">
          <label v-if="canMute" class="flex cursor-pointer items-center gap-2 text-xs t-2">
            <input v-model="mute" type="checkbox" class="accent-[var(--acc)]" />
            Больше не предупреждать
          </label>
          <span v-else></span>
          <div class="flex gap-2">
            <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" @click="launcher.closePreflight()">
              Отмена
            </button>
            <button
              type="button"
              class="rounded-[11px] px-4 py-2 text-xs font-bold"
              :class="hasCritical ? 'btn-glass' : 'btn-acc'"
              :disabled="launcher.isBusy"
              @click="launcher.playDespitePreflight(mute)"
            >
              Всё равно запустить
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.preflight-fade-enter-active, .preflight-fade-leave-active { transition: opacity 0.18s ease; }
.preflight-fade-enter-from, .preflight-fade-leave-to { opacity: 0; }
</style>
