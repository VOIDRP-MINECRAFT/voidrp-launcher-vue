<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useLauncherStore, type GameServer } from '../stores/launcher'
import { resolveWorldAccent, resolveWorldBanner, resolveWorldHero, resolveWorldIcon, resolveWorldTag } from '../data/worldVisuals'
import { onServerIconError } from '../services/skinFallback'
import { playSlotClick, playXpChime } from '../services/launcherSfx'

const launcher = useLauncherStore()
const copiedIp = ref(false)

const servers = computed<GameServer[]>(() => launcher.serverList)
const activeServer = computed(
  () => servers.value.find((s) => s.slug === launcher.selectedSlug) ?? servers.value.find((s) => s.isDefault) ?? servers.value[0] ?? null,
)

const bannerUrl = computed(() => resolveWorldBanner(activeServer.value))
const heroUrl = computed(() => resolveWorldHero(activeServer.value))
const iconUrl = computed(() => resolveWorldIcon(activeServer.value))
const worldTag = computed(() => resolveWorldTag(activeServer.value))
const worldAccent = computed(() => resolveWorldAccent(activeServer.value))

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
  if (launcher.isBusy) return 'Подготовка…'
  if (online.value === false) return 'Сервер офлайн'
  if (maintenanceBlocks.value) return 'Тех. работы'
  if (maintenance.value) return 'Играть · тех. работы'
  return 'Играть сейчас'
})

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
  <div class="home-stage on-dark relative -m-5 flex min-h-[calc(100%+2.5rem)] flex-col overflow-hidden" :style="{ '--w-acc': worldAccent }">

    <!-- Background artwork with smooth crossfade -->
    <Transition name="bg">
      <div :key="activeServer?.slug || 'none'" class="absolute inset-0">
        <div
          class="home-stage__bg h-full w-full bg-cover bg-center"
          :style="{ backgroundImage: `url(${bannerUrl})` }"
        />
      </div>
    </Transition>

    <!-- Atmospheric grading + subtle obsidian grid -->
    <div class="absolute inset-0 bg-gradient-to-r from-[#05070f]/95 via-[#060914]/65 to-[#05070f]/35" />
    <div class="absolute inset-0 bg-gradient-to-t from-[#05070f] via-[#05070f]/55 to-transparent" />
    <div class="home-stage__glow" aria-hidden="true" />

    <!-- Floating 3D Voxel Hero Guardian (right side, Genshin/VoidRP signature) -->
    <Transition name="hero">
      <img
        v-if="heroUrl"
        :key="heroUrl"
        :src="heroUrl"
        alt=""
        class="home-hero pointer-events-none select-none"
        aria-hidden="true"
      />
    </Transition>

    <!-- ── Content ───────────────────────────────────────────────── -->
    <div class="relative z-10 flex flex-1 flex-col justify-between p-6">

      <!-- Top Bar: World Switcher Strip + Quick Hardware Chip -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div v-if="servers.length > 1" class="flex flex-wrap items-center gap-2">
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
              @error="onServerIconError"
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
        </div>
        <div v-else />

        <div class="flex items-center gap-2">
          <RouterLink
            to="/settings"
            class="inline-flex items-center gap-1.5 rounded-[11px] border border-white/12 bg-black/40 px-3 py-1.5 font-mono text-[11px] font-semibold text-white/80 backdrop-blur-md transition hover:border-white/25 hover:text-white"
            title="Настройки памяти"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" />
            </svg>
            RAM {{ launcher.currentMemoryText || '4.0 GB' }}
          </RouterLink>

          <button
            v-if="launcher.gameDirectory"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-[11px] border border-white/12 bg-black/40 px-3 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur-md transition hover:border-white/25 hover:text-white"
            title="Открыть папку игры"
            @click="openGameFolder"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
            </svg>
            Папка
          </button>
        </div>
      </div>

      <!-- Bottom Game Identity & Tactical Launch Dock -->
      <div class="mt-auto pt-10">
        <Transition name="identity" mode="out-in">
          <div :key="activeServer?.slug || 'none'" class="max-w-[660px]">
            <!-- World tag + Live ping pill -->
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3 py-1 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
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
                <img :src="iconUrl" :alt="activeServer?.name || 'VoidRP'" class="h-full w-full object-cover" @error="onServerIconError" />
              </div>
              <div class="min-w-0">
                <h1 class="font-display text-[32px] font-extrabold leading-none text-white drop-shadow-lg xl:text-[38px]">
                  {{ activeServer?.name || 'VoidRP' }}
                </h1>
                <div class="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span v-if="activeServer?.mcVersion" class="rounded-md border border-white/12 bg-black/40 px-2 py-0.5 font-semibold text-white/85">
                    MC {{ activeServer.mcVersion }}
                  </span>
                  <span v-if="activeServer?.loader" class="rounded-md border border-white/12 bg-black/40 px-2 py-0.5 uppercase text-white/75">
                    {{ activeServer.loader }}
                  </span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-black/40 px-2.5 py-0.5 text-white/75 transition hover:border-white/30 hover:text-white"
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
        </Transition>

        <!-- Tactical Launch Dock -->
        <div class="home-dock void-corners mt-6 flex flex-wrap items-center gap-3 rounded-[20px] p-3.5">
          <button
            type="button"
            class="btn-play flex h-[52px] min-w-[230px] items-center justify-center gap-2.5 rounded-[14px] px-7 text-[15px] font-extrabold uppercase tracking-wider"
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

          <div class="ml-auto hidden lg:block text-right font-mono text-[11px] on-dark-dim">
            <p class="font-bold text-white/85">Игрок: {{ launcher.accountNickname }}</p>
            <p class="mt-0.5">{{ launcher.statusText || 'Клиент синхронизирован' }}</p>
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
.home-stage__bg {
  animation: slowDrift 22s ease-in-out infinite alternate;
}
@keyframes slowDrift {
  from { transform: scale(1.03); }
  to { transform: scale(1.09); }
}
.home-stage__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse 60% 65% at 80% 45%, color-mix(in srgb, var(--w-acc, #8b5cf6) 24%, transparent), transparent 72%);
}
.home-hero {
  position: absolute;
  right: 24px;
  bottom: 92px;
  height: min(74%, 430px);
  max-width: 390px;
  object-fit: contain;
  z-index: 4;
  filter: drop-shadow(0 24px 44px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 28px color-mix(in srgb, var(--w-acc, #8b5cf6) 35%, transparent));
  animation: heroFloat 6s ease-in-out infinite;
}
@keyframes heroFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-9px); }
}
.world-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px 6px 7px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(6, 9, 18, 0.56);
  color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(14px);
  cursor: pointer;
  transition: border-color 0.16s, background 0.16s, color 0.16s, transform 0.14s;
}
.world-tab:hover {
  border-color: rgba(255, 255, 255, 0.3);
  background: rgba(12, 16, 30, 0.75);
  color: #fff;
  transform: translateY(-1px);
}
.world-tab.is-active {
  border-color: var(--t-acc, var(--acc));
  background: color-mix(in srgb, var(--t-acc, var(--acc)) 24%, rgba(8, 11, 22, 0.8));
  color: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}
.home-dock {
  background: rgba(8, 11, 20, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
}

.bg-enter-active, .bg-leave-active { transition: opacity 0.6s ease; }
.bg-enter-from, .bg-leave-to { opacity: 0; }

.hero-enter-active, .hero-leave-active { transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.16, 1, 0.3, 1); }
.hero-enter-from { opacity: 0; transform: translateX(26px) scale(0.96); }
.hero-leave-to { opacity: 0; transform: translateX(-14px) scale(0.96); }

.identity-enter-active, .identity-leave-active { transition: opacity 0.28s ease, transform 0.28s ease; }
.identity-enter-from { opacity: 0; transform: translateY(8px); }
.identity-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 1120px) {
  .home-hero {
    opacity: 0.45;
    right: -12px;
    height: 310px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .home-stage__bg, .home-hero { animation: none; }
}
</style>
