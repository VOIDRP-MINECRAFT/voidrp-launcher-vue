<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useLauncherStore } from '../stores/launcher'
import { playSlotClick } from '../services/launcherSfx'

const launcher = useLauncherStore()
const query = ref('')

onMounted(() => {
  void launcher.getMods()
})

const filteredList = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return launcher.mods.list
  return launcher.mods.list.filter(
    (m) =>
      m.displayName.toLowerCase().includes(q) ||
      (m.description && m.description.toLowerCase().includes(q)) ||
      m.path.toLowerCase().includes(q),
  )
})

const optionalMods = computed(() => filteredList.value.filter((m) => !m.required))
const requiredMods = computed(() => filteredList.value.filter((m) => m.required))
const enabledCount = computed(() => launcher.mods.list.filter((m) => !m.required && m.enabled).length)
const totalOptional = computed(() => launcher.mods.list.filter((m) => !m.required).length)

function onToggle(path: string, enabled: boolean) {
  playSlotClick()
  void launcher.toggleMod(path, enabled)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <span class="kicker">СОСТАВ КЛИЕНТА</span>
        <h1 class="font-display mt-1 text-[26px] font-extrabold leading-tight t-1">Моды сборки</h1>
        <p class="mt-1 text-sm t-2">
          Опциональные моды можно включать и отключать. Изменения применяются при следующем запуске.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <div v-if="launcher.mods.list.length > 0" class="relative">
          <svg class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 t-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="query"
            type="search"
            placeholder="Поиск мода…"
            class="input-modern h-9 w-52 rounded-[11px] pl-8 pr-3 text-xs"
          />
        </div>
        <button
          v-if="!launcher.mods.loading"
          type="button"
          class="btn-glass h-9 shrink-0 rounded-[11px] px-3.5 text-xs font-semibold"
          @click="launcher.getMods()"
        >
          Обновить
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="launcher.mods.loading" class="v-card flex items-center gap-3 p-6 t-2">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-[var(--acc)] border-t-transparent"></div>
      <span class="text-sm">Загружаем список модов…</span>
    </div>

    <!-- Empty -->
    <div v-else-if="launcher.mods.list.length === 0" class="v-card flex flex-col items-start gap-3 p-6">
      <p class="text-sm font-bold t-1">Список модов не загрузился</p>
      <p class="text-xs t-3">Проверь подключение к интернету и обнови список.</p>
      <button type="button" class="btn-acc rounded-[11px] px-4 py-2 text-xs font-bold" @click="launcher.getMods()">
        Обновить список
      </button>
    </div>

    <template v-else>
      <div v-if="optionalMods.length === 0 && requiredMods.length === 0" class="v-card p-6 text-center text-sm t-3">
        По запросу «{{ query }}» моды не найдены.
      </div>

      <!-- Optional mods -->
      <section v-if="optionalMods.length" class="v-card p-3">
        <div class="flex items-baseline justify-between px-2.5 pb-2 pt-1">
          <h2 class="font-display text-[15px] font-bold t-1">Опциональные моды</h2>
          <span class="font-mono text-[11px] t-3">включено {{ enabledCount }} / {{ totalOptional }}</span>
        </div>
        <div class="grid gap-1.5 md:grid-cols-2">
          <label
            v-for="mod in optionalMods"
            :key="mod.path"
            class="flex cursor-pointer items-center gap-3 rounded-[12px] border border-transparent px-3 py-2.5 transition hover:border-[var(--hairline)] hover:bg-[var(--surface-2)]"
            :title="mod.path"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate text-[13.5px] font-bold" :class="mod.enabled ? 't-1' : 't-3'">{{ mod.displayName }}</p>
              <p class="truncate text-[11.5px] t-3">
                {{ mod.description || (mod.enabled ? 'Включён' : 'Выключен') }}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="mod.enabled"
              class="relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200"
              :class="mod.enabled ? 'bg-[var(--acc)]' : 'bg-[var(--surface-hover)]'"
              @click.prevent="onToggle(mod.path, !mod.enabled)"
            >
              <span
                class="absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-all duration-200"
                :class="mod.enabled ? 'left-[19px]' : 'left-[3px]'"
              ></span>
            </button>
          </label>
        </div>
      </section>

      <!-- Required mods -->
      <section v-if="requiredMods.length" class="v-card p-3">
        <div class="flex items-baseline justify-between px-2.5 pb-2 pt-1">
          <h2 class="font-display text-[15px] font-bold t-2">Обязательные моды</h2>
          <span class="font-mono text-[11px] t-3">{{ requiredMods.length }} · нужны для входа</span>
        </div>
        <div class="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="mod in requiredMods"
            :key="mod.path"
            class="flex items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2"
            :title="mod.path"
          >
            <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--acc)] opacity-75"></span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-[12.5px] font-semibold t-1">{{ mod.displayName }}</p>
              <p v-if="mod.description" class="truncate text-[11px] t-3">{{ mod.description }}</p>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
