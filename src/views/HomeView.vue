<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useLauncherStore, type GameServer } from '../stores/launcher'
import { resolveWorldAccent, resolveWorldBanner, resolveWorldHero, resolveWorldIcon, resolveWorldTag } from '../data/worldVisuals'
import { onServerIconError } from '../services/skinFallback'
import { playSlotClick, playXpChime } from '../services/launcherSfx'

const launcher = useLauncherStore()
const copiedIp = ref(false)
const parallax = ref({ x: 0, y: 0 })

const servers = computed<GameServer[]>(() => launcher.serverList)
const activeServer = computed(
  () => servers.value.find((s) => s.slug === launcher.selectedSlug) ?? servers.value.find((s) => s.isDefault) ?? servers.value[0] ?? null,
)
const stageServers = computed<GameServer[]>(() =>
  servers.value.length ? servers.value : (activeServer.value ? [activeServer.value] : []),
)

const bannerUrl = computed(() => resolveWorldBanner(activeServer.value))
const heroUrl = computed(() => resolveWorldHero(activeServer.value))
const iconUrl = computed(() => resolveWorldIcon(activeServer.value))
const worldTag = computed(() => resolveWorldTag(activeServer.value))
const worldAccent = computed(() => resolveWorldAccent(activeServer.value))

function feat(key: string) {
  const f = activeServer.value?.features
  return !f || f[key] !== false
}

const serverAddress = computed(() => {
  const s = activeServer.value
  if (!s) return 'void-rp.ru'
  return s.port && s.port !== 25565 ? `${s.host}:${s.port}` : s.host
})

const online = computed(() => activeServer.value?.status?.online ?? null)
const maintenance = computed(() => activeServer.value?.maintenance ?? false)
const maintenanceBlocks = computed(
  () => maintenance.value && !launcher.accountIsAdmin && !activeServer.value?.canJoinMaintenance,
)
const canPlay = computed(() => !launcher.isBusy && online.value !== false && !maintenanceBlocks.value)

const playLabel = computed(() => {
  if (launcher.isBusy) {
    const pct = Math.round(launcher.progress?.percent || 0)
    return pct > 0 && pct < 100 ? `Загрузка ${pct}%` : 'Подготовка…'
  }
  if (online.value === false) return 'Сервер офлайн'
  if (maintenanceBlocks.value) return 'Тех. работы'
  if (maintenance.value) return 'Играть · тех. работы'
  return 'Играть сейчас'
})

const formattedBalance = computed(() =>
  new Intl.NumberFormat('ru-RU').format(Math.floor(Number(launcher.walletBalance ?? 0))),
)

// Subtle GPU-composited voxel embers floating upward across the world backdrop
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 37) % 86)}%`,
  size: `${3 + (i % 3) * 1.5}px`,
  delay: `${-((i * 1.35) % 11)}s`,
  duration: `${8 + (i % 5) * 2.2}s`,
}))

function onStageMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5
  const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5
  parallax.value = { x: nx, y: ny }
}

function onStageLeave() {
  parallax.value = { x: 0, y: 0 }
}

function selectServer(slug: string) {
  if (slug !== launcher.selectedSlug) {
    playSlotClick()
    void launcher.selectServer(slug)
  }
}

function handlePlay() {
  playXpChime()
  void launcher.requestPlay()
}

async function copyIp() {
  try {
    await navigator.clipboard.writeText(serverAddress.value)
    playXpChime()
    copiedIp.value = true
    setTimeout(() => { copiedIp.value = false }, 1800)
  } catch { /* ignore */ }
}

function openGameFolder() {
  if (launcher.gameDirectory) void launcher.openPath(launcher.gameDirectory)
}
</script>

<template>
  <div
    class="home-stage on-dark relative flex w-full flex-1 flex-col overflow-hidden"
    :style="{ '--w-acc': worldAccent }"
    @mousemove="onStageMove"
    @mouseleave="onStageLeave"
  >
    <!-- Layer 1: Pre-decoded stacked background artworks with smooth parallax & crossfade -->
    <div
      class="home-stage__bg-wrap absolute inset-0"
      :style="{ transform: `translate3d(${(-parallax.x * 14).toFixed(1)}px, ${(-parallax.y * 10).toFixed(1)}px, 0) scale(1.06)` }"
    >
      <template v-if="stageServers.length">
        <div
          v-for="s in stageServers"
          :key="s.slug"
          class="home-stage__bg-layer"
          :class="{ 'is-active': activeServer?.slug === s.slug }"
          :style="{ backgroundImage: `url(${resolveWorldBanner(s)})` }"
        />
      </template>
      <div
        v-else
        class="home-stage__bg-layer is-active"
        :style="{ backgroundImage: `url(${bannerUrl})` }"
      />
    </div>

    <!-- Layer 2: Cinematic grading + voxel grid + accent portal aura -->
    <div class="absolute inset-0 bg-gradient-to-r from-[#05070f]/95 via-[#060914]/65 to-[#05070f]/30" />
    <div class="absolute inset-0 bg-gradient-to-t from-[#05070f] via-[#05070f]/45 to-transparent" />
    <div class="home-stage__grid" aria-hidden="true" />
    <div class="home-stage__glow" aria-hidden="true" />

    <!-- Layer 3: Floating voxel embers (GPU-composited, 0 CPU overhead) -->
    <div class="pointer-events-none absolute inset-0 z-[2] overflow-hidden" aria-hidden="true">
      <span
        v-for="e in EMBERS"
        :key="e.id"
        class="home-ember"
        :style="{
          left: e.left,
          width: e.size,
          height: e.size,
          animationDelay: e.delay,
          animationDuration: e.duration,
        }"
      />
    </div>

    <!-- Layer 4: Pre-decoded stacked 3D Voxel Hero Guardians (no Vue Transition deadlock, unclipped 360° glow) -->
    <div
      class="home-hero-anchor pointer-events-none select-none"
      :style="{ transform: `translate3d(${(parallax.x * 16).toFixed(1)}px, ${(parallax.y * 8).toFixed(1)}px, 0)` }"
      aria-hidden="true"
    >
      <div class="home-hero-aura" />
      <div class="home-hero-float">
        <template v-if="stageServers.length">
          <div
            v-for="s in stageServers"
            :key="s.slug"
            class="home-hero-slot"
            :class="{ 'is-active': activeServer?.slug === s.slug }"
            :style="{ '--slot-acc': resolveWorldAccent(s) }"
          >
            <img
              v-if="resolveWorldHero(s)"
              :src="resolveWorldHero(s)!"
              alt=""
              class="home-hero-img"
            />
          </div>
        </template>
        <div
          v-else-if="heroUrl"
          class="home-hero-slot is-active"
          :style="{ '--slot-acc': worldAccent }"
        >
          <img :src="heroUrl" alt="" class="home-hero-img" />
        </div>
      </div>
    </div>

    <!-- Layer 5: Foreground Interactive Content (z-10, always above hero's masked bottom edge) -->
    <div class="relative z-10 flex flex-1 flex-col justify-between p-6">

      <!-- Top Bar: World Switcher + Quick Telemetry Chips -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <template v-if="servers.length > 1">
            <button
              v-for="s in servers"
              :key="s.slug"
              type="button"
              class="world-tab"
              :class="{ 'is-active': activeServer?.slug === s.slug }"
              :style="{ '--t-acc': resolveWorldAccent(s) }"
              @click="selectServer(s.slug)"
            >
              <img
                :src="resolveWorldIcon(s)"
                :alt="s.name"
                class="h-6 w-6 shrink-0 rounded-md object-cover"
                @error="(e) => onServerIconError(e, s)"
              />
              <span class="max-w-[132px] truncate text-xs font-bold">{{ s.name }}</span>
              <svg
                v-if="s.staffOnly"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="11" height="11"
                class="text-amber-300"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span
                class="h-1.5 w-1.5 shrink-0 rounded-full"
                :class="s.maintenance ? 'bg-amber-400' : s.status?.online ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-white/30'"
              />
            </button>
          </template>
          <RouterLink
            v-else
            to="/servers"
            class="world-tab is-active"
            :style="{ '--t-acc': worldAccent }"
            @click="playSlotClick()"
          >
            <img :src="iconUrl" :alt="activeServer?.name || 'VoidRP'" class="h-6 w-6 shrink-0 rounded-md object-cover" @error="(e) => onServerIconError(e, activeServer)" />
            <span class="text-xs font-bold">{{ activeServer?.name || 'VoidRP' }}</span>
            <span class="font-mono text-[10px] opacity-65">· миры</span>
          </RouterLink>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <RouterLink
            v-if="feat('economy')"
            to="/overview"
            class="home-chip"
            title="Баланс и карточка игрока"
          >
            <span class="h-2 w-2 rounded-[2px] bg-[#f5c351] shadow-[0_0_6px_rgba(245,195,81,0.7)]" />
            <span class="font-mono text-[11px] font-bold text-[#fde68a]">{{ formattedBalance }} ₽</span>
          </RouterLink>

          <RouterLink
            to="/settings"
            class="home-chip"
            title="Настройки выделенной памяти"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" />
            </svg>
            <span class="font-mono text-[11px] font-semibold">RAM {{ launcher.currentMemoryText || '4.0 GB' }}</span>
          </RouterLink>

          <button
            v-if="launcher.gameDirectory"
            type="button"
            class="home-chip"
            title="Открыть папку игры"
            @click="openGameFolder"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
            </svg>
            <span class="text-[11px] font-semibold">Папка</span>
          </button>
        </div>
      </div>

      <!-- Bottom Game Identity & Tactical Launch Dock -->
      <div class="mt-auto pt-8">
        <div :key="activeServer?.slug || 'none'" class="home-identity max-w-[640px]">
          <!-- World tag + Live ping pill -->
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
              <span class="h-1.5 w-1.5 rounded-full" :style="{ background: worldAccent, boxShadow: `0 0 8px ${worldAccent}` }" />
              {{ worldTag }}
            </span>

            <span
              v-if="online !== null || maintenance"
              class="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-bold backdrop-blur-md"
              :class="maintenance
                ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                : online
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/35 bg-rose-500/15 text-rose-200'"
            >
              <span class="mc-ping on-dark" :class="maintenance ? 'is-maint' : online ? 'is-on' : 'is-off'"><i></i><i></i><i></i><i></i><i></i></span>
              <template v-if="maintenance">Тех. работы</template>
              <template v-else-if="online">{{ activeServer?.status?.playersOnline }} / {{ activeServer?.status?.playersMax }} онлайн</template>
              <template v-else>Сервер офлайн</template>
            </span>
          </div>

          <!-- Icon + Title -->
          <div class="mt-4 flex items-center gap-4">
            <div class="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[18px] border border-white/20 bg-[#0b1020] shadow-2xl">
              <img :key="iconUrl" :src="iconUrl" :alt="activeServer?.name || 'VoidRP'" class="h-full w-full object-cover" @error="(e) => onServerIconError(e, activeServer)" />
            </div>
            <div class="min-w-0">
              <h1 class="font-display text-[32px] font-extrabold leading-none text-white drop-shadow-lg xl:text-[40px]">
                {{ activeServer?.name || 'VoidRP' }}
              </h1>
              <div class="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span v-if="activeServer?.mcVersion" class="rounded-md border border-white/14 bg-black/45 px-2 py-0.5 font-semibold text-white/88">
                  MC {{ activeServer.mcVersion }}
                </span>
                <span v-if="activeServer?.loader" class="rounded-md border border-white/14 bg-black/45 px-2 py-0.5 uppercase text-white/75">
                  {{ activeServer.loader }}
                </span>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border border-white/14 bg-black/45 px-2.5 py-0.5 text-white/80 transition hover:border-white/35 hover:text-white"
                  title="Скопировать IP сервера"
                  @click="copyIp"
                >
                  <span>{{ copiedIp ? 'IP скопирован!' : serverAddress }}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11">
                    <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <p v-if="activeServer?.description" class="mt-3.5 max-w-[540px] text-[13.5px] leading-6 on-dark-muted">
            {{ activeServer.description }}
          </p>
        </div>

        <!-- Tactical Launch Dock (no overflow-hidden so btn-play glow never clips!) -->
        <div class="home-dock void-corners mt-6 rounded-[20px] p-3.5">
          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="btn-play flex h-[52px] min-w-[232px] items-center justify-center gap-2.5 rounded-[14px] px-7 text-[15px] font-extrabold uppercase tracking-wider"
              :disabled="!canPlay"
              @click="handlePlay"
            >
              <svg v-if="launcher.isBusy" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <svg v-else-if="online === false || maintenanceBlocks" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <circle cx="12" cy="12" r="9" /><line x1="8" y1="12" x2="16" y2="12" />
              </svg>
              <svg v-else class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6.3 2.841A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.269l9.344-5.89a1.5 1.5 0 0 0 0-2.538L6.3 2.84z" />
              </svg>
              {{ playLabel }}
            </button>

            <button
              type="button"
              class="btn-glass flex h-[52px] items-center gap-2 rounded-[14px] px-4 text-xs font-bold"
              :disabled="launcher.isBusy"
              @click="launcher.repair()"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                <path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085" />
              </svg>
              Починить клиент
            </button>

            <RouterLink
              to="/mods"
              class="btn-glass flex h-[52px] items-center gap-2 rounded-[14px] px-4 text-xs font-bold"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25" />
              </svg>
              Моды
            </RouterLink>

            <div class="ml-auto hidden lg:block max-w-[340px] text-right font-mono text-[11px] on-dark-dim">
              <p class="truncate font-bold text-white/90">
                {{ launcher.shouldShowProgress ? (launcher.progress.title || 'Подготовка клиента') : `Игрок: ${launcher.accountNickname}` }}
              </p>
              <p class="mt-0.5 truncate">
                {{ launcher.shouldShowProgress ? (launcher.progress.details || launcher.statusText) : (launcher.statusText || 'Клиент синхронизирован') }}
              </p>
            </div>
          </div>

          <!-- Integrated bottom progress bar inside the dock when downloading/verifying -->
          <div v-if="launcher.shouldShowProgress" class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              class="progress-acc h-full rounded-full transition-all duration-300"
              :style="{ width: `${Math.min(100, Math.max(3, launcher.progress.percent))}%` }"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-stage {
  background: #05070f;
}
.home-stage__bg-wrap {
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.home-stage__bg-layer {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: 0;
  transition: opacity 0.46s cubic-bezier(0.22, 1, 0.36, 1);
}
.home-stage__bg-layer.is-active {
  opacity: 1;
}
.home-stage__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.16;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: radial-gradient(ellipse 80% 70% at 72% 42%, #000, transparent 85%);
}
.home-stage__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse 56% 68% at 78% 55%, color-mix(in srgb, var(--w-acc, #8b5cf6) 28%, transparent), transparent 70%);
  transition: background 0.4s ease;
}

/* Floating pixel voxel embers */
.home-ember {
  position: absolute;
  bottom: -12px;
  border-radius: 1px;
  background: color-mix(in srgb, var(--w-acc, #8b5cf6) 72%, #fff);
  box-shadow: 0 0 10px var(--w-acc, #8b5cf6);
  opacity: 0;
  animation: emberRise linear infinite;
}
@keyframes emberRise {
  0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
  12%  { opacity: 0.72; }
  78%  { opacity: 0.48; }
  100% { transform: translate3d(28px, -740px, 0) rotate(90deg); opacity: 0; }
}

/* 3D Hero Guardian anchored DEEP behind the dock (bottom: -36px) with overflow: visible
   and drop-shadow OUTSIDE the masked <img> so edge glow/light NEVER gets clipped! */
.home-hero-anchor {
  position: absolute;
  right: clamp(8px, 2.2vw, 42px);
  bottom: -36px;
  height: clamp(450px, 89%, 790px);
  width: clamp(360px, 43vw, 640px);
  z-index: 4;
  overflow: visible;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.home-hero-aura {
  position: absolute;
  bottom: 60px;
  left: 50%;
  width: 78%;
  height: 68%;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--w-acc, #8b5cf6) 34%, transparent) 0%, transparent 70%);
  filter: blur(34px);
  pointer-events: none;
  transition: background 0.4s ease;
}
.home-hero-float {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: visible;
  animation: heroFloat 6.2s ease-in-out infinite;
}
@keyframes heroFloat {
  0%, 100% { transform: translateY(0) scale(1); }
  50%      { transform: translateY(-9px) scale(1.012); }
}
.home-hero-slot {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: visible;
  opacity: 0;
  transform: translate3d(26px, 8px, 0) scale(0.955);
  filter:
    drop-shadow(0 20px 38px rgba(0, 0, 0, 0.68))
    drop-shadow(0 0 28px color-mix(in srgb, var(--slot-acc, var(--w-acc, #8b5cf6)) 40%, transparent));
  transition:
    opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.44s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}
.home-hero-slot.is-active {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
}
.home-hero-img {
  height: 100%;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom center;
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 73%, rgba(0, 0, 0, 0.44) 87%, transparent 99%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 73%, rgba(0, 0, 0, 0.44) 87%, transparent 99%);
}

.home-identity {
  animation: homeIdentityIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes homeIdentityIn {
  from { opacity: 0; transform: translate3d(0, 8px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}

.world-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px 6px 7px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(6, 9, 18, 0.58);
  color: rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(14px);
  cursor: pointer;
  transition: border-color 0.16s, background 0.16s, color 0.16s, transform 0.14s;
}
.world-tab:hover {
  border-color: rgba(255, 255, 255, 0.32);
  background: rgba(12, 16, 30, 0.78);
  color: #fff;
  transform: translateY(-1px);
}
.world-tab.is-active {
  border-color: var(--t-acc, var(--acc));
  background: color-mix(in srgb, var(--t-acc, var(--acc)) 24%, rgba(8, 11, 22, 0.82));
  color: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38), 0 0 18px color-mix(in srgb, var(--t-acc, var(--acc)) 26%, transparent);
}

.home-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 11px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(6, 9, 18, 0.52);
  color: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(14px);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}
.home-chip:hover {
  border-color: rgba(255, 255, 255, 0.3);
  background: rgba(12, 16, 30, 0.76);
  color: #fff;
}

.home-dock {
  position: relative;
  z-index: 12;
  background: rgba(7, 10, 19, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(24px) saturate(1.25);
  -webkit-backdrop-filter: blur(24px) saturate(1.25);
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

@media (max-width: 1120px) {
  .home-hero-anchor {
    right: -18px;
    height: 390px;
    opacity: 0.55;
  }
}
@media (prefers-reduced-motion: reduce) {
  .home-hero-float, .home-ember, .home-identity { animation: none; }
}
</style>
