<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useLauncherStore, BACKEND_BASE, SITE_BASE } from '../stores/launcher'
import ItemIcon from '../components/game/ItemIcon.vue'
import { onPlayerHeadError } from '../services/skinFallback'
import { playSlotClick } from '../services/launcherSfx'

const launcher = useLauncherStore()

const activeServer = computed(() =>
  launcher.serverList.find((s) => s.slug === launcher.selectedSlug) ?? null,
)
function feat(key: string) {
  const f = activeServer.value?.features
  return !f || f[key] !== false
}

function openPlayer(nick: string) { void launcher.openExternal(`${SITE_BASE}/u/${nick}`) }
function openNation(slug: string) { void launcher.openExternal(`${SITE_BASE}/nation/${slug}`) }
const PUBLIC_API = BACKEND_BASE

interface ProgressionTier { tier_name: string; tier_label: string; unlocked_at: string }
interface PlayerProgressionData {
  minecraft_nickname: string
  tiers: ProgressionTier[]
  current_tier?: string | null
  current_tier_label: string | null
}
interface LeaderboardEntry { rank: number; minecraft_nickname: string; unlocked_at: string }
interface TierLeaderboard { tier_name: string; tier_label: string; entries: LeaderboardEntry[] }
interface FullLeaderboard { tiers: TierLeaderboard[] }

interface PlayerTopEntry { rank: number; minecraft_nickname: string; value: number; last_seen_at: string | null }
interface PlayerTopCategory { key: string; label: string; unit: string; entries: PlayerTopEntry[] }
interface PlayerTopResponse { categories: PlayerTopCategory[] }

interface NationRankingItem {
  slug: string; title: string; tag: string; accent_color?: string; icon_url?: string
  members_count: number; treasury_balance: number; territory_points: number
  total_playtime_minutes: number; pvp_kills: number; mob_kills: number
  prestige_score: number; score: number
}
interface NationRankingResponse { items: NationRankingItem[] }

type MainTab = 'progression' | 'players' | 'nations'
const mainTab = ref<MainTab>('progression')

const TAB_FEATURE: Record<MainTab, string> = {
  progression: 'progression',
  players: 'leaderboards',
  nations: 'nations',
}
const TAB_LABELS: Record<MainTab, string> = {
  progression: 'Прогрессия', players: 'Игроки', nations: 'Государства',
}
const visibleTabs = computed<MainTab[]>(() =>
  (['progression', 'players', 'nations'] as MainTab[]).filter((t) => feat(TAB_FEATURE[t])),
)

const TAB_ICONS: Record<MainTab, string> = {
  progression: 'M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z',
  players:     'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z',
  nations:     'M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z',
}

const TIER_ICONS: Record<string, string> = {
  steel_age: 'iron_ingot', mechanisms_age: 'piston', energy_age: 'redstone',
  automation_age: 'hopper', industry_age: 'blast_furnace', quantum_age: 'ender_eye',
  singularity_age: 'nether_star', transcendence: 'beacon', magic_path: 'enchanted_book',
  arcane_path: 'amethyst_shard', hunter_path: 'bow', starlight_path: 'end_rod',
  draconic_path: 'blaze_rod',
}
const loadingLeaderboard = ref(true)
const loadingMine = ref(true)
const leaderboard = ref<FullLeaderboard | null>(null)
const myProgression = ref<PlayerProgressionData | null>(null)
const activeTier = ref('')
const progressionError = ref('')

const myNick = computed(() => launcher.playerStats.minecraftNickname)

const unlockedKeys = computed<Set<string>>(() => {
  if (!myProgression.value) return new Set()
  return new Set(myProgression.value.tiers.map((t) => t.tier_name))
})

const enrichedTiers = computed(() => {
  if (!leaderboard.value) return []
  const tierMap: Record<string, ProgressionTier> = {}
  if (myProgression.value) for (const t of myProgression.value.tiers) tierMap[t.tier_name] = t
  return leaderboard.value.tiers.map((tier) => ({
    ...tier,
    icon: TIER_ICONS[tier.tier_name] ?? 'experience_bottle',
    unlocked: unlockedKeys.value.has(tier.tier_name),
    unlocked_at: tierMap[tier.tier_name]?.unlocked_at ?? null,
    total: tier.entries.length,
    myRank: tier.entries.find((e) => e.minecraft_nickname.toLowerCase() === myNick.value?.toLowerCase())?.rank ?? null,
  }))
})

const activeTierData = computed<TierLeaderboard | null>(() => {
  if (!leaderboard.value || !activeTier.value) return null
  return leaderboard.value.tiers.find((t) => t.tier_name === activeTier.value) ?? null
})

const loadingPlayers = ref(false)
const playersData = ref<PlayerTopResponse | null>(null)
const activePlayerCat = ref('')
const playersError = ref('')

const CATEGORY_FEATURE: Record<string, string> = {
  balance: 'economy',
  completed_quests: 'quests',
}
const visiblePlayerCategories = computed<PlayerTopCategory[]>(() => {
  if (!playersData.value) return []
  return playersData.value.categories.filter((c) => {
    const req = CATEGORY_FEATURE[c.key]
    if (req && !feat(req)) return false
    if (!c.entries.length) return false
    return c.entries.some((e) => Number(e.value) > 0)
  })
})

const activePlayerCategory = computed<PlayerTopCategory | null>(() => {
  if (!activePlayerCat.value) return null
  return visiblePlayerCategories.value.find((c) => c.key === activePlayerCat.value) ?? null
})

function fmtPlayerValue(entry: PlayerTopEntry, cat: PlayerTopCategory): string {
  if (cat.key === 'kd') return entry.value.toFixed(2)
  const n = new Intl.NumberFormat('ru-RU').format(Math.floor(entry.value))
  return cat.unit ? `${n} ${cat.unit}` : n
}

const loadingNations = ref(false)
const nationsData = ref<NationRankingResponse | null>(null)
const activeNationMetric = ref('score')
const nationsError = ref('')

type NationKey = keyof NationRankingItem

const NATION_METRICS: { key: NationKey; label: string; fmt: (n: NationRankingItem) => string }[] = [
  { key: 'score',                  label: 'Общий',      fmt: (n) => String(Math.floor(n.score)) },
  { key: 'treasury_balance',       label: 'Казна',      fmt: (n) => new Intl.NumberFormat('ru-RU').format(Math.floor(n.treasury_balance)) },
  { key: 'territory_points',       label: 'Территория', fmt: (n) => new Intl.NumberFormat('ru-RU').format(n.territory_points) },
  { key: 'prestige_score',         label: 'Престиж',    fmt: (n) => new Intl.NumberFormat('ru-RU').format(n.prestige_score) },
  { key: 'pvp_kills',              label: 'PvP',        fmt: (n) => new Intl.NumberFormat('ru-RU').format(n.pvp_kills) },
  { key: 'total_playtime_minutes', label: 'Онлайн',     fmt: (n) => Math.floor(n.total_playtime_minutes / 60) + ' ч' },
]

const sortedNations = computed(() => {
  if (!nationsData.value) return []
  const key = activeNationMetric.value as NationKey
  return [...nationsData.value.items]
    .sort((a, b) => Number(b[key]) - Number(a[key]))
    .map((item, i) => ({ ...item, rank: i + 1 }))
})

const activeNationMetricDef = computed(() =>
  NATION_METRICS.find((m) => m.key === activeNationMetric.value) ?? NATION_METRICS[0],
)

async function loadLeaderboard() {
  loadingLeaderboard.value = true
  try {
    const resp = await launcher.backendFetch('/progression/leaderboard')
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const data: FullLeaderboard = await resp.json()
    leaderboard.value = data
    if (data.tiers.length && !activeTier.value) activeTier.value = data.tiers[0].tier_name
  } catch { progressionError.value = 'Не удалось загрузить рейтинг прогрессии.' }
  finally { loadingLeaderboard.value = false }
}

async function loadMyProgression() {
  const nick = myNick.value
  if (!nick) { loadingMine.value = false; return }
  loadingMine.value = true
  try {
    const resp = await launcher.backendFetch(`/progression/player/${encodeURIComponent(nick)}`)
    if (resp.status === 404) { myProgression.value = null; return }
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    myProgression.value = await resp.json()
  } catch { /* ignore */ }
  finally { loadingMine.value = false }
}

async function loadPlayers() {
  if (playersData.value) return
  loadingPlayers.value = true
  try {
    const resp = await launcher.backendFetch('/players/top')
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const data: PlayerTopResponse = await resp.json()
    playersData.value = data
    if (!activePlayerCat.value || !visiblePlayerCategories.value.some((c) => c.key === activePlayerCat.value)) {
      activePlayerCat.value = visiblePlayerCategories.value[0]?.key ?? ''
    }
  } catch { playersError.value = 'Не удалось загрузить топ игроков.' }
  finally { loadingPlayers.value = false }
}

async function loadNations() {
  if (nationsData.value) return
  loadingNations.value = true
  try {
    const resp = await launcher.backendFetch('/nation-stats/rankings')
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    nationsData.value = await resp.json()
  } catch { nationsError.value = 'Не удалось загрузить рейтинг государств.' }
  finally { loadingNations.value = false }
}

function switchTab(tab: MainTab) {
  playSlotClick()
  mainTab.value = tab
  if (tab === 'players') void loadPlayers()
  if (tab === 'nations') void loadNations()
}

function headUrl(nick: string) {
  return `${PUBLIC_API}/public/player-head/${encodeURIComponent(nick)}`
}
function fmtDate(iso: string | null) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))
}
function fmtDateShort(iso: string | null) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short' }).format(new Date(iso))
}

function rankClass(rank: number) {
  if (rank === 1) return 'text-amber-400'
  if (rank === 2) return 'text-slate-400'
  if (rank === 3) return 'text-orange-500'
  return 't-3'
}
function rankRowClass(rank: number) {
  if (rank === 1) return 'bg-amber-400/[0.07]'
  if (rank === 2) return 'bg-slate-400/[0.05]'
  if (rank === 3) return 'bg-orange-500/[0.05]'
  return ''
}

onMounted(() => {
  void loadLeaderboard()
  void loadMyProgression()
})

watch(visibleTabs, (tabs) => {
  if (tabs.length && !tabs.includes(mainTab.value)) {
    switchTab(tabs[0])
  }
}, { immediate: true })

watch(() => launcher.selectedSlug, () => {
  leaderboard.value = null
  myProgression.value = null
  playersData.value = null
  nationsData.value = null
  activeTier.value = ''
  activePlayerCat.value = ''
  void loadLeaderboard()
  void loadMyProgression()
  if (mainTab.value === 'players') void loadPlayers()
  if (mainTab.value === 'nations') void loadNations()
})
</script>

<template>
  <div class="space-y-3.5">
    <!-- Tab bar -->
    <div v-if="visibleTabs.length > 1" class="flex gap-1 rounded-[15px] border border-[var(--hairline)] bg-[var(--surface-1)] p-1">
      <button
        v-for="tab in visibleTabs"
        :key="tab"
        type="button"
        class="flex flex-1 items-center justify-center gap-2 rounded-[11px] py-2 text-xs font-bold transition"
        :class="mainTab === tab
          ? 'bg-[rgba(var(--acc-rgb),0.18)] t-acc shadow-[inset_0_0_0_1px_rgba(var(--acc-rgb),0.32)]'
          : 't-3 hover:t-1'"
        @click="switchTab(tab)"
      >
        <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" :d="TAB_ICONS[tab]" />
        </svg>
        {{ TAB_LABELS[tab] }}
      </button>
    </div>

    <!-- PROGRESSION -->
    <template v-if="mainTab === 'progression'">
      <section class="v-card p-4">
        <h2 class="font-display text-[15px] font-bold t-1">Мои эпохи</h2>
        <div v-if="loadingMine" class="mt-3 flex gap-1.5">
          <div v-for="i in 7" :key="i" class="h-8 flex-1 animate-pulse rounded-xl bg-[var(--surface-2)]"></div>
        </div>
        <div v-else-if="myProgression" class="mt-3">
          <div class="mb-3 max-w-[520px]">
            <div class="mb-2 flex items-baseline justify-between gap-3 text-xs">
              <span class="font-bold t-1">{{ myProgression.current_tier_label || 'Эпохи ещё впереди' }}</span>
              <span class="font-mono tabular-nums t-3">{{ unlockedKeys.size }} / {{ enrichedTiers.length }} открыто</span>
            </div>
            <div class="xp-bar">
              <div class="xp-bar__fill" :style="{ width: `${enrichedTiers.length ? Math.round((unlockedKeys.size / enrichedTiers.length) * 100) : 0}%` }"></div>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <div
              v-for="tier in enrichedTiers"
              :key="tier.tier_name"
              class="flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-xs transition"
              :class="[
                tier.unlocked ? 'border-[var(--hairline-strong)] bg-[var(--surface-2)] t-1' : 'border-[var(--hairline)] bg-[var(--surface-1)] t-3 grayscale opacity-60',
                tier.tier_name === myProgression.current_tier ? 'ring-1 ring-[var(--acc)]' : '',
              ]"
              :title="tier.unlocked ? fmtDateShort(tier.unlocked_at) : 'Не открыто'"
            >
              <ItemIcon :name="tier.icon" :size="16" />
              <span class="font-semibold">{{ tier.tier_label }}</span>
              <span v-if="tier.myRank && tier.myRank <= 3" class="font-mono text-[10px] font-bold text-amber-400">
                #{{ tier.myRank }}
              </span>
            </div>
          </div>
        </div>
        <p v-else class="mt-2.5 text-xs t-3">Прогрессия появится после первого захода в игру.</p>
      </section>

      <section class="v-card overflow-hidden">
        <div class="border-b border-[var(--hairline)] px-4 py-3">
          <h2 class="font-display text-[15px] font-bold t-1">Первооткрыватели эпох</h2>
          <p class="mt-0.5 text-xs t-3">Кто первым достиг каждой ступени развития</p>
        </div>

        <div v-if="loadingLeaderboard" class="space-y-2 p-4">
          <div class="h-8 animate-pulse rounded-xl bg-[var(--surface-2)]"></div>
          <div v-for="i in 5" :key="i" class="h-10 animate-pulse rounded-xl bg-[var(--surface-1)]"></div>
        </div>

        <template v-else-if="leaderboard">
          <div class="flex flex-wrap gap-1.5 px-4 py-3">
            <button
              v-for="tier in enrichedTiers"
              :key="tier.tier_name"
              type="button"
              class="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition"
              :class="activeTier === tier.tier_name
                ? 'border-[rgba(var(--acc-rgb),0.4)] bg-[rgba(var(--acc-rgb),0.18)] t-acc'
                : 'border-[var(--hairline)] bg-[var(--surface-1)] t-2 hover:bg-[var(--surface-2)] hover:t-1'"
              @click="playSlotClick(); activeTier = tier.tier_name"
            >
              <ItemIcon :name="tier.icon" :size="15" />
              <span>{{ tier.tier_label }}</span>
              <span class="font-mono text-[10px] opacity-60">{{ tier.total }}</span>
            </button>
          </div>

          <div v-if="activeTierData" class="border-t border-[var(--hairline)]">
            <div v-if="activeTierData.entries.length === 0" class="px-4 py-8 text-center text-xs t-3">
              Пока никто не открыл эту эпоху
            </div>
            <div v-else class="divide-y divide-[var(--hairline)]">
              <div
                v-for="entry in activeTierData.entries"
                :key="entry.minecraft_nickname"
                class="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--surface-2)]"
                :class="entry.minecraft_nickname.toLowerCase() === myNick?.toLowerCase() ? 'bg-[rgba(var(--acc-rgb),0.12)]' : rankRowClass(entry.rank)"
                @click="openPlayer(entry.minecraft_nickname)"
              >
                <span class="w-7 shrink-0 text-center font-mono text-xs font-extrabold" :class="rankClass(entry.rank)">
                  #{{ entry.rank }}
                </span>
                <img
                  :src="headUrl(entry.minecraft_nickname)"
                  :alt="entry.minecraft_nickname"
                  class="item-icon h-6 w-6 shrink-0 rounded-md"
                  loading="lazy"
                  @error="(e) => onPlayerHeadError(e, entry.minecraft_nickname)"
                />
                <p class="min-w-0 flex-1 truncate text-sm font-semibold t-1">
                  {{ entry.minecraft_nickname }}
                  <span v-if="entry.minecraft_nickname.toLowerCase() === myNick?.toLowerCase()" class="ml-1.5 font-mono text-[10px] font-bold t-acc">· ТЫ</span>
                </p>
                <p class="shrink-0 font-mono text-[11px] t-3">{{ fmtDate(entry.unlocked_at) }}</p>
              </div>
            </div>
          </div>
        </template>

        <div v-else class="px-4 py-8 text-center text-xs t-3">{{ progressionError || 'Нет данных' }}</div>
      </section>
    </template>

    <!-- PLAYERS -->
    <template v-else-if="mainTab === 'players'">
      <section class="v-card overflow-hidden">
        <div class="border-b border-[var(--hairline)] px-4 py-3">
          <h2 class="font-display text-[15px] font-bold t-1">Лучшие игроки сезона</h2>
        </div>

        <div v-if="loadingPlayers" class="space-y-2 p-4">
          <div class="h-8 animate-pulse rounded-xl bg-[var(--surface-2)]"></div>
          <div v-for="i in 8" :key="i" class="h-10 animate-pulse rounded-xl bg-[var(--surface-1)]"></div>
        </div>

        <template v-else-if="playersData">
          <div class="flex flex-wrap gap-1.5 px-4 py-3">
            <button
              v-for="cat in visiblePlayerCategories"
              :key="cat.key"
              type="button"
              class="rounded-full border px-3 py-1 text-[11px] font-semibold transition"
              :class="activePlayerCat === cat.key
                ? 'border-[rgba(var(--acc-rgb),0.4)] bg-[rgba(var(--acc-rgb),0.18)] t-acc'
                : 'border-[var(--hairline)] bg-[var(--surface-1)] t-2 hover:bg-[var(--surface-2)] hover:t-1'"
              @click="playSlotClick(); activePlayerCat = cat.key"
            >
              {{ cat.label }}
            </button>
          </div>

          <div v-if="activePlayerCategory" class="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
            <div
              v-for="entry in activePlayerCategory.entries"
              :key="entry.minecraft_nickname"
              class="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--surface-2)]"
              :class="entry.minecraft_nickname.toLowerCase() === myNick?.toLowerCase() ? 'bg-[rgba(var(--acc-rgb),0.12)]' : rankRowClass(entry.rank)"
              @click="openPlayer(entry.minecraft_nickname)"
            >
              <span class="w-7 shrink-0 text-center font-mono text-xs font-extrabold" :class="rankClass(entry.rank)">
                #{{ entry.rank }}
              </span>
              <img
                :src="headUrl(entry.minecraft_nickname)"
                :alt="entry.minecraft_nickname"
                class="item-icon h-6 w-6 shrink-0 rounded-md"
                loading="lazy"
                @error="(e) => onPlayerHeadError(e, entry.minecraft_nickname)"
              />
              <p class="min-w-0 flex-1 truncate text-sm font-semibold t-1">
                {{ entry.minecraft_nickname }}
                <span v-if="entry.minecraft_nickname.toLowerCase() === myNick?.toLowerCase()" class="ml-1.5 font-mono text-[10px] font-bold t-acc">· ТЫ</span>
              </p>
              <p class="shrink-0 font-mono text-sm font-bold t-1">{{ fmtPlayerValue(entry, activePlayerCategory) }}</p>
            </div>
          </div>
        </template>

        <div v-else class="px-4 py-8 text-center text-xs t-3">{{ playersError || 'Нет данных' }}</div>
      </section>
    </template>

    <!-- NATIONS -->
    <template v-else-if="mainTab === 'nations'">
      <section class="v-card overflow-hidden">
        <div class="border-b border-[var(--hairline)] px-4 py-3">
          <h2 class="font-display text-[15px] font-bold t-1">Сильнейшие государства</h2>
        </div>

        <div v-if="loadingNations" class="space-y-2 p-4">
          <div class="h-8 animate-pulse rounded-xl bg-[var(--surface-2)]"></div>
          <div v-for="i in 6" :key="i" class="h-12 animate-pulse rounded-xl bg-[var(--surface-1)]"></div>
        </div>

        <template v-else-if="nationsData">
          <div class="flex flex-wrap gap-1.5 px-4 py-3">
            <button
              v-for="m in NATION_METRICS"
              :key="m.key"
              type="button"
              class="rounded-full border px-3 py-1 text-[11px] font-semibold transition"
              :class="activeNationMetric === m.key
                ? 'border-[rgba(var(--acc-rgb),0.4)] bg-[rgba(var(--acc-rgb),0.18)] t-acc'
                : 'border-[var(--hairline)] bg-[var(--surface-1)] t-2 hover:bg-[var(--surface-2)] hover:t-1'"
              @click="playSlotClick(); activeNationMetric = m.key"
            >
              {{ m.label }}
            </button>
          </div>

          <div class="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
            <div
              v-for="nation in sortedNations"
              :key="nation.slug"
              class="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--surface-2)]"
              :class="rankRowClass(nation.rank)"
              @click="openNation(nation.slug)"
            >
              <span class="w-7 shrink-0 text-center font-mono text-xs font-extrabold" :class="rankClass(nation.rank)">
                #{{ nation.rank }}
              </span>
              <div v-if="nation.icon_url" class="h-7 w-7 shrink-0 overflow-hidden rounded-[9px] border border-[var(--hairline)]">
                <img :src="nation.icon_url" :alt="nation.title" class="h-full w-full object-cover" />
              </div>
              <div v-else class="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] border border-[var(--hairline)] bg-[var(--surface-2)] font-mono text-[10px] font-bold t-2">
                {{ (nation.tag || '??').slice(0, 2) }}
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-bold t-1">{{ nation.title }}</p>
                <p class="font-mono text-[10.5px] t-3">{{ nation.tag }} · {{ nation.members_count }} чел.</p>
              </div>
              <p class="shrink-0 font-mono text-sm font-bold t-1">{{ activeNationMetricDef.fmt(nation) }}</p>
            </div>
            <div v-if="sortedNations.length === 0" class="px-4 py-8 text-center text-xs t-3">
              Нет данных по государствам
            </div>
          </div>
        </template>

        <div v-else class="px-4 py-8 text-center text-xs t-3">{{ nationsError || 'Нет данных' }}</div>
      </section>
    </template>
  </div>
</template>
