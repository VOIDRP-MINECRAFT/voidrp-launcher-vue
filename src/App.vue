<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useLauncherStore } from './stores/launcher'
import { getTheme } from './theme/themes'
import { resolveWorldAccent } from './data/worldVisuals'
import TitleBar from './components/TitleBar.vue'
import ToastHost from './components/ToastHost.vue'
import CrashModal from './components/CrashModal.vue'
import ConsentModal from './components/ConsentModal.vue'
import PreflightModal from './components/PreflightModal.vue'
import SplashScreen from './components/SplashScreen.vue'
import UpdateScreen from './components/UpdateScreen.vue'

const launcher = useLauncherStore()
const router = useRouter()
const route = useRoute()

const isUpdateMode = new URLSearchParams(window.location.search).get('boot') === 'update'
const updaterStatus = ref<Record<string, unknown> | null>(null)
let offUpdater: (() => void) | null = null

const splashProgress = computed(() => {
  const p = launcher.progress
  return p?.visible && p.percent > 0 ? p.percent : launcher.initProgress
})
const splashDetail = computed(() => (launcher.progress?.visible ? launcher.progress.details : ''))

onMounted(() => {
  const desktop = window.desktop
  if (isUpdateMode) {
    offUpdater = desktop?.onUpdaterStatus?.((s) => {
      updaterStatus.value = s as unknown as Record<string, unknown>
    }) ?? null
    return
  }
  void launcher.initializeApp()
})

function recheckConsents() {
  if (launcher.consents?.missing?.length) void launcher.loadConsents()
}
window.addEventListener('focus', recheckConsents)

onBeforeUnmount(() => {
  window.removeEventListener('focus', recheckConsents)
  offUpdater?.()
  if (!isUpdateMode) launcher.dispose()
})

watch(
  () => [launcher.isAuthenticated, route.path] as const,
  ([isAuthenticated, currentPath]) => {
    if (isUpdateMode) return
    if (isAuthenticated) {
      if (currentPath === '/login') {
        void router.replace('/home')
      }
      return
    }
    if (currentPath !== '/login') {
      void router.replace('/login')
    }
  },
  { immediate: true },
)

function parseHex(hex: string | null | undefined): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return [139, 92, 246]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mixRgb(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t))
}

function serverAccentVars(): Record<string, string> {
  const active = launcher.serverList.find((s) => s.slug === launcher.selectedSlug)
  const base = parseHex(resolveWorldAccent(active))
  const second = mixRgb(base, [28, 18, 86], 0.32)
  const soft = mixRgb(base, [255, 255, 255], 0.28)
  const pale = mixRgb(base, [255, 255, 255], 0.56)
  const rgb = (c: number[]) => c.join(', ')
  const hex = (c: number[]) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
  return {
    '--acc': hex(base),
    '--acc-2': hex(second),
    '--acc-soft': hex(soft),
    '--acc-pale': pale ? hex(pale) : '#d5c8fb',
    '--acc-rgb': rgb(base),
    '--acc-2-rgb': rgb(second),
    '--acc-soft-rgb': rgb(soft),
  }
}

const themeVars = computed<Record<string, string>>(() => {
  const theme = getTheme(launcher.themeId)
  const vars = { ...theme.vars }
  if (theme.followsServerAccent) Object.assign(vars, serverAccentVars())
  return vars
})

watchEffect(() => {
  const root = document.documentElement
  for (const [key, value] of Object.entries(themeVars.value)) {
    root.style.setProperty(key, value)
  }
  root.dataset.mode = getTheme(launcher.themeId).mode ?? 'dark'
})
</script>

<template>
  <div class="relative flex h-screen w-full flex-col overflow-hidden bg-[var(--bg-0)] t-1" :style="themeVars">
    <!-- Ambient backdrop -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="aurora aurora--1"></div>
      <div class="aurora aurora--2"></div>
      <div class="aurora aurora--3"></div>
    </div>
    <div class="bg-voxel-grid"></div>
    <div class="bg-noise"></div>
    <div class="vignette"></div>

    <!-- Custom Frameless Window TitleBar -->
    <TitleBar :compact="isUpdateMode" />

    <!-- Startup self-update window -->
    <UpdateScreen v-if="isUpdateMode" :status="updaterStatus" />

    <template v-else>
      <div class="relative z-10 min-h-0 flex-1 overflow-hidden">
        <RouterView />
        <PreflightModal v-if="launcher.isAuthenticated" />
        <CrashModal v-if="launcher.isAuthenticated" />
        <ConsentModal v-if="launcher.initialized && launcher.isAuthenticated" />
        <ToastHost />
      </div>

      <Transition name="splash">
        <SplashScreen
          v-if="!launcher.initialized"
          :status-text="launcher.statusText"
          :detail="splashDetail"
          :progress="splashProgress"
          :error="launcher.bootError"
          @retry="launcher.initializeApp()"
        />
      </Transition>
    </template>
  </div>
</template>

<style>
.splash-enter-active {
  transition: opacity 0.25s ease;
}
.splash-enter-from {
  opacity: 0;
}
.splash-leave-active {
  transition: opacity 0.55s cubic-bezier(0.4, 0, 0.2, 1), transform 0.55s cubic-bezier(0.4, 0, 0.2, 1);
}
.splash-leave-to {
  opacity: 0;
  transform: scale(1.03);
}
</style>
