<script setup lang="ts">
import { ref } from 'vue'
import { useLauncherStore, API_BASE } from '../stores/launcher'

const launcher = useLauncherStore()

const url = ref('')
const comment = ref('')
const loading = ref(false)
const successMsg = ref('')
const errorMsg = ref('')

const ALLOWED_DOMAINS = ['modrinth.com', 'curseforge.com', 'minecraft-inside.ru']

const SOURCES = [
  { name: 'Modrinth', href: 'https://modrinth.com', tone: '#10b981' },
  { name: 'CurseForge', href: 'https://www.curseforge.com', tone: '#f97316' },
  { name: 'Minecraft-Inside', href: 'https://minecraft-inside.ru', tone: '#38bdf8' },
]

function detectSource(u: string): string {
  if (u.includes('modrinth.com')) return 'Modrinth'
  if (u.includes('curseforge.com')) return 'CurseForge'
  if (u.includes('minecraft-inside.ru')) return 'Minecraft-Inside'
  return ''
}

function validateUrl(u: string): string | null {
  u = u.trim()
  if (!u) return 'Вставьте ссылку на мод'
  try {
    const src = u.includes('://') ? u : `https://${u}`
    const host = new URL(src).hostname.toLowerCase().replace(/^www\./, '')
    if (!ALLOWED_DOMAINS.includes(host)) {
      return 'Разрешены только: modrinth.com, curseforge.com, minecraft-inside.ru'
    }
  } catch {
    return 'Некорректная ссылка'
  }
  return null
}

async function submit() {
  successMsg.value = ''
  errorMsg.value = ''
  const err = validateUrl(url.value)
  if (err) { errorMsg.value = err; return }

  loading.value = true
  try {
    const resp = await fetch(`${API_BASE}/api/mod-suggestions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.value.trim(), comment: comment.value.trim() || null }),
    })
    const data = await resp.json() as { ok: boolean; message: string }
    if (data.ok) {
      successMsg.value = data.message || 'Предложение отправлено!'
      url.value = ''
      comment.value = ''
    } else {
      errorMsg.value = data.message || 'Ошибка при отправке'
    }
  } catch {
    errorMsg.value = 'Не удалось связаться с ядром лаунчера'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="max-w-[760px] space-y-4">
    <div>
      <span class="kicker">РАЗВИТИЕ СБОРКИ</span>
      <h1 class="font-display mt-1 text-[26px] font-extrabold leading-tight t-1">Предложить мод</h1>
      <p class="mt-1 text-sm t-2">
        Нашли полезный мод? Отправьте ссылку — администрация рассмотрит его для добавления на сервер.
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="d in SOURCES"
        :key="d.name"
        type="button"
        class="btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
        @click="launcher.openExternal(d.href)"
      >
        <span class="h-2 w-2 rounded-full" :style="{ background: d.tone }"></span>
        <span>{{ d.name }}</span>
        <svg class="h-3 w-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
        </svg>
      </button>
    </div>

    <div class="v-card p-5">
      <div class="flex flex-col gap-4">
        <div>
          <label class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.15em] t-3">
            Ссылка на мод <span class="text-rose-400">*</span>
          </label>
          <div class="relative">
            <input
              v-model="url"
              type="url"
              placeholder="https://modrinth.com/mod/..."
              class="input-modern h-11 w-full rounded-[12px] pl-4 pr-28 text-sm"
              @keydown.enter.prevent="submit"
            />
            <span
              v-if="detectSource(url)"
              class="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-[rgba(var(--acc-rgb),0.35)] bg-[rgba(var(--acc-rgb),0.15)] px-2.5 py-0.5 font-mono text-[10px] font-bold t-acc"
            >
              {{ detectSource(url) }}
            </span>
          </div>
        </div>

        <div>
          <label class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.15em] t-3">
            Комментарий <span class="opacity-60">(необязательно)</span>
          </label>
          <textarea
            v-model="comment"
            rows="3"
            placeholder="Для чего этот мод? Почему стоит добавить его на сервер?"
            class="input-modern w-full resize-none rounded-[12px] px-4 py-2.5 text-sm"
          />
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            class="btn-acc rounded-[12px] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
            :disabled="loading || !url.trim()"
            @click="submit"
          >
            {{ loading ? 'Отправка…' : 'Отправить предложение' }}
          </button>
        </div>

        <div v-if="successMsg" class="flex items-center gap-2 rounded-[11px] border border-emerald-500/30 bg-emerald-500/12 px-4 py-2.5 text-xs font-medium text-emerald-500">
          <svg class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          {{ successMsg }}
        </div>
        <div v-if="errorMsg" class="flex items-center gap-2 rounded-[11px] border border-rose-500/30 bg-rose-500/12 px-4 py-2.5 text-xs font-medium text-rose-500">
          <svg class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
          {{ errorMsg }}
        </div>
      </div>
    </div>

    <p class="text-xs t-3">
      Предложения рассматриваются администрацией сервера. Мы не гарантируем добавление каждого предложенного мода.
    </p>
  </div>
</template>
