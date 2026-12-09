import { resolveWorldFallbackIcon } from '../data/worldVisuals'

const API_PUBLIC_HEAD = 'https://api.void-rp.ru/api/v1/public/player-head'

function hashNick(nick: string): number {
  let h = 0
  for (let i = 0; i < nick.length; i += 1) {
    h = (h * 31 + nick.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export function localHeadFallback(nick?: string | null): string {
  const variant = hashNick(String(nick || 'Steve')) % 2 === 0 ? 'steve' : 'alex'
  return `./skins/head-${variant}.webp`
}

export function localBodyFallback(nick?: string | null, pose: 'left' | 'right' = 'right'): string {
  const variant = hashNick(String(nick || 'Steve')) % 2 === 0 ? 'steve' : 'alex'
  return `./skins/${variant}-${pose}.webp`
}

export function primaryPlayerHeadUrl(nick?: string | null, explicitPreview?: string | null): string {
  if (explicitPreview) return explicitPreview
  const clean = String(nick || '').trim()
  if (!clean) return localHeadFallback('Steve')
  return `${API_PUBLIC_HEAD}/${encodeURIComponent(clean)}`
}

/**
 * ISP-resilient onerror handler for player heads:
 *   stage 0 -> non-Cloudflare vzge.me (BunnyCDN)
 *   stage 1 -> bundled local WebP head (./skins/head-steve|alex.webp)
 * Never leaves a broken image icon even when Cloudflare / mc-heads.net is blocked.
 */
export function onPlayerHeadError(event: Event, nick?: string | null): void {
  const img = event.target as HTMLImageElement | null
  if (!img) return
  const stage = Number(img.dataset.hfb || 0)
  const clean = String(nick || '').trim()
  if (stage === 0 && clean) {
    img.dataset.hfb = '1'
    img.src = `https://vzge.me/face/64/${encodeURIComponent(clean)}.png`
  } else if (stage < 2) {
    img.dataset.hfb = '2'
    img.onerror = null
    img.src = localHeadFallback(clean)
  }
}

export function onServerIconError(event: Event, server?: { slug?: string | null; name?: string | null } | null): void {
  const img = event.target as HTMLImageElement | null
  if (!img) return
  const stage = Number(img.dataset.sfb || 0)
  if (stage === 0) {
    img.dataset.sfb = '1'
    const fb = resolveWorldFallbackIcon(server)
    if (fb && !img.src.endsWith(fb.replace('./', '/'))) {
      img.src = fb
      return
    }
  }
  if (stage < 2) {
    img.dataset.sfb = '2'
    img.onerror = null
    img.src = './logo.jpg'
  }
}
