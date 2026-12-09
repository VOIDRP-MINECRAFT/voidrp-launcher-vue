<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLauncherStore } from '../stores/launcher'
import { useLauncherSessionStore } from '../stores/launcherSession'
import ThemePicker from '../components/ThemePicker.vue'
import { playXpChime } from '../services/launcherSfx'

const launcher = useLauncherStore()
const session = useLauncherSessionStore()

const login = ref(session.rememberedLogin)
const password = ref('')
const showPassword = ref(false)

watch(login, (value) => { session.setRememberedLogin(value) })

const canSubmit = computed(() =>
  !launcher.isBusy && login.value.trim().length > 0 && password.value.trim().length > 0,
)

async function submit() {
  playXpChime()
  const result = await launcher.login(login.value, password.value)
  if (result?.ok) password.value = ''
}

const coreOnline = computed(() => launcher.initialized)
</script>

<template>
  <div class="relative flex h-full items-center justify-center overflow-y-auto p-6">
    <!-- Top-right quick theme switcher -->
    <div class="absolute right-5 top-4 z-20">
      <ThemePicker />
    </div>

    <div class="grid w-full max-w-[880px] gap-4 lg:grid-cols-[0.95fr_1.05fr]">
      <!-- Left Obsidian Portal Panel (always dark aesthetic, protected with .on-dark) -->
      <aside class="login-portal on-dark void-corners relative overflow-hidden rounded-[24px] p-7">
        <div class="login-portal__grid" aria-hidden="true" />
        <div class="relative z-10 flex items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white/85">
              <span class="h-1.5 w-1.5 rounded-full" :class="coreOnline ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-amber-400 animate-pulse'" />
              {{ coreOnline ? 'Ядро онлайн' : 'Ожидание ядра' }}
            </span>
            <h2 class="font-display mt-4 text-[26px] font-extrabold leading-[1.12] text-white">
              Портал в миры VoidRP
            </h2>
          </div>
          <img
            :src="'./worlds/voxel-portal.webp'"
            alt=""
            class="login-golem h-[86px] w-[86px] shrink-0 object-contain"
            aria-hidden="true"
          />
        </div>

        <p class="relative z-10 mt-3 text-[13px] leading-6 on-dark-muted">
          Один аккаунт для сайта, личного кабинета и всех игровых миров. Сборка, Java и обновления ставятся автоматически.
        </p>

        <div class="relative z-10 mt-6 space-y-2.5">
          <div class="login-tip">
            <span class="login-tip__num font-mono">01</span>
            <div>
              <p class="text-[13px] font-bold text-white">Единая авторизация</p>
              <p class="mt-0.5 text-[11.5px] leading-5 on-dark-muted">Используй логин или почту от void-rp.ru — пароли в чате больше не нужны.</p>
            </div>
          </div>
          <div class="login-tip">
            <span class="login-tip__num font-mono">02</span>
            <div>
              <p class="text-[13px] font-bold text-white">Авто-проверка сборки</p>
              <p class="mt-0.5 text-[11.5px] leading-5 on-dark-muted">Лаунчер сверяет SHA-256 файлов и докачивает только изменённые моды.</p>
            </div>
          </div>
          <div class="login-tip">
            <span class="login-tip__num font-mono">03</span>
            <div>
              <p class="text-[13px] font-bold text-white">Изолированные миры</p>
              <p class="mt-0.5 text-[11.5px] leading-5 on-dark-muted">Переключайся между серверами в один клик — конфиги и моды не конфликтуют.</p>
            </div>
          </div>
        </div>
      </aside>

      <!-- Right Login Card -->
      <div class="panel panel--strong panel--edge void-corners flex flex-col justify-between rounded-[24px] p-7">
        <div>
          <div class="flex items-center gap-2.5">
            <img :src="'./logo.jpg'" alt="VoidRP" class="h-8 w-8 rounded-xl object-cover ring-1 ring-[rgba(var(--acc-rgb),0.45)]" />
            <span class="kicker !text-[10px]">АВТОРИЗАЦИЯ</span>
          </div>

          <h1 class="font-display mt-3.5 text-[30px] font-extrabold leading-tight t-1">Вход в аккаунт</h1>
          <p class="mt-1.5 text-[13px] leading-5 t-2">
            Войди, чтобы выбрать игровой мир и запустить клиент.
          </p>

          <form class="mt-6 space-y-3.5" @submit.prevent="submit">
            <label class="block">
              <span class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.16em] t-3">Логин или почта</span>
              <input
                v-model="login"
                type="text"
                autocomplete="username"
                placeholder="Введите логин или email"
                class="input-modern h-11 w-full rounded-[13px] px-4 text-sm"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.16em] t-3">Пароль</span>
              <div class="relative">
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Введите пароль"
                  class="input-modern h-11 w-full rounded-[13px] pl-4 pr-11 text-sm"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 t-3 transition hover:bg-[var(--surface-2)] hover:t-1"
                  :title="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
                  @click="showPassword = !showPassword"
                >
                  <svg v-if="!showPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                </button>
              </div>
            </label>

            <button
              type="submit"
              :disabled="!canSubmit"
              class="btn-play mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] text-sm font-extrabold uppercase tracking-wider"
            >
              <svg v-if="launcher.isBusy" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {{ launcher.isBusy ? 'Выполняем вход…' : 'Войти в лаунчер' }}
            </button>
          </form>

          <!-- External links -->
          <div class="mt-4 flex flex-wrap gap-2">
            <button
              v-for="{ label, url } in [
                { label: 'Создать аккаунт', url: launcher.links.registerUrl },
                { label: 'Забыли пароль', url: launcher.links.forgotPasswordUrl },
                { label: 'Подтвердить почту', url: launcher.links.verifyEmailUrl },
              ]"
              :key="label"
              type="button"
              class="btn-glass rounded-[10px] px-3 py-1.5 text-xs font-medium t-2 hover:t-1"
              @click="launcher.openExternal(url)"
            >
              {{ label }}
            </button>
          </div>

          <!-- Progress if any -->
          <div
            v-if="launcher.shouldShowProgress"
            class="mt-5 rounded-[14px] border border-[var(--hairline)] bg-[var(--surface-1)] p-3.5"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-bold t-1">{{ launcher.progress.title || 'Подготовка' }}</p>
                <p class="mt-0.5 truncate font-mono text-[11px] t-3">{{ launcher.progress.details || launcher.statusText }}</p>
              </div>
              <span class="shrink-0 font-mono text-xs font-bold tabular-nums t-acc">{{ Math.round(launcher.progress.percent) }}%</span>
            </div>
            <div class="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div class="progress-acc h-full rounded-full transition-all duration-300" :style="{ width: `${launcher.progress.percent}%` }"></div>
            </div>
          </div>
        </div>

        <div class="mt-5 flex items-center justify-between border-t border-[var(--hairline)] pt-3.5 font-mono text-[10.5px] t-3">
          <span>VoidRP · v{{ launcher.launcherVersionText }}</span>
          <span class="truncate pl-3 text-right">{{ launcher.statusText }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-portal {
  background:
    radial-gradient(ellipse 90% 60% at 88% 8%, rgba(var(--acc-rgb), 0.3), transparent 64%),
    radial-gradient(ellipse 70% 55% at 10% 95%, rgba(56, 189, 248, 0.16), transparent 60%),
    linear-gradient(160deg, #16112c 0%, #090b14 100%);
  border: 1px solid rgba(var(--acc-rgb), 0.3);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);
}
.login-portal__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.22;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.06) 1px, transparent 1px);
  background-size: 28px 28px;
  mask-image: radial-gradient(ellipse 85% 75% at 70% 20%, #000, transparent 82%);
}
.login-golem {
  filter: drop-shadow(0 12px 24px rgba(var(--acc-rgb), 0.5));
  animation: golemFloat 5.2s ease-in-out infinite;
}
@keyframes golemFloat {
  0%, 100% { transform: translateY(0) rotate(-1deg); }
  50% { transform: translateY(-6px) rotate(1.5deg); }
}
.login-tip {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 11px 13px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.09);
}
.login-tip__num {
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 800;
  color: var(--acc-pale);
  background: rgba(var(--acc-rgb), 0.22);
  border: 1px solid rgba(var(--acc-rgb), 0.4);
}
</style>
