<script setup lang="ts">
import { ref } from 'vue'
import { API_BASE } from '../stores/launcher'
import { playSlotClick } from '../services/launcherSfx'

const TYPES = [
  { value: 'suggestion', label: 'Предложение', desc: 'Идея по улучшению сервера или лаунчера', accent: 'var(--acc)' },
  { value: 'bug',        label: 'Баг',         desc: 'Ошибка или некорректное поведение',      accent: '#ef4444' },
  { value: 'complaint',  label: 'Жалоба',      desc: 'Жалоба на игрока или ситуацию',          accent: '#f97316' },
] as const

type FeedbackType = 'suggestion' | 'bug' | 'complaint'

const selectedType = ref<FeedbackType>('suggestion')
const title = ref('')
const body = ref('')
const loading = ref(false)
const successMsg = ref('')
const errorMsg = ref('')

function validate(): string | null {
  if (!title.value.trim()) return 'Введите заголовок'
  if (title.value.trim().length > 200) return 'Заголовок не более 200 символов'
  return null
}

async function submit() {
  successMsg.value = ''
  errorMsg.value = ''
  const err = validate()
  if (err) { errorMsg.value = err; return }

  loading.value = true
  try {
    const resp = await fetch(`${API_BASE}/api/player-feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: selectedType.value,
        title: title.value.trim(),
        body: body.value.trim() || null,
      }),
    })
    const data = await resp.json() as { ok: boolean; message: string }
    if (data.ok) {
      successMsg.value = data.message || 'Обращение отправлено!'
      title.value = ''
      body.value = ''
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
      <span class="kicker">ПОДДЕРЖКА И ИДЕИ</span>
      <h1 class="font-display mt-1 text-[26px] font-extrabold leading-tight t-1">Обратная связь</h1>
      <p class="mt-1 text-sm t-2">
        Нашли баг, хотите предложить идею или пожаловаться? Мы обязательно рассмотрим обращение.
      </p>
    </div>

    <div class="grid gap-2.5 sm:grid-cols-3">
      <button
        v-for="t in TYPES"
        :key="t.value"
        type="button"
        class="flex flex-col items-start gap-1 rounded-[14px] border p-3.5 text-left transition"
        :class="selectedType === t.value
          ? 'bg-[rgba(var(--acc-rgb),0.12)]'
          : 'border-[var(--hairline)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]'"
        :style="selectedType === t.value ? { borderColor: t.accent } : {}"
        @click="playSlotClick(); selectedType = t.value"
      >
        <span class="flex items-center gap-2 text-[13px] font-bold t-1">
          <span class="h-2 w-2 rounded-full" :style="{ background: t.accent }"></span>
          {{ t.label }}
        </span>
        <span class="text-[11px] leading-4 t-3">{{ t.desc }}</span>
      </button>
    </div>

    <div class="v-card p-5">
      <div class="flex flex-col gap-4">
        <div>
          <label class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.15em] t-3">
            Заголовок <span class="text-rose-400">*</span>
          </label>
          <input
            v-model="title"
            type="text"
            placeholder="Кратко опишите суть…"
            maxlength="200"
            class="input-modern h-11 w-full rounded-[12px] px-4 text-sm"
            @keydown.enter.prevent="submit"
          />
        </div>

        <div>
          <label class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.15em] t-3">
            Подробное описание <span class="opacity-60">(необязательно)</span>
          </label>
          <textarea
            v-model="body"
            rows="4"
            placeholder="Расскажите подробнее…"
            class="input-modern w-full resize-none rounded-[12px] px-4 py-2.5 text-sm"
          />
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            class="btn-acc rounded-[12px] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
            :disabled="loading || !title.trim()"
            @click="submit"
          >
            {{ loading ? 'Отправка…' : 'Отправить обращение' }}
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

    <p class="text-xs t-3">Обращения рассматриваются администрацией сервера.</p>
  </div>
</template>
