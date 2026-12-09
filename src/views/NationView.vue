<script setup lang="ts">
import { computed } from 'vue'
import { nationRoleLabel, useLauncherStore } from '../stores/launcher'
import ItemIcon from '../components/game/ItemIcon.vue'
import StatSlot from '../components/game/StatSlot.vue'

const launcher = useLauncherStore()

const hasNation = computed(() => Boolean(launcher.nation.title))
const nationImage = computed(() => launcher.nation.bannerUrl || launcher.nation.bannerPreviewUrl || '')
const nationIcon = computed(() => launcher.nation.iconUrl || launcher.nation.iconPreviewUrl || '')
const nationColor = computed(() => {
  const c = launcher.nation.accentColor
  return c && !/^#?f{3,6}$/i.test(c) ? c : 'var(--acc)'
})

function fmt(value: number | string | null | undefined) {
  const n = Number(value ?? 0)
  return new Intl.NumberFormat('ru-RU').format(Number.isFinite(n) ? n : 0)
}
function fmtH(minutes: number | null | undefined) {
  return fmt(Math.floor((minutes ?? 0) / 60)) + ' ч'
}
function fmtDate(value: string | null | undefined) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

const nationSlots = computed(() => [
  { icon: 'map', value: fmt(launcher.nationStats.territoryPoints), label: 'очков территории' },
  { icon: 'nether_star', value: fmt(launcher.nationStats.prestigeScore), label: 'престижа' },
  { icon: 'clock', value: fmtH(launcher.nationStats.totalPlaytimeMinutes), label: 'наиграно всеми' },
  { icon: 'bell', value: fmt(launcher.nationStats.eventsCompleted), label: 'событий пройдено' },
])

const mySlots = computed(() => [
  { icon: 'clock', value: fmtH(launcher.playerStats.totalPlaytimeMinutes), label: 'в игре' },
  { icon: 'diamond_sword', value: fmt(launcher.playerStats.pvpKills), label: 'побед в PvP' },
  { icon: 'rotten_flesh', value: fmt(launcher.playerStats.mobKills), label: 'мобов убито' },
  { icon: 'bone', value: fmt(launcher.playerStats.deaths), label: 'смертей' },
  { icon: 'bricks', value: fmt(launcher.playerStats.blocksPlaced), label: 'блоков поставлено' },
  { icon: 'diamond_pickaxe', value: fmt(launcher.playerStats.blocksBroken), label: 'блоков сломано' },
])
</script>

<template>
  <div class="space-y-3.5">
    <template v-if="hasNation">
      <!-- Banner (always dark contrast via .on-dark) -->
      <section
        class="nation-hero on-dark void-corners relative overflow-hidden rounded-[22px] border border-white/12"
        :style="{
          '--nation': nationColor,
          ...(nationImage
            ? { backgroundImage: `linear-gradient(90deg, rgba(6,8,18,.92) 0%, rgba(6,8,18,.68) 58%, rgba(6,8,18,.3) 100%), url(${nationImage})` }
            : {}),
        }"
      >
        <span v-if="launcher.nation.tag && !nationImage" class="nation-mark font-display" aria-hidden="true">{{ launcher.nation.tag }}</span>

        <div class="relative flex flex-wrap items-center gap-5 p-6">
          <div class="nation-emblem grid h-[74px] w-[74px] shrink-0 place-items-center overflow-hidden rounded-[18px]">
            <img v-if="nationIcon" :src="nationIcon" alt="" class="h-full w-full object-cover" />
            <ItemIcon v-else name="bell" :size="44" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/60">ГОСУДАРСТВО</span>
            <h1 class="font-display mt-0.5 truncate text-[32px] font-extrabold leading-[1.06] text-white">{{ launcher.nation.title }}</h1>
            <div class="mt-2.5 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span v-if="launcher.nation.tag" class="tag-chip rounded-full px-2.5 py-0.5 font-mono font-bold text-white">{{ launcher.nation.tag }}</span>
              <span class="on-dark-muted font-medium">{{ nationRoleLabel(launcher.nation.role) }}</span>
              <span v-if="launcher.nation.allianceTitle" class="on-dark-dim">
                · альянс {{ launcher.nation.allianceTitle }}{{ launcher.nation.allianceTag ? ` [${launcher.nation.allianceTag}]` : '' }}
              </span>
            </div>
          </div>
          <div class="shrink-0 text-right">
            <p class="font-mono text-[10.5px] uppercase tracking-wider on-dark-dim">Казна</p>
            <div class="mt-1 flex items-center justify-end gap-2">
              <ItemIcon name="emerald" :size="30" />
              <span class="font-display text-[26px] font-extrabold leading-none text-white">{{ fmt(launcher.nationStats.treasuryBalance) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Nation numbers -->
      <div class="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatSlot v-for="s in nationSlots" :key="s.label" :icon="s.icon" :value="s.value" :label="s.label" />
      </div>

      <!-- Personal contribution + Activity feed -->
      <div class="grid gap-3 lg:grid-cols-12">
        <section class="v-card p-4 lg:col-span-7">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="font-display text-[16px] font-bold t-1">Твой вклад</h2>
            <span class="font-mono text-[11px] t-3">в игре {{ fmtDate(launcher.playerStats.lastSeenAt) }}</span>
          </div>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <StatSlot v-for="s in mySlots" :key="s.label" :icon="s.icon" :value="s.value" :label="s.label" />
          </div>
        </section>

        <section class="v-card p-4 lg:col-span-5">
          <h2 class="font-display text-[16px] font-bold t-1">Последние события</h2>

          <p v-if="!launcher.recentActivity.length" class="mt-4 text-xs leading-6 t-3">
            Пока тихо. Здесь появятся вступления, взносы в казну и решения государства.
          </p>

          <ol v-else class="event-rail mt-3">
            <li
              v-for="item in launcher.recentActivity"
              :key="`${item.eventType}_${item.createdAt}`"
              class="relative pb-3.5 pl-5 last:pb-0"
            >
              <p class="text-[12.5px] font-semibold leading-5 t-1">{{ item.message || item.eventType }}</p>
              <p class="mt-0.5 font-mono text-[10.5px] t-3">{{ fmtDate(item.createdAt) }}</p>
            </li>
          </ol>
        </section>
      </div>
    </template>

    <!-- No nation -->
    <section v-else class="v-card void-corners p-7">
      <div class="flex items-center gap-5">
        <div class="mc-slot h-[72px] w-[72px] shrink-0"><ItemIcon name="bell" :size="44" /></div>
        <div>
          <span class="kicker">ПОЛИТИКА МИРА</span>
          <h1 class="font-display mt-1 text-[24px] font-extrabold t-1">Ты пока не в государстве</h1>
          <p class="mt-1.5 max-w-[540px] text-sm leading-6 t-2">
            Вступи в государство или создай своё на сайте — здесь появятся казна, территория, престиж, твоя роль и лента событий.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.nation-hero {
  background-color: #090c18;
  background-image:
    radial-gradient(ellipse 55% 140% at 0% 50%, color-mix(in srgb, var(--nation) 36%, transparent), transparent 70%),
    linear-gradient(180deg, #121528, #080a14);
  background-size: cover;
  background-position: center;
}
.nation-mark {
  position: absolute;
  right: -0.05em;
  bottom: -0.3em;
  font-size: 140px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  color: color-mix(in srgb, var(--nation) 24%, transparent);
  pointer-events: none;
  user-select: none;
}
.nation-emblem {
  background: color-mix(in srgb, var(--nation) 26%, rgba(0, 0, 0, 0.4));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nation) 52%, transparent), 0 14px 28px rgba(0, 0, 0, 0.38);
}
.tag-chip {
  background: color-mix(in srgb, var(--nation) 30%, rgba(0, 0, 0, 0.35));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nation) 55%, transparent);
}
.event-rail li::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 7px;
  width: 7px;
  height: 7px;
  border-radius: 2px;
  background: var(--acc);
}
.event-rail li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 7px;
  top: 18px;
  bottom: 2px;
  width: 1px;
  background: var(--hairline-strong);
}
</style>
