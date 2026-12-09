<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { SITE_BASE, useLauncherStore } from '../stores/launcher'

const launcher = useLauncherStore()
const open = computed(() => launcher.isAuthenticated && Boolean(launcher.consents?.missing?.length))

const offer = ref(false)
const personal = ref(false)
const distribution = reactive({ profile: false, map: false, purchases: false })
const saving = ref(false)
const tried = ref(false)
const error = ref('')
const requiredBox = ref<HTMLElement | null>(null)

watch(open, (value) => {
  if (!value) return
  offer.value = false
  personal.value = false
  tried.value = false
  error.value = ''
  Object.assign(distribution, launcher.consents?.distribution ?? {})
}, { immediate: true })

const CHANGES = [
  'Согласие на обработку персональных данных теперь отдельный документ.',
  'Появились «Условия платных услуг»: как выдаются покупки и как вернуть деньги.',
  'В политике для каждой цели указано, какие данные нужны, кто их получает и сколько они хранятся.',
  'Наказание назначает человек, его можно обжаловать в течение 30 дней.',
  'Изменения документов вступают в силу через 14 дней после публикации.',
  'Вы сами решаете, что о вас видно публично.',
]

const DOCS = [
  { path: '/offer', label: 'Договор оферты' },
  { path: '/paid-terms', label: 'Условия платных услуг' },
  { path: '/privacy', label: 'Политика конфиденциальности' },
  { path: '/consent', label: 'Согласие на обработку данных' },
  { path: '/distribution', label: 'Согласие на распространение' },
]

const CATEGORIES = [
  { key: 'profile', title: 'Публичный профиль', desc: 'Имя, описание, статус, изображения и ссылки на вашей странице профиля.' },
  { key: 'map', title: 'Место на карте мира', desc: 'Где вы находитесь, пока вы на сервере, и подпись ника у ваших личных территорий.' },
  { key: 'purchases', title: 'Покупки в магазине', desc: 'Ваш ник рядом с покупкой в списке последних покупок и в топе покупателей.' },
] as const

const canSubmit = computed(() => offer.value && personal.value)

function openDoc(path: string) {
  void launcher.openExternal(`${SITE_BASE}${path}`)
}

async function submit() {
  tried.value = true
  error.value = ''
  if (!canSubmit.value) {
    await nextTick()
    requiredBox.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  if (saving.value) return
  saving.value = true
  try {
    await launcher.submitConsents({ accept_offer: true, accept_personal_data: true, distribution: { ...distribution } })
  } catch (e: unknown) {
    error.value = e instanceof Error && e.message ? e.message : 'Не удалось сохранить согласие. Проверьте интернет и попробуйте ещё раз.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Transition name="consent-fade">
    <div
      v-if="open"
      class="fixed inset-x-0 bottom-0 top-[36px] z-[260] flex items-center justify-center p-6"
      style="background: rgba(4, 6, 12, 0.8); backdrop-filter: blur(8px);"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-title"
    >
      <div class="panel panel--strong panel--edge void-corners flex max-h-[calc(100vh-84px)] w-full max-w-[600px] flex-col overflow-hidden">
        <div class="overflow-y-auto px-6 pb-3 pt-6">
          <span class="kicker">ОБНОВЛЕНИЕ ДОКУМЕНТОВ</span>
          <h2 id="consent-title" class="font-display mt-1 text-xl font-extrabold leading-tight t-1">Мы обновили правила проекта</h2>
          <p class="mt-1.5 text-xs leading-5 t-2">
            Прочитайте, что поменялось, и подтвердите новые условия, чтобы продолжить играть.
          </p>

          <div class="mt-4 rounded-[13px] border border-[rgba(var(--acc-rgb),0.3)] bg-[rgba(var(--acc-rgb),0.09)] p-4">
            <p class="text-xs font-bold t-1">Что изменилось</p>
            <ul class="mt-2 flex flex-col gap-1.5">
              <li v-for="item in CHANGES" :key="item" class="flex gap-2 text-xs leading-5 t-2">
                <span class="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-[var(--acc)]"></span>{{ item }}
              </li>
            </ul>
            <div class="mt-3 flex flex-wrap gap-1.5">
              <button
                v-for="doc in DOCS"
                :key="doc.path"
                type="button"
                class="btn-glass inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-[11px] font-semibold"
                @click="openDoc(doc.path)"
              >
                <span>{{ doc.label }}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="11" height="11">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </button>
            </div>
          </div>

          <fieldset
            ref="requiredBox"
            class="mt-4 rounded-[13px] border p-4"
            :class="tried && !canSubmit ? 'border-rose-500/60' : 'border-[var(--hairline-strong)]'"
          >
            <legend class="px-1.5 text-xs font-bold t-1">Обязательные согласия</legend>
            <label class="flex cursor-pointer items-start gap-2.5 text-xs leading-5 t-1">
              <input v-model="offer" type="checkbox" class="mt-0.5 h-4 w-4 flex-none accent-[var(--acc)]" />
              <span>
                Принимаю условия
                <a href="#" class="font-bold t-acc underline underline-offset-2" @click.prevent="openDoc('/offer')">Договора оферты</a>
              </span>
            </label>
            <label class="mt-2.5 flex cursor-pointer items-start gap-2.5 text-xs leading-5 t-1">
              <input v-model="personal" type="checkbox" class="mt-0.5 h-4 w-4 flex-none accent-[var(--acc)]" />
              <span>
                Даю
                <a href="#" class="font-bold t-acc underline underline-offset-2" @click.prevent="openDoc('/consent')">согласие на обработку персональных данных</a>
                и подтверждаю, что ознакомлен(а) с
                <a href="#" class="font-bold t-acc underline underline-offset-2" @click.prevent="openDoc('/privacy')">Политикой конфиденциальности</a>
              </span>
            </label>
            <p v-if="tried && !canSubmit" class="mt-2.5 text-xs font-semibold text-rose-500" role="alert">Отметьте оба обязательных согласия.</p>
          </fieldset>

          <fieldset class="mt-4 rounded-[13px] border border-[var(--hairline-strong)] p-4">
            <legend class="px-1.5 text-xs font-bold t-1">Что можно показывать всем (по желанию)</legend>
            <label
              v-for="cat in CATEGORIES"
              :key="cat.key"
              class="mt-2 flex cursor-pointer items-start gap-2.5 rounded-[11px] border p-3 first-of-type:mt-0"
              :class="distribution[cat.key]
                ? 'border-[rgba(var(--acc-rgb),0.4)] bg-[rgba(var(--acc-rgb),0.1)]'
                : 'border-[var(--hairline)] bg-[var(--surface-1)]'"
            >
              <input v-model="distribution[cat.key]" type="checkbox" class="mt-0.5 h-4 w-4 flex-none accent-[var(--acc)]" />
              <span class="flex flex-col gap-0.5">
                <span class="text-xs font-bold t-1">{{ cat.title }}</span>
                <span class="text-[11.5px] leading-5 t-2">{{ cat.desc }}</span>
              </span>
            </label>
            <p class="mt-2.5 text-[11px] leading-5 t-3">
              Без отметки эти сведения не публикуются. Выбор можно изменить в любой момент на сайте.
            </p>
          </fieldset>

          <p v-if="error" class="mt-3 rounded-[11px] border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-500" role="alert">{{ error }}</p>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] px-6 py-4">
          <p class="max-w-[280px] text-[11px] leading-4 t-3">
            Не согласны — выйдите из аккаунта. Удалить аккаунт можно письмом на support@void-rp.ru.
          </p>
          <div class="flex gap-2">
            <button type="button" class="btn-glass rounded-[11px] px-4 py-2 text-xs font-semibold" :disabled="saving" @click="launcher.logout()">
              Выйти
            </button>
            <button type="button" class="btn-acc rounded-[11px] px-4 py-2 text-xs font-bold" :disabled="saving" @click="submit">
              {{ saving ? 'Сохраняем…' : 'Принять и продолжить' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.consent-fade-enter-active, .consent-fade-leave-active { transition: opacity 0.2s ease; }
.consent-fade-enter-from, .consent-fade-leave-to { opacity: 0; }
</style>
