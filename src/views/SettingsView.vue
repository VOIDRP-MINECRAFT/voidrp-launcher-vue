<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLauncherStore, type GameLocationInfo } from '../stores/launcher'
import { LAUNCHER_THEMES } from '../theme/themes'
import { sfxEnabled, toggleSfx, playSlotClick } from '../services/launcherSfx'

const launcher = useLauncherStore()
const themes = LAUNCHER_THEMES
const memoryMb = ref(launcher.currentMemoryMb)
const totalSystemRamMb = ref<number | null>(null)
const platform = ref<string>('win32')

watch(() => launcher.currentMemoryMb, (v) => { memoryMb.value = v }, { immediate: true })

const MEMORY_MIN = 2048
const MEMORY_STEP = 512
const memoryMax = computed(() => {
  if (!totalSystemRamMb.value) return 16384
  const safeMax = Math.floor((totalSystemRamMb.value * 0.75) / 512) * 512
  return Math.max(4096, Math.min(32768, safeMax))
})

const memoryGb = computed(() => (memoryMb.value / 1024).toFixed(1))
const totalSystemRamGb = computed(() =>
  totalSystemRamMb.value ? (totalSystemRamMb.value / 1024).toFixed(0) : null,
)
const pathExample = computed(() =>
  platform.value === 'win32' ? 'D:\\Games\\VoidRP' : '/home/user/Games/VoidRP',
)

const presets = computed(() =>
  [
    { label: '4 GB', mb: 4096 },
    { label: '6 GB', mb: 6144 },
    { label: '8 GB', mb: 8192 },
    { label: '12 GB', mb: 12288 },
  ].filter((p) => p.mb <= memoryMax.value),
)

function increase() { memoryMb.value = Math.min(memoryMax.value, memoryMb.value + MEMORY_STEP) }
function decrease() { memoryMb.value = Math.max(MEMORY_MIN, memoryMb.value - MEMORY_STEP) }

// ── Shell updates live feedback ────────────────────────────────────────────
const updateBusy = ref(false)
const updateMessage = ref('')
const updateAvailable = ref(false)
const updatePercent = ref(0)
let offUpdater: (() => void) | null = null

async function onCheckUpdates() {
  updateBusy.value = true
  try {
    const res = await launcher.checkShellUpdates()
    if (res?.message) updateMessage.value = res.message
  } finally {
    updateBusy.value = false
  }
}

async function onInstallUpdate() {
  updateBusy.value = true
  try {
    const res = await launcher.installShellUpdate()
    if (res?.message) updateMessage.value = res.message
  } finally {
    updateBusy.value = false
  }
}

// ── Game files location ────────────────────────────────────────────────────
const location = ref<GameLocationInfo | null>(null)
const pendingPath = ref<string | null>(null)
const moveFiles = ref(true)
const sizeLoading = ref(false)

function formatGb(bytes: number | null | undefined) {
  if (bytes == null) return '—'
  return `${(bytes / 1024 ** 3).toFixed(1)} ГБ`
}

async function loadLocation(includeSize = false) {
  if (includeSize) sizeLoading.value = true
  const info = await launcher.getGameLocation(includeSize)
  if (info) location.value = info
  sizeLoading.value = false
}

async function pickFolder() {
  const chosen = await launcher.selectDirectory(location.value?.currentRoot || '')
  if (!chosen) return
  pendingPath.value = chosen
  moveFiles.value = true
  void loadLocation(true)
}

function resetToDefault() {
  pendingPath.value = ''
  moveFiles.value = true
  void loadLocation(true)
}

async function confirmMove() {
  if (pendingPath.value === null) return
  const response = await launcher.changeGameLocation(pendingPath.value || null, moveFiles.value)
  if (response?.ok) pendingPath.value = null
  void loadLocation()
}

onMounted(async () => {
  void loadLocation()
  const desktop = window.desktop
  if (desktop?.getSystemInfo) {
    try {
      const info = await desktop.getSystemInfo()
      if (info?.totalMemoryMb) totalSystemRamMb.value = info.totalMemoryMb
      if (info?.platform) platform.value = info.platform
    } catch { /* ignore */ }
  }
  offUpdater = desktop?.onUpdaterStatus?.((st) => {
    if (st?.message) updateMessage.value = st.message
    updateAvailable.value = Boolean(st?.available)
    updatePercent.value = Math.round(st?.progressPercent ?? 0)
  }) ?? null
})

onBeforeUnmount(() => {
  offUpdater?.()
})

const folderActions = [
  { label: 'Папка логов',    action: () => launcher.openPath(launcher.logsDirectory) },
  { label: 'Папка лаунчера', action: () => launcher.openPath(launcher.dataDirectory)  },
  { label: 'Папка игры',     action: () => launcher.openPath(launcher.gameDirectory)  },
]
</script>

<template>
  <div class="max-w-[820px] space-y-4">
    <div>
      <span class="kicker">КОНФИГУРАЦИЯ</span>
      <h1 class="font-display mt-1 text-[26px] font-extrabold leading-tight t-1">Настройки</h1>
    </div>

    <!-- Theme & Audio -->
    <section class="v-card p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="text-sm font-bold t-1">Тема оформления и звук</p>
          <p class="mt-0.5 text-xs t-3">Палитра применяется мгновенно ко всему интерфейсу.</p>
        </div>

        <button
          type="button"
          class="btn-glass inline-flex items-center gap-2 rounded-[11px] px-3 py-1.5 text-xs font-semibold"
          @click="toggleSfx()"
        >
          <span class="h-2 w-2 rounded-full" :class="sfxEnabled ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-[var(--text-3)]'" />
          Звуки UI: {{ sfxEnabled ? 'Вкл' : 'Выкл' }}
        </button>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <button
          v-for="t in themes"
          :key="t.id"
          type="button"
          class="flex items-center gap-3 rounded-[14px] border p-3 text-left transition"
          :class="launcher.themeId === t.id
            ? 'border-[var(--acc)] bg-[rgba(var(--acc-rgb),0.12)]'
            : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:border-[var(--hairline-strong)] hover:bg-[var(--surface-2)]'"
          @click="playSlotClick(); launcher.setTheme(t.id)"
        >
          <span
            class="h-8 w-8 shrink-0 rounded-full ring-2 ring-[var(--hairline-strong)]"
            :style="{ backgroundImage: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }"
          ></span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[13px] font-bold t-1">{{ t.name }}</span>
            <span class="block truncate text-[10.5px] t-3">{{ launcher.themeId === t.id ? 'Активна' : t.subtitle }}</span>
          </span>
          <svg
            v-if="launcher.themeId === t.id"
            class="h-4 w-4 shrink-0 t-acc"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>
    </section>

    <!-- Memory -->
    <section class="v-card p-5">
      <div class="flex items-start justify-between gap-4">
        <div>
          <p class="text-sm font-bold t-1">Оперативная память (RAM)</p>
          <p class="mt-0.5 text-xs t-3">
            Рекомендуется 4–8 GB.
            <template v-if="totalSystemRamGb">Всего на ПК: <strong class="t-2">{{ totalSystemRamGb }} GB</strong>.</template>
          </p>
        </div>
        <div class="text-right">
          <p class="font-display text-2xl font-extrabold tabular-nums t-1">{{ memoryGb }} <span class="text-xs font-semibold t-3">GB</span></p>
          <p class="font-mono text-[10.5px] t-3">{{ memoryMb }} MB</p>
        </div>
      </div>

      <!-- Interactive Slider -->
      <div class="mt-4">
        <input
          v-model.number="memoryMb"
          type="range"
          :min="MEMORY_MIN"
          :max="memoryMax"
          :step="MEMORY_STEP"
          class="void-range"
        />
        <div class="mt-1.5 flex justify-between font-mono text-[10px] t-3">
          <span>{{ (MEMORY_MIN / 1024).toFixed(0) }} GB</span>
          <span>{{ (memoryMax / 1024).toFixed(0) }} GB</span>
        </div>
      </div>

      <!-- Fine controls + presets -->
      <div class="mt-3.5 flex flex-wrap items-center gap-2">
        <button type="button" class="btn-glass flex h-9 w-9 items-center justify-center rounded-[10px] text-base font-bold" @click="decrease">−</button>
        <button type="button" class="btn-glass flex h-9 w-9 items-center justify-center rounded-[10px] text-base font-bold" @click="increase">+</button>

        <div class="mx-1 h-5 w-px bg-[var(--hairline)]" />

        <button
          v-for="p in presets"
          :key="p.mb"
          type="button"
          class="rounded-[10px] border px-3 py-1.5 font-mono text-xs font-bold transition"
          :class="memoryMb === p.mb
            ? 'border-[var(--acc)] bg-[rgba(var(--acc-rgb),0.16)] t-acc'
            : 'border-[var(--hairline)] bg-[var(--surface-1)] t-2 hover:bg-[var(--surface-2)] hover:t-1'"
          @click="playSlotClick(); memoryMb = p.mb"
        >
          {{ p.label }}
        </button>

        <div class="ml-auto flex gap-2">
          <button
            type="button"
            class="btn-acc rounded-[11px] px-4 py-2 text-xs font-bold"
            :disabled="launcher.isBusy"
            @click="launcher.saveMemory(memoryMb)"
          >
            Сохранить
          </button>
          <button
            type="button"
            class="btn-glass rounded-[11px] px-3.5 py-2 text-xs font-semibold"
            :disabled="launcher.isBusy"
            @click="launcher.resetMemory()"
          >
            Сбросить
          </button>
        </div>
      </div>
    </section>

    <!-- Updates -->
    <section class="v-card p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="text-sm font-bold t-1">Обновление лаунчера</p>
          <p class="mt-0.5 text-xs t-3">
            Текущая версия: <span class="font-mono font-bold t-2">v{{ launcher.launcherVersionText }}</span>. Проверка также идёт автоматически при запуске.
          </p>
        </div>
        <span
          v-if="updateAvailable"
          class="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400"
        >
          Доступно обновление
        </span>
      </div>

      <p v-if="updateMessage" class="mt-3 rounded-[11px] border border-[var(--hairline)] bg-[var(--surface-1)] px-3.5 py-2 text-xs t-2">
        {{ updateMessage }}<template v-if="updatePercent > 0 && updatePercent < 100"> · {{ updatePercent }}%</template>
      </p>

      <div class="mt-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold"
          :disabled="updateBusy"
          @click="onCheckUpdates"
        >
          {{ updateBusy ? 'Проверяем…' : 'Проверить обновления' }}
        </button>
        <button
          type="button"
          class="rounded-[11px] px-4 py-2 text-xs font-bold"
          :class="updateAvailable ? 'btn-acc' : 'btn-glass'"
          :disabled="updateBusy"
          @click="onInstallUpdate"
        >
          Установить обновление
        </button>
      </div>
    </section>

    <!-- Game files location -->
    <section class="v-card p-5">
      <p class="text-sm font-bold t-1">Папка с файлами игры</p>
      <p class="mt-0.5 text-xs t-3">
        Моды, ресурсы и Java можно перенести на другой диск. Путь лучше выбирать латиницей, например <span class="font-mono t-2">{{ pathExample }}</span>.
      </p>

      <div class="mt-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface-1)] px-3.5 py-2.5">
        <p class="break-all font-mono text-[12px] t-1">{{ location?.currentRoot || '…' }}</p>
        <p class="mt-1 text-[11px] t-3">
          {{ location?.isCustom ? 'Своя папка' : 'Папка по умолчанию' }} · свободно на диске {{ formatGb(location?.freeBytes) }}
        </p>
      </div>

      <div v-if="pendingPath !== null" class="mt-3 rounded-[13px] border border-[var(--acc)] bg-[rgba(var(--acc-rgb),0.08)] p-3.5">
        <p class="text-xs font-bold t-1">
          {{ pendingPath ? 'Новая папка:' : 'Вернуть в папку по умолчанию:' }}
          <span class="break-all font-mono font-normal t-2">{{ pendingPath || location?.defaultRoot }}</span>
        </p>
        <label class="mt-2 flex cursor-pointer items-center gap-2 text-xs t-2">
          <input v-model="moveFiles" type="checkbox" class="accent-[var(--acc)]" />
          Перенести уже скачанные файлы
          <span class="t-3">({{ sizeLoading ? 'считаем размер…' : formatGb(location?.sizeBytes) }})</span>
        </label>
        <p v-if="!moveFiles" class="mt-1 text-[11px] t-3">
          Лаунчер просто начнёт использовать эту папку: если в ней уже есть клиент — подхватит его, иначе скачает сборку заново.
        </p>
        <p v-if="launcher.isBusy && launcher.progress.visible" class="mt-2 font-mono text-[11px] t-2">{{ launcher.progress.details }}</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" class="btn-acc rounded-[11px] px-4 py-2 text-xs font-bold" :disabled="launcher.isBusy" @click="confirmMove">
            {{ launcher.isBusy ? 'Переносим…' : moveFiles ? 'Перенести' : 'Сменить папку' }}
          </button>
          <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="launcher.isBusy" @click="pendingPath = null">
            Отмена
          </button>
        </div>
      </div>

      <div v-else class="mt-3.5 flex flex-wrap gap-2">
        <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="launcher.isBusy" @click="pickFolder">
          Выбрать другую папку
        </button>
        <button v-if="location?.isCustom" type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="launcher.isBusy" @click="resetToDefault">
          Вернуть по умолчанию
        </button>
      </div>
    </section>

    <!-- Service actions -->
    <section class="v-card p-5">
      <p class="text-sm font-bold t-1">Служебные действия</p>
      <div class="mt-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold"
          :disabled="launcher.isBusy"
          @click="launcher.repair()"
        >
          Починить клиент
        </button>
        <button
          v-for="f in folderActions"
          :key="f.label"
          type="button"
          class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold"
          @click="f.action()"
        >
          {{ f.label }}
        </button>
      </div>
    </section>
  </div>
</template>
