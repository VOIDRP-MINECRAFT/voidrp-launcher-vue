<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useLauncherStore } from '../stores/launcher'
import ThemePicker from '../components/ThemePicker.vue'
import { primaryPlayerHeadUrl, onPlayerHeadError, onServerIconError } from '../services/skinFallback'
import { resolveWorldIcon } from '../data/worldVisuals'
import { playSlotClick, playXpChime } from '../services/launcherSfx'

const launcher = useLauncherStore()
const route = useRoute()

const avatarUrl = computed(() =>
  primaryPlayerHeadUrl(launcher.accountNickname, launcher.skin?.headPreviewUrl),
)

const activeServer = computed(() =>
  launcher.serverList.find((s) => s.slug === launcher.selectedSlug) ?? null,
)
const activeServerIcon = computed(() => resolveWorldIcon(activeServer.value))

function feat(key: string) {
  const f = activeServer.value?.features
  return !f || f[key] !== false
}

const playOnline = computed(() => activeServer.value?.status?.online ?? null)
const playMaintenance = computed(() => activeServer.value?.maintenance ?? false)
const maintenanceBlocks = computed(
  () => playMaintenance.value && !launcher.accountIsAdmin && !activeServer.value?.canJoinMaintenance,
)
const canPlay = computed(() => !launcher.isBusy && playOnline.value !== false && !maintenanceBlocks.value)

const playLabel = computed(() => {
  if (launcher.isBusy) return 'Подготовка…'
  if (playOnline.value === false) return 'Офлайн'
  if (maintenanceBlocks.value) return 'Тех. работы'
  if (playMaintenance.value) return 'Играть (тех.)'
  return 'Играть'
})

// Live status badge reflecting real state instead of hardcoded "Готов"
const liveStatus = computed(() => {
  if (launcher.isBusy) {
    const pct = Math.round(launcher.progress?.percent || 0)
    return {
      label: pct > 0 && pct < 100 ? `Загрузка ${pct}%` : 'Подготовка',
      tone: 'busy',
    }
  }
  if (playOnline.value === false) {
    return { label: 'Сервер офлайн', tone: 'off' }
  }
  if (playMaintenance.value) {
    return { label: 'Тех. работы', tone: 'maint' }
  }
  return { label: 'Готов к игре', tone: 'ready' }
})

const rawNavGroups = [
  {
    label: 'Игра',
    items: [
      {
        title: 'Главная', to: '/home',
        icon: 'M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
      },
      {
        title: 'Обзор', to: '/overview',
        icon: 'M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6',
      },
      {
        title: 'Моды', to: '/mods',
        icon: 'M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3',
      },
      {
        title: 'Предложить мод', to: '/suggest-mod',
        icon: 'M12 4.5v15m7.5-7.5h-15',
      },
      {
        title: 'Обратная связь', to: '/feedback',
        icon: 'M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z',
      },
    ],
  },
  {
    label: 'Сервер',
    items: [
      {
        title: 'Государство', to: '/nation', feature: 'nations',
        icon: 'M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5',
      },
      {
        title: 'Рейтинг', to: '/leaderboard', feature: 'leaderboards',
        icon: 'M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0 1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0',
      },
      {
        title: 'Карта', to: '/map', feature: 'map',
        icon: 'M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z',
      },
    ],
  },
  {
    label: 'Аккаунт',
    items: [
      {
        title: 'Аккаунт', to: '/account',
        icon: 'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0zM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632z',
      },
      {
        title: 'Настройки', to: '/settings',
        icon: 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 0 1 0 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
      },
      {
        title: 'Все миры', to: '/servers',
        icon: 'M5.25 14.25h13.5m-13.5 0a3 3 0 0 1-3-3m3 3a3 3 0 1 0 0 6h13.5a3 3 0 1 0 0-6m-16.5-3a3 3 0 0 1 3-3h13.5a3 3 0 0 1 3 3m-19.5 0a4.5 4.5 0 0 1 .9-2.7L5.737 5.1a3.375 3.375 0 0 1 2.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 0 1 .9 2.7m0 0a3 3 0 0 1-3 3m0 3h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008zm-3 6h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008z',
      },
    ],
  },
]

const ROUTE_FEATURES: Record<string, string> = {
  '/nation': 'nations',
  '/leaderboard': 'leaderboards',
  '/map': 'map',
}

const routeFeatureBlocked = computed(() => {
  const feature = ROUTE_FEATURES[route.path]
  return Boolean(feature) && !feat(feature)
})

const navGroups = computed(() =>
  rawNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((it) => !('feature' in it) || feat((it as { feature: string }).feature)),
    }))
    .filter((group) => group.items.length > 0),
)

const currentTierLabel = ref<string | null>(null)

async function fetchTier(nick: string) {
  try {
    const resp = await launcher.backendFetch(`/progression/player/${encodeURIComponent(nick)}`)
    if (resp.ok) {
      const data = await resp.json()
      currentTierLabel.value = data.current_tier_label ?? null
    }
  } catch {
    /* ignore */
  }
}

watch(
  () => `${launcher.playerStats.minecraftNickname ?? ''}|${launcher.selectedSlug ?? ''}`,
  () => {
    const nick = launcher.playerStats.minecraftNickname
    currentTierLabel.value = null
    if (nick && feat('progression')) void fetchTier(nick)
  },
  { immediate: true },
)

function onHeaderPlay() {
  playXpChime()
  void launcher.requestPlay()
}
</script>

<template>
  <div class="mx-auto flex h-full w-full max-w-[1680px] flex-col gap-2.5 p-3">

    <!-- ── Header (z-30 so ThemePicker always renders cleanly above main) ── -->
    <header class="panel panel--strong panel--edge relative z-30 px-4 py-3">
      <div class="flex items-center gap-3.5">

        <!-- Avatar -->
        <RouterLink to="/account" class="avatar-ring relative h-11 w-11 shrink-0 overflow-hidden rounded-[13px] transition hover:scale-105">
          <img
            :src="avatarUrl"
            :alt="launcher.accountNickname"
            class="item-icon h-full w-full object-cover"
            @error="(e) => onPlayerHeadError(e, launcher.accountNickname)"
          />
        </RouterLink>

        <!-- Player identity & live state -->
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <h1 class="font-display truncate text-[16px] font-bold leading-tight t-1">
              {{ launcher.accountNickname }}
            </h1>

            <span
              v-if="launcher.nation.title"
              class="rounded-md border border-[rgba(var(--acc-rgb),0.3)] bg-[rgba(var(--acc-rgb),0.13)] px-2 py-0.5 font-mono text-[10px] font-bold t-acc"
            >
              {{ launcher.nation.tag ? `[${launcher.nation.tag}]` : launcher.nation.title }}
            </span>

            <span
              v-if="currentTierLabel"
              class="rounded-md border border-[var(--hairline-strong)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold t-2"
            >
              {{ currentTierLabel }}
            </span>

            <span class="status-pill" :class="`is-${liveStatus.tone}`">
              <span class="status-pill__dot"></span>
              {{ liveStatus.label }}
            </span>
          </div>

          <p class="mt-0.5 truncate text-[11px] t-3">
            {{ launcher.accountMeta.login }}<template v-if="launcher.accountMeta.email"> · {{ launcher.accountMeta.email }}</template>
          </p>
        </div>

        <!-- Active server quick pill -->
        <RouterLink
          v-if="activeServer"
          to="/servers"
          class="hidden xl:flex items-center gap-2.5 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-1.5 transition hover:border-[rgba(var(--acc-rgb),0.45)] hover:bg-[var(--surface-2)]"
          title="Переключить игровой мир"
          @click="playSlotClick()"
        >
          <img
            :key="activeServerIcon"
            :src="activeServerIcon"
            :alt="activeServer.name"
            class="h-6 w-6 rounded-md object-cover"
            @error="(e) => onServerIconError(e, activeServer)"
          />
          <div class="min-w-0 leading-tight">
            <p class="truncate text-[12px] font-bold t-1">{{ activeServer.name }}</p>
            <p class="font-mono text-[10px] t-3">
              MC {{ activeServer.mcVersion || '1.21.1' }}
              <template v-if="activeServer.status?.online"> · {{ activeServer.status.playersOnline }}/{{ activeServer.status.playersMax }}</template>
            </p>
          </div>
          <span
            class="mc-ping"
            :class="playMaintenance ? 'is-maint' : playOnline === false ? 'is-off' : 'is-on'"
            aria-hidden="true"
          ><i></i><i></i><i></i><i></i><i></i></span>
        </RouterLink>

        <!-- Actions -->
        <div class="flex shrink-0 items-center gap-2">
          <ThemePicker />

          <button
            type="button"
            class="btn-glass flex h-9 items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold t-2 hover:t-1"
            title="Выйти из аккаунта"
            @click="launcher.logout()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
            </svg>
            <span class="hidden sm:inline">Выйти</span>
          </button>

          <button
            type="button"
            class="btn-play flex h-9 items-center gap-2 rounded-[12px] px-4 text-xs font-extrabold uppercase tracking-wider"
            :disabled="!canPlay"
            @click="onHeaderPlay"
          >
            <svg v-if="launcher.isBusy" class="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <svg v-else-if="playOnline === false || maintenanceBlocks" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <circle cx="12" cy="12" r="9" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <svg v-else class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M6.3 2.841A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.269l9.344-5.89a1.5 1.5 0 0 0 0-2.538L6.3 2.84z" />
            </svg>
            {{ playLabel }}
          </button>
        </div>

      </div>
    </header>

    <!-- ── Live Download / Preparation Strip ─────────────────────── -->
    <section
      v-if="launcher.shouldShowProgress"
      class="panel panel--strong relative z-20 overflow-hidden rounded-[14px] px-4 py-2.5"
    >
      <div class="flex items-center gap-3 text-[12.5px]">
        <span class="inline-flex h-2 w-2 shrink-0 rounded-full bg-[var(--acc)] shadow-[0_0_8px_var(--acc)] animate-pulse"></span>
        <span class="shrink-0 font-bold t-1">{{ launcher.progress.title || 'Подготовка' }}</span>
        <span class="min-w-0 flex-1 truncate font-mono text-[11px] t-3">{{ launcher.progress.details || launcher.statusText }}</span>
        <span class="font-display shrink-0 text-[12px] font-bold tabular-nums t-acc">
          {{ Math.round(launcher.progress.percent) }}%
        </span>
      </div>
      <div class="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--surface-2)]">
        <div
          class="progress-acc h-full transition-all duration-300"
          :style="{ width: `${Math.min(100, Math.max(0, launcher.progress.percent))}%` }"
        ></div>
      </div>
    </section>

    <!-- ── Body ──────────────────────────────────────────────────── -->
    <div class="flex min-h-0 flex-1 gap-2.5">

      <!-- Scrollable Sidebar -->
      <aside class="panel panel--strong flex w-[212px] shrink-0 flex-col p-2.5">
        <nav class="min-h-0 flex-1 space-y-3.5 overflow-y-auto pr-0.5">
          <div v-for="group in navGroups" :key="group.label">
            <p class="kicker mb-1.5 px-2.5 !text-[9px] opacity-75">
              {{ group.label }}
            </p>

            <div class="space-y-0.5">
              <RouterLink
                v-for="item in group.items"
                :key="item.to"
                :to="item.to"
                class="nav-item relative flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[13px] font-medium"
                :class="{ 'nav-item--active': route.path === item.to }"
                @click="playSlotClick()"
              >
                <span class="nav-item__bar" aria-hidden="true"></span>
                <svg
                  class="nav-item__icon h-[16px] w-[16px] shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="1.85"
                  stroke="currentColor"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" :d="item.icon" />
                </svg>
                <span class="truncate">{{ item.title }}</span>
              </RouterLink>
            </div>
          </div>
        </nav>

        <!-- Status footer -->
        <div class="mt-2.5 shrink-0 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[10px] font-bold t-3">RAM {{ launcher.currentMemoryText || '4.0 GB' }}</span>
            <span class="font-mono text-[10px] t-3">v{{ launcher.launcherVersionText }}</span>
          </div>
          <p class="mt-1 line-clamp-2 text-[11px] leading-4 t-2" :title="launcher.statusText">
            {{ launcher.statusText || 'Система готова' }}
          </p>
        </div>
      </aside>

      <!-- Main content -->
      <main class="panel panel--strong relative z-10 min-h-0 flex-1 overflow-hidden">
        <div
          class="flex h-full flex-col overflow-y-auto"
          :class="route.path === '/home' ? 'p-0' : 'p-5'"
        >
          <div v-if="routeFeatureBlocked" class="flex flex-1 flex-col items-center justify-center gap-3 p-5 text-center">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface-2)] t-3">
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="9.5" />
                <line x1="5.3" y1="5.3" x2="18.7" y2="18.7" />
              </svg>
            </div>
            <div>
              <p class="font-display text-lg font-bold t-1">Раздел недоступен</p>
              <p class="mt-1 max-w-sm text-sm leading-6 t-2">
                На сервере «{{ activeServer?.name || 'VoidRP' }}» этот раздел отключён.
                Выбери другой мир или вернись на главную.
              </p>
            </div>
            <div class="mt-2 flex gap-2">
              <RouterLink to="/home" class="btn-acc rounded-[12px] px-5 py-2.5 text-sm font-bold">На главную</RouterLink>
              <RouterLink to="/servers" class="btn-glass rounded-[12px] px-5 py-2.5 text-sm font-semibold">Сменить мир</RouterLink>
            </div>
          </div>

          <RouterView v-else v-slot="{ Component }">
            <div :key="route.path" class="page-stage">
              <component :is="Component" />
            </div>
          </RouterView>
        </div>
      </main>

    </div>
  </div>
</template>

<style scoped>
.avatar-ring {
  box-shadow:
    0 0 0 1.5px rgba(var(--acc-rgb), 0.55),
    0 6px 18px rgba(var(--acc-rgb), 0.25);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
}
.status-pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
}
.status-pill.is-ready {
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.32);
  color: #10b981;
}
.status-pill.is-ready .status-pill__dot { background: #10b981; box-shadow: 0 0 6px #10b981; }
.status-pill.is-busy {
  background: rgba(var(--acc-rgb), 0.16);
  border: 1px solid rgba(var(--acc-rgb), 0.35);
  color: var(--acc-soft);
}
.status-pill.is-busy .status-pill__dot { background: var(--acc); animation: pulse 1.2s infinite; }
.status-pill.is-maint {
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.34);
  color: #f59e0b;
}
.status-pill.is-maint .status-pill__dot { background: #f59e0b; }
.status-pill.is-off {
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.32);
  color: #ef4444;
}
.status-pill.is-off .status-pill__dot { background: #ef4444; }

.nav-item {
  color: var(--text-2);
  transition: color 0.15s ease, background 0.15s ease;
}
.nav-item:hover {
  color: var(--text-1);
  background: var(--surface-2);
}
.nav-item__bar {
  position: absolute;
  left: 0;
  top: 50%;
  width: 3px;
  height: 0;
  border-radius: 0 4px 4px 0;
  background: var(--acc);
  transform: translateY(-50%);
  transition: height 0.18s ease;
}
.nav-item--active {
  color: var(--text-1);
  font-weight: 700;
  background: rgba(var(--acc-rgb), 0.16);
  box-shadow: inset 0 0 0 1px rgba(var(--acc-rgb), 0.32);
}
.nav-item--active .nav-item__bar {
  height: 18px;
}
.nav-item--active .nav-item__icon {
  color: var(--acc-soft);
}
.page-stage {
  display: flex;
  flex-direction: column;
  flex: 1 0 auto;
  min-height: 100%;
  animation: pageIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes pageIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
</style>
