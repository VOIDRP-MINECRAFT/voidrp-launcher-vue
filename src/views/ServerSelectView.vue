<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLauncherStore, type GameServer } from '../stores/launcher'
import { resolveWorldAccent, resolveWorldBanner, resolveWorldHero, resolveWorldIcon, resolveWorldTag } from '../data/worldVisuals'
import { onServerIconError } from '../services/skinFallback'
import { playSlotClick, playXpChime } from '../services/launcherSfx'

const launcher = useLauncherStore()
const router = useRouter()

const loading = ref(true)
const committing = ref(false)
const pending = ref<string | null>(null)

onMounted(async () => {
  await launcher.fetchServers()
  pending.value = launcher.selectedSlug ?? launcher.serverList.find((s) => s.isDefault)?.slug ?? launcher.serverList[0]?.slug ?? null
  loading.value = false
})

const servers = computed<GameServer[]>(() => launcher.serverList)
const pendingServer = computed(() => servers.value.find((s) => s.slug === pending.value) ?? null)

function statusOf(s: GameServer) {
  if (s.maintenance) return { label: 'Тех. работы', tone: 'maint' as const }
  return s.status?.online
    ? { label: 'Онлайн', tone: 'on' as const }
    : { label: 'Офлайн', tone: 'off' as const }
}

function whitelistLabel(mode: string) {
  if (mode === 'whitelist') return 'Вайтлист'
  if (mode === 'invite') return 'По приглашению'
  return 'Открытый вход'
}

function pick(s: GameServer) {
  playSlotClick()
  pending.value = s.slug
}

async function confirm() {
  if (!pending.value) return
  playXpChime()
  committing.value = true
  await launcher.selectServer(pending.value)
  committing.value = false
  void router.push('/home')
}

function goHome() {
  void router.push('/home')
}
</script>

<template>
  <div class="flex h-full items-center justify-center p-5">
    <div class="panel panel--strong panel--edge void-corners flex h-full max-h-[760px] w-full max-w-[960px] flex-col p-6">

      <!-- Header -->
      <div class="mb-5 flex items-start justify-between gap-4">
        <div>
          <span class="kicker">КАТАЛОГ МИРОВ · VOIDRP</span>
          <h1 class="font-display mt-1.5 text-[28px] font-extrabold leading-tight t-1">Выбор игрового сервера</h1>
          <p class="mt-1 text-sm t-2">
            У каждого мира своя сборка модов, экономика, государства и прогрессия.
          </p>
        </div>

        <button
          type="button"
          class="btn-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]"
          title="Вернуться на главную"
          @click="goHome"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Grid (p-2 -m-2 prevents overflow-y-auto from clipping active ring/glow and hover lift) -->
      <div class="min-h-0 flex-1 overflow-y-auto p-2 -m-2">
        <div v-if="loading" class="grid gap-3.5 md:grid-cols-2">
          <div v-for="n in 4" :key="n" class="h-[178px] animate-pulse rounded-[18px] border border-[var(--hairline)] bg-[var(--surface-1)]" />
        </div>

        <div v-else-if="!servers.length" class="flex h-52 items-center justify-center rounded-[18px] border border-[var(--hairline)] bg-[var(--surface-1)] p-8 text-center text-sm t-2">
          Список серверов недоступен. Проверь подключение и попробуй позже.
        </div>

        <div v-else class="grid gap-3.5 md:grid-cols-2">
          <button
            v-for="s in servers"
            :key="s.slug"
            type="button"
            class="srv-card on-dark group relative overflow-hidden rounded-[18px] border text-left transition duration-200"
            :class="{ 'is-picked': pending === s.slug }"
            :style="{ '--srv-acc': resolveWorldAccent(s) }"
            @click="pick(s)"
            @dblclick="pick(s); confirm()"
          >
            <!-- Background artwork -->
            <div
              class="srv-card__bg absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              :style="{ backgroundImage: `url(${resolveWorldBanner(s)})` }"
            />
            <div class="absolute inset-0 bg-gradient-to-r from-[#070912]/96 via-[#070912]/84 to-[#070912]/35" />

            <!-- Mini 3D Hero Guardian on the right (masked bottom, unclipped top/sides) -->
            <img
              v-if="resolveWorldHero(s)"
              :src="resolveWorldHero(s)!"
              alt=""
              class="srv-card__hero pointer-events-none select-none"
              aria-hidden="true"
            />

            <!-- Content -->
            <div class="relative z-10 flex h-full flex-col justify-between p-4">
              <!-- Top row -->
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <img
                    :src="resolveWorldIcon(s)"
                    :alt="s.name"
                    class="h-12 w-12 shrink-0 rounded-[13px] border border-white/15 bg-[#0b1020] object-cover shadow-lg"
                    @error="(e) => onServerIconError(e, s)"
                  />
                  <div class="min-w-0">
                    <span class="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/65">
                      {{ resolveWorldTag(s) }}
                    </span>
                    <div class="mt-0.5 flex items-center gap-1.5">
                      <h2 class="font-display truncate text-[16px] font-bold text-white">{{ s.name }}</h2>
                    </div>
                  </div>
                </div>

                <!-- Selection radio -->
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition"
                  :class="pending === s.slug ? 'border-transparent bg-[var(--srv-acc)] text-white shadow-[0_0_12px_var(--srv-acc)]' : 'border-white/25 bg-black/30'"
                >
                  <svg v-if="pending === s.slug" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" />
                  </svg>
                </span>
              </div>

              <!-- Description -->
              <p class="mt-2.5 line-clamp-2 text-xs leading-5 on-dark-muted">
                {{ s.description || `${s.host}${s.port !== 25565 ? ':' + s.port : ''}` }}
              </p>

              <!-- Meta pills & live status -->
              <div class="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span class="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white/85">MC {{ s.mcVersion }}</span>
                  <span class="rounded-md bg-white/10 px-2 py-0.5 text-white/70">{{ s.loader }}</span>
                  <span class="rounded-md bg-white/8 px-2 py-0.5 text-white/60">{{ whitelistLabel(s.whitelistMode) }}</span>
                  <span v-if="s.slug === launcher.selectedSlug" class="rounded-md bg-emerald-400/20 px-2 py-0.5 font-bold text-emerald-300">
                    АКТИВЕН
                  </span>
                  <span v-if="s.staffOnly" class="inline-flex items-center gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 font-bold text-amber-300" title="Виден только персоналу">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="10" height="10">
                      <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    STAFF
                  </span>
                </div>

                <div class="flex items-center gap-2 font-mono text-[10.5px]">
                  <span class="mc-ping on-dark" :class="`is-${statusOf(s).tone}`"><i></i><i></i><i></i><i></i><i></i></span>
                  <span
                    class="font-bold"
                    :class="statusOf(s).tone === 'on' ? 'text-emerald-300' : statusOf(s).tone === 'maint' ? 'text-amber-300' : 'text-rose-300'"
                  >
                    <template v-if="statusOf(s).tone === 'on' && s.status">
                      {{ s.status.playersOnline }}/{{ s.status.playersMax }}
                    </template>
                    <template v-else>{{ statusOf(s).label }}</template>
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-5 flex items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4">
        <div class="min-w-0 text-xs t-3">
          <template v-if="pendingServer">
            Выбран мир: <span class="font-bold t-1">{{ pendingServer.name }}</span>
            <span class="ml-2 font-mono text-[11px] t-3">{{ pendingServer.host }}</span>
          </template>
        </div>
        <button
          type="button"
          class="btn-play flex shrink-0 items-center gap-2 rounded-[13px] px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider"
          :disabled="!pending || committing"
          @click="confirm"
        >
          <svg v-if="committing" class="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {{ committing ? 'Переключаем…' : 'Выбрать мир' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.srv-card {
  min-height: 180px;
  border-color: rgba(255, 255, 255, 0.11);
  background: #080a12;
  cursor: pointer;
}
.srv-card:hover {
  border-color: rgba(255, 255, 255, 0.28);
  transform: translateY(-2px);
}
.srv-card.is-picked {
  border-color: var(--srv-acc, var(--acc));
  box-shadow: 0 0 0 1px var(--srv-acc, var(--acc)), 0 12px 28px rgba(0, 0, 0, 0.45);
}
.srv-card__hero {
  position: absolute;
  right: 4px;
  bottom: -14px;
  height: 156px;
  width: auto;
  z-index: 2;
  opacity: 0.34;
  object-fit: contain;
  object-position: bottom center;
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 68%, transparent 98%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 68%, transparent 98%);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
}
.srv-card:hover .srv-card__hero,
.srv-card.is-picked .srv-card__hero {
  opacity: 0.56;
  transform: translate3d(-3px, -4px, 0) scale(1.03);
}
</style>
