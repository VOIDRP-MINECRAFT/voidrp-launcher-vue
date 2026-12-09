export interface LauncherTheme {
  id: string
  name: string
  subtitle: string
  swatch: [string, string]
  mode?: 'light' | 'dark'
  followsServerAccent?: boolean
  vars: Record<string, string>
}

export const STORAGE_KEY = 'voidrp_launcher_theme_v1'
export const DEFAULT_THEME_ID = 'server'

function rgb(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '139, 92, 246'
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

function accent(acc: string, acc2: string, soft: string, pale: string): Record<string, string> {
  return {
    '--acc': acc,
    '--acc-2': acc2,
    '--acc-soft': soft,
    '--acc-pale': pale,
    '--acc-rgb': rgb(acc),
    '--acc-2-rgb': rgb(acc2),
    '--acc-soft-rgb': rgb(soft),
  }
}

function darkSurface(
  bg0: string,
  bg1: string,
  panel: string,
  panelStrong: string,
  titlebar: string,
): Record<string, string> {
  return {
    '--bg-0': bg0,
    '--bg-1': bg1,
    '--panel': panel,
    '--panel-strong': panelStrong,
    '--titlebar-bg': titlebar,
    '--surface-1': 'rgba(255, 255, 255, 0.032)',
    '--surface-2': 'rgba(255, 255, 255, 0.055)',
    '--surface-hover': 'rgba(255, 255, 255, 0.085)',
    '--hairline': 'rgba(255, 255, 255, 0.085)',
    '--hairline-strong': 'rgba(255, 255, 255, 0.16)',
    '--text-1': '#f4f6fc',
    '--text-2': 'rgba(226, 232, 248, 0.72)',
    '--text-3': 'rgba(186, 198, 224, 0.48)',
    '--input-bg': 'rgba(6, 9, 18, 0.65)',
    '--input-border': 'rgba(255, 255, 255, 0.11)',
    '--select-bg': '#0c1020',
  }
}

export const LAUNCHER_THEMES: LauncherTheme[] = [
  {
    id: 'server',
    name: 'По серверу',
    subtitle: 'Акцент выбранного мира',
    swatch: ['#8b5cf6', '#6d55e8'],
    followsServerAccent: true,
    vars: darkSurface(
      '#05060b',
      '#090c17',
      'rgba(11, 14, 24, 0.76)',
      'rgba(10, 13, 22, 0.92)',
      'rgba(7, 9, 16, 0.92)',
    ),
  },
  {
    id: 'abyss',
    name: 'Абисс',
    subtitle: 'Глубокий циан',
    swatch: ['#22d3ee', '#0e7490'],
    vars: {
      ...accent('#22d3ee', '#0e7490', '#7ee7f5', '#b8f1fa'),
      ...darkSurface(
        '#030a0f',
        '#06131c',
        'rgba(8, 20, 29, 0.76)',
        'rgba(7, 18, 27, 0.92)',
        'rgba(5, 13, 20, 0.92)',
      ),
    },
  },
  {
    id: 'magma',
    name: 'Магма',
    subtitle: 'Незер-янтарь',
    swatch: ['#f97316', '#b91c1c'],
    vars: {
      ...accent('#f97316', '#c2410c', '#fbaf6b', '#fdd7b3'),
      ...darkSurface(
        '#0b0604',
        '#150b07',
        'rgba(24, 14, 10, 0.76)',
        'rgba(20, 12, 8, 0.92)',
        'rgba(15, 9, 6, 0.92)',
      ),
    },
  },
  {
    id: 'emerald',
    name: 'Изумруд',
    subtitle: 'Живой изумруд',
    swatch: ['#10b981', '#047857'],
    vars: {
      ...accent('#10b981', '#047857', '#6ee7b7', '#b2f1d6'),
      ...darkSurface(
        '#040b08',
        '#07150f',
        'rgba(8, 23, 17, 0.76)',
        'rgba(7, 19, 14, 0.92)',
        'rgba(5, 14, 10, 0.92)',
      ),
    },
  },
  {
    id: 'rose',
    name: 'Роза',
    subtitle: 'Рубиновый неон',
    swatch: ['#f43f5e', '#9f1239'],
    vars: {
      ...accent('#f43f5e', '#be123c', '#fb8fa3', '#fdc4cf'),
      ...darkSurface(
        '#0b0509',
        '#150912',
        'rgba(25, 11, 20, 0.76)',
        'rgba(21, 9, 17, 0.92)',
        'rgba(16, 7, 13, 0.92)',
      ),
    },
  },
  {
    id: 'day',
    name: 'Дневная',
    subtitle: 'Чистый светлый',
    swatch: ['#a5b4fc', '#6d28d9'],
    mode: 'light',
    vars: {
      ...accent('#6d28d9', '#4c1d95', '#6d28d9', '#5b21b6'),
      '--bg-0': '#e9edf5',
      '--bg-1': '#f4f6fb',
      '--panel': 'rgba(255, 255, 255, 0.82)',
      '--panel-strong': 'rgba(255, 255, 255, 0.94)',
      '--titlebar-bg': 'rgba(241, 244, 250, 0.94)',
      '--surface-1': 'rgba(15, 23, 42, 0.035)',
      '--surface-2': 'rgba(15, 23, 42, 0.06)',
      '--surface-hover': 'rgba(15, 23, 42, 0.095)',
      '--hairline': 'rgba(15, 23, 42, 0.11)',
      '--hairline-strong': 'rgba(15, 23, 42, 0.2)',
      '--text-1': '#0f172a',
      '--text-2': 'rgba(15, 23, 42, 0.72)',
      '--text-3': 'rgba(15, 23, 42, 0.5)',
      '--input-bg': 'rgba(255, 255, 255, 0.9)',
      '--input-border': 'rgba(15, 23, 42, 0.16)',
      '--select-bg': '#ffffff',
    },
  },
]

export function getTheme(id: string | null | undefined): LauncherTheme {
  return LAUNCHER_THEMES.find((t) => t.id === id) ?? LAUNCHER_THEMES[0]
}

export function loadThemeId(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME_ID
  } catch {
    return DEFAULT_THEME_ID
  }
}

export function saveThemeId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
}
