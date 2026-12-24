export interface WorldVisualPreset {
  accent: string
  banner: string
  hero: string
  icon?: string
  tag: string
}

export const WORLD_PRESETS: Record<string, WorldVisualPreset> = {
  voidrp: {
    accent: '#8b5cf6',
    banner: './worlds/evolution.webp',
    hero: './worlds/hero-evolution.webp',
    icon: './worlds/evolution-icon.webp',
    tag: 'ТЕХНО-МАГИЯ · RPG',
  },
  evolution: {
    accent: '#8b5cf6',
    banner: './worlds/evolution.webp',
    hero: './worlds/hero-evolution.webp',
    icon: './worlds/evolution-icon.webp',
    tag: 'ТЕХНО-МАГИЯ · RPG',
  },
  vexvol: {
    accent: '#38bdf8',
    banner: './worlds/vexvol.webp',
    hero: './worlds/hero-vexvol.webp',
    icon: './worlds/vexvol-icon.webp',
    tag: 'ПАРТНЁРСКИЙ МИР',
  },
  royale: {
    accent: '#f97316',
    banner: './worlds/royale.webp',
    hero: './worlds/hero-royale.webp',
    icon: './worlds/royale-icon.webp',
    tag: 'КОРОЛЕВСКАЯ БИТВА',
  },
  build: {
    accent: '#f5b942',
    banner: './worlds/build.webp',
    hero: './worlds/hero-build.webp',
    icon: './worlds/build-icon.webp',
    tag: 'ТУРНИР СТРОЙКИ',
  },
  skyblock: {
    accent: '#10b981',
    banner: './worlds/skyblock.webp',
    hero: './worlds/hero-skyblock.webp',
    icon: './worlds/skyblock-icon.webp',
    tag: 'ONEBLOCK · SKYBLOCK',
  },
  desert: {
    accent: '#f59e0b',
    banner: './worlds/desert.webp',
    hero: './worlds/hero-desert.webp',
    icon: './worlds/desert-icon.webp',
    tag: 'CREATE · ПУСТЫНЯ',
  },
  classic: {
    accent: '#22c55e',
    banner: './worlds/classic.webp',
    hero: './worlds/hero-classic.webp',
    icon: './worlds/classic-icon.webp',
    tag: '1.8–26.4 · BEDROCK',
  },
}

interface ServerLike {
  slug?: string | null
  name?: string | null
  accentColor?: string | null
  bannerUrl?: string | null
  iconUrl?: string | null
  loader?: string | null
}

function matchPreset(server?: ServerLike | null): WorldVisualPreset | null {
  if (!server) return null
  const slug = String(server.slug || '').toLowerCase()
  if (slug && WORLD_PRESETS[slug]) return WORLD_PRESETS[slug]
  const name = String(server.name || '').toLowerCase()
  if (name.includes('royale') || name.includes('роял') || name.includes('битв')) return WORLD_PRESETS.royale
  if (name.includes('build') || name.includes('стройк') || name.includes('турнир')) return WORLD_PRESETS.build
  if (name.includes('skyblock') || name.includes('oneblock') || name.includes('скайблок')) return WORLD_PRESETS.skyblock
  if (name.includes('desert') || name.includes('пустын')) return WORLD_PRESETS.desert
  if (name.includes('classic') || name.includes('clasic') || name.includes('shkololo')) return WORLD_PRESETS.classic
  if (name.includes('vexvol')) return WORLD_PRESETS.vexvol
  if (name.includes('evolution') || name.includes('voidrp')) return WORLD_PRESETS.voidrp
  return null
}

export function resolveWorldAccent(server?: ServerLike | null): string {
  return server?.accentColor || matchPreset(server)?.accent || '#8b5cf6'
}

export function resolveWorldBanner(server?: ServerLike | null): string {
  const preset = matchPreset(server)
  if (preset?.banner) return preset.banner
  return server?.bannerUrl || './worlds/evolution.webp'
}

export function resolveWorldHero(server?: ServerLike | null): string | null {
  const preset = matchPreset(server)
  return preset?.hero || null
}

export function resolveWorldIcon(server?: ServerLike | null): string {
  return server?.iconUrl || matchPreset(server)?.icon || './logo.jpg'
}

export function resolveWorldFallbackIcon(server?: ServerLike | null): string {
  return matchPreset(server)?.icon || './logo.jpg'
}

export function resolveWorldTag(server?: ServerLike | null): string {
  const preset = matchPreset(server)
  if (preset?.tag) return preset.tag
  return server?.loader ? server.loader.toUpperCase() : 'ИГРОВОЙ МИР'
}
