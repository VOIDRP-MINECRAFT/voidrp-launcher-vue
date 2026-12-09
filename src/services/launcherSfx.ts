import { ref } from 'vue'

const SFX_KEY = 'voidrp_launcher_sfx_v1'

function readStored(): boolean {
  try {
    return localStorage.getItem(SFX_KEY) === '1'
  } catch {
    return false
  }
}

export const sfxEnabled = ref<boolean>(readStored())

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function toggleSfx(): void {
  sfxEnabled.value = !sfxEnabled.value
  try {
    localStorage.setItem(SFX_KEY, sfxEnabled.value ? '1' : '0')
  } catch {
    /* ignore */
  }
  if (sfxEnabled.value) playXpChime()
}

export function playSlotClick(): void {
  if (!sfxEnabled.value) return
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(540, now)
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.05)
  gain.gain.setValueAtTime(0.05, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(now)
  osc.stop(now + 0.06)
}

export function playXpChime(): void {
  if (!sfxEnabled.value) return
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  ;[880, 1318.5].forEach((freq, idx) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    const t0 = now + idx * 0.065
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t0)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(0.05, t0 + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.22)
  })
}
