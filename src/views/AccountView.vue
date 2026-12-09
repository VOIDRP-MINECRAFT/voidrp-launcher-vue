<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useLauncherStore } from '../stores/launcher'
import ItemIcon from '../components/game/ItemIcon.vue'
import { primaryPlayerHeadUrl, onPlayerHeadError, localBodyFallback } from '../services/skinFallback'
import { playSlotClick } from '../services/launcherSfx'

const launcher = useLauncherStore()

const activeServer = computed(() =>
  launcher.serverList.find((s) => s.slug === launcher.selectedSlug) ?? null,
)
const bpEnabled = computed(() => {
  const f = activeServer.value?.features
  return !f || f.battlepass !== false
})
const bpMaxLevel = computed(() => launcher.bpProfile?.max_level || 120)
const bpPercent = computed(() =>
  Math.min(100, Math.round(((launcher.bpProfile?.level ?? 0) / bpMaxLevel.value) * 100)),
)
const headUrl = computed(() =>
  primaryPlayerHeadUrl(launcher.accountNickname, launcher.skin.hasSkin ? launcher.skin.headPreviewUrl : null),
)
const emailVerified = computed(() => !/не подтвержд/i.test(launcher.emailVerifiedText || ''))

type Tab = 'profile' | 'skin' | 'security'
const activeTab = ref<Tab>('profile')

const diagnosticsText = computed(() => launcher.diagnosticsText?.trim() || 'Диагностика пока пуста.')
const selectedVariant = ref<'classic' | 'slim'>('classic')
const selectedFile = ref<File | null>(null)
const fileInputEl = ref<HTMLInputElement | null>(null)
const localPreviewUrl = ref('')
const skinError = ref('')
const uploadBusy = ref(false)
const securityBusy = ref(false)

function fmtDate(value: string | null | undefined) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

function clearFileInput() {
  selectedFile.value = null
  if (localPreviewUrl.value) {
    URL.revokeObjectURL(localPreviewUrl.value)
    localPreviewUrl.value = ''
  }
  if (fileInputEl.value) fileInputEl.value.value = ''
}

function onFileChange(e: Event) {
  skinError.value = ''
  const file = (e.target as HTMLInputElement)?.files?.[0] ?? null
  if (!file) {
    clearFileInput()
    return
  }
  if (!file.type.includes('png') && !file.name.toLowerCase().endsWith('.png')) {
    skinError.value = 'Нужен файл формата PNG (64×64 или 64×32).'
    clearFileInput()
    return
  }
  const url = URL.createObjectURL(file)
  const probe = new Image()
  probe.onload = () => {
    const valid = (probe.naturalWidth === 64 && probe.naturalHeight === 64) || (probe.naturalWidth === 64 && probe.naturalHeight === 32)
    if (!valid) {
      skinError.value = `Неверный размер ${probe.naturalWidth}×${probe.naturalHeight}. Требуется 64×64 или 64×32.`
      URL.revokeObjectURL(url)
      clearFileInput()
      return
    }
    if (localPreviewUrl.value) URL.revokeObjectURL(localPreviewUrl.value)
    selectedFile.value = file
    localPreviewUrl.value = url
  }
  probe.onerror = () => {
    skinError.value = 'Не удалось прочитать изображение PNG.'
    URL.revokeObjectURL(url)
    clearFileInput()
  }
  probe.src = url
}

async function saveSkin() {
  if (!selectedFile.value) return
  uploadBusy.value = true
  try {
    await launcher.uploadSkin(selectedFile.value, selectedVariant.value)
    clearFileInput()
  } finally {
    uploadBusy.value = false
  }
}

async function removeSkin() {
  uploadBusy.value = true
  try {
    await launcher.deleteSkin()
    clearFileInput()
  } finally {
    uploadBusy.value = false
  }
}

async function revokeOtherSessions() {
  securityBusy.value = true
  try {
    await launcher.revokeOtherSessions()
  } finally {
    securityBusy.value = false
  }
}

onBeforeUnmount(() => {
  if (localPreviewUrl.value) URL.revokeObjectURL(localPreviewUrl.value)
})

const tabs: { key: Tab; label: string }[] = [
  { key: 'profile',  label: 'Профиль' },
  { key: 'skin',     label: 'Скин' },
  { key: 'security', label: 'Безопасность' },
]
</script>

<template>
  <div class="max-w-[860px] space-y-4">
    <!-- Tabs -->
    <div class="flex gap-1 rounded-[15px] border border-[var(--hairline)] bg-[var(--surface-1)] p-1">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        class="flex-1 rounded-[11px] py-2 text-xs font-bold transition"
        :class="activeTab === t.key
          ? 'bg-[rgba(var(--acc-rgb),0.18)] t-acc shadow-[inset_0_0_0_1px_rgba(var(--acc-rgb),0.32)]'
          : 't-3 hover:t-1'"
        @click="playSlotClick(); activeTab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- PROFILE -->
    <template v-if="activeTab === 'profile'">
      <section class="v-card p-5">
        <div class="flex items-center gap-4">
          <div class="mc-slot h-[66px] w-[66px] shrink-0 overflow-hidden">
            <img
              :src="headUrl"
              alt=""
              class="item-icon h-12 w-12 rounded-[6px]"
              draggable="false"
              @error="(e) => onPlayerHeadError(e, launcher.accountNickname)"
            />
          </div>
          <div class="min-w-0 flex-1">
            <span class="kicker">ПРОФИЛЬ ИГРОКА</span>
            <p class="font-display mt-0.5 truncate text-[24px] font-extrabold leading-tight t-1">{{ launcher.accountNickname }}</p>
            <p class="mt-0.5 truncate text-xs t-2">
              {{ launcher.accountMeta.login }}<template v-if="launcher.accountMeta.email"> · {{ launcher.accountMeta.email }}</template>
            </p>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-2 text-xs">
          <span
            class="rounded-full border px-3 py-1 font-semibold"
            :class="emailVerified
              ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-500'
              : 'border-amber-500/30 bg-amber-500/12 text-amber-500'"
          >
            {{ launcher.emailVerifiedText || (emailVerified ? 'Почта подтверждена' : 'Почта не подтверждена') }}
          </span>
          <button
            type="button"
            class="btn-glass rounded-full px-3 py-1 text-xs font-semibold"
            @click="activeTab = 'security'"
          >
            Активных входов: {{ launcher.security.activeRefreshSessions }}
          </button>
        </div>
      </section>

      <!-- Battle Pass -->
      <section v-if="bpEnabled" class="v-card p-5">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="font-display text-[17px] font-bold t-1">Боевой пропуск</p>
            <p v-if="launcher.bpProfile" class="mt-0.5 truncate text-xs t-3">
              {{ launcher.bpProfile.season_name || `Сезон ${launcher.bpProfile.season ?? ''}` }}
            </p>
          </div>
          <span
            v-if="launcher.bpProfile?.has_premium"
            class="shrink-0 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-0.5 font-mono text-[11px] font-bold text-amber-400"
          >
            ПРЕМИУМ
          </span>
          <span v-else-if="launcher.bpProfile" class="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-0.5 font-mono text-[11px] t-3">
            Базовый
          </span>
        </div>

        <div v-if="launcher.bpProfile" class="mt-4">
          <div class="flex items-end gap-4">
            <div class="mc-slot h-[58px] w-[58px] shrink-0"><ItemIcon name="experience_bottle" :size="38" /></div>
            <div class="min-w-0 flex-1">
              <div class="mb-2 flex items-baseline justify-between gap-3">
                <p>
                  <span class="font-display text-[28px] font-extrabold leading-none t-1">{{ launcher.bpProfile.level }}</span>
                  <span class="ml-1.5 text-xs t-3">уровень из {{ bpMaxLevel }}</span>
                </p>
                <span class="font-mono text-xs tabular-nums t-3">{{ launcher.bpProfile.xp.toLocaleString('ru-RU') }} XP</span>
              </div>
              <div class="xp-bar" :class="{ 'xp-bar--gold': launcher.bpProfile.has_premium }">
                <div class="xp-bar__fill" :style="{ width: bpPercent + '%' }"></div>
              </div>
            </div>
          </div>
          <p v-if="launcher.bpProfile.has_premium && launcher.bpProfile.premium_expires_at" class="mt-3 text-xs text-amber-500">
            Премиум активен до {{ fmtDate(launcher.bpProfile.premium_expires_at) }}
          </p>
        </div>

        <p v-else class="mt-3 text-xs t-3">Зайди на сервер — здесь появится твой уровень и накопленный опыт.</p>
      </section>

      <!-- Diagnostics -->
      <details class="v-card group p-5">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-3">
          <span>
            <span class="block text-sm font-bold t-1">Технический журнал</span>
            <span class="block text-xs t-3">Диагностика лаунчера — пригодится для обращения в поддержку</span>
          </span>
          <svg class="h-4 w-4 t-3 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </summary>
        <div class="mt-4 flex justify-end">
          <button type="button" class="btn-glass rounded-[10px] px-3 py-1.5 text-xs font-semibold" @click="launcher.clearDiagnostics()">
            Очистить журнал
          </button>
        </div>
        <pre class="mt-2 max-h-[220px] overflow-auto whitespace-pre-wrap break-all rounded-[12px] border border-[var(--hairline)] bg-[var(--input-bg)] p-3.5 font-mono text-[11px] leading-5 t-2">{{ diagnosticsText }}</pre>
      </details>
    </template>

    <!-- SKIN -->
    <template v-else-if="activeTab === 'skin'">
      <section class="v-card p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold t-1">Игровой скин</p>
            <p class="mt-0.5 text-xs t-3">Загрузи PNG 64×64 (или 64×32). Сервер применит его автоматически.</p>
          </div>
          <p class="shrink-0 font-mono text-[11px] t-3">{{ fmtDate(launcher.skin.updatedAt) }}</p>
        </div>

        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <!-- Previews -->
          <div class="space-y-3">
            <div class="v-subcard flex h-[126px] items-center justify-center p-3">
              <img
                :src="headUrl"
                alt="head"
                class="item-icon max-h-[96px] max-w-[96px] rounded-[10px] object-contain"
                @error="(e) => onPlayerHeadError(e, launcher.accountNickname)"
              />
            </div>
            <div class="v-subcard flex h-[176px] items-center justify-center p-3">
              <img
                :src="localPreviewUrl || launcher.skin.bodyPreviewUrl || localBodyFallback(launcher.accountNickname, 'right')"
                alt="body"
                class="item-icon max-h-[150px] object-contain"
              />
            </div>
          </div>

          <!-- Controls -->
          <div class="space-y-3">
            <div class="v-subcard p-3.5">
              <p class="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] t-3">Файл PNG</p>
              <input
                ref="fileInputEl"
                type="file"
                accept=".png,image/png"
                class="w-full text-xs t-2 file:mr-3 file:rounded-lg file:border-0 file:bg-[rgba(var(--acc-rgb),0.18)] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[var(--acc-soft)] hover:file:bg-[rgba(var(--acc-rgb),0.28)]"
                @change="onFileChange"
              />
              <p v-if="skinError" class="mt-2 text-xs font-medium text-rose-500">{{ skinError }}</p>
            </div>

            <div class="v-subcard p-3.5">
              <p class="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] t-3">Модель рук</p>
              <select v-model="selectedVariant" class="input-modern h-10 w-full rounded-[10px] px-3 text-xs font-semibold">
                <option value="classic">Classic (широкие руки 4px)</option>
                <option value="slim">Slim / Alex (тонкие руки 3px)</option>
              </select>
            </div>

            <div class="flex flex-col gap-2">
              <button
                type="button"
                class="btn-acc rounded-[12px] px-4 py-2.5 text-xs font-bold uppercase tracking-wider"
                :disabled="uploadBusy || !selectedFile"
                @click="saveSkin"
              >
                {{ uploadBusy ? 'Сохраняем…' : 'Сохранить скин' }}
              </button>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="btn-glass rounded-[11px] px-3 py-2 text-xs font-semibold"
                  :disabled="uploadBusy"
                  @click="launcher.refreshSkin()"
                >
                  Обновить
                </button>
                <button
                  type="button"
                  class="rounded-[11px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20 disabled:opacity-45"
                  :disabled="uploadBusy || !launcher.skin.hasSkin"
                  @click="removeSkin"
                >
                  Удалить скин
                </button>
              </div>
            </div>

            <div class="v-subcard grid grid-cols-2 gap-2 p-3 font-mono text-xs">
              <div>
                <p class="text-[9.5px] uppercase tracking-wider t-3">Статус</p>
                <p class="mt-0.5 font-bold t-1">{{ launcher.skin.hasSkin ? 'Активен' : 'Стандартный' }}</p>
              </div>
              <div>
                <p class="text-[9.5px] uppercase tracking-wider t-3">Размер</p>
                <p class="mt-0.5 font-bold t-1">{{ launcher.skin.width || 64 }}×{{ launcher.skin.height || 64 }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- SECURITY -->
    <template v-else-if="activeTab === 'security'">
      <section class="v-card p-5">
        <p class="text-sm font-bold t-1">Защита аккаунта</p>

        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div class="v-subcard p-4">
            <p class="font-mono text-[10px] font-bold uppercase tracking-wider t-3">Режим входа</p>
            <p class="mt-1.5 text-sm font-semibold t-1">
              {{ launcher.security.mustUseLauncher ? 'Только через лаунчер' : 'Лаунчер и legacy-вход' }}
            </p>
          </div>
          <div class="v-subcard p-4">
            <p class="font-mono text-[10px] font-bold uppercase tracking-wider t-3">Legacy-доступ</p>
            <p class="mt-1.5 text-sm font-semibold t-1">
              <span v-if="launcher.security.legacyReady">Настроен и готов</span>
              <span v-else-if="launcher.security.legacyHashPresent">Хэш есть, настройка не завершена</span>
              <span v-else>Не настроен</span>
            </p>
          </div>
        </div>

        <div class="mt-5 flex flex-wrap gap-2">
          <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="securityBusy" @click="launcher.openExternal(launcher.links.verifyEmailUrl)">
            Подтвердить почту
          </button>
          <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="securityBusy" @click="launcher.openExternal(launcher.links.forgotPasswordUrl)">
            Сменить пароль
          </button>
          <button
            type="button"
            class="rounded-[11px] border border-amber-500/30 bg-amber-500/12 px-4 py-2 text-xs font-bold text-amber-500 transition hover:bg-amber-500/20 disabled:opacity-45"
            :disabled="securityBusy"
            @click="revokeOtherSessions"
          >
            {{ securityBusy ? 'Завершаем…' : 'Завершить другие сессии' }}
          </button>
          <button
            type="button"
            class="rounded-[11px] border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-500 transition hover:bg-rose-500/20"
            @click="launcher.logout()"
          >
            Выйти из аккаунта
          </button>
        </div>
      </section>
    </template>
  </div>
</template>
