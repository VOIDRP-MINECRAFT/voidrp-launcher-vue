/// <reference types="vite/client" />

export interface DesktopWindowState {
  maximized: boolean
}

export interface DesktopSystemInfo {
  platform: string
  totalMemoryMb: number
  version: string
}

export interface DesktopUpdaterStatus {
  available: boolean
  downloading: boolean
  downloaded: boolean
  progressPercent: number
  message: string
  version?: string
  notes?: string
}

export interface DesktopApi {
  coreBaseUrl: string
  request(method: string, path: string, body?: unknown): Promise<unknown>
  getCoreStatus(): Promise<unknown>
  getBootInfo(): Promise<{ version: string; os: string; mainLogTail: string }>
  getSystemInfo(): Promise<DesktopSystemInfo>
  onUpdaterStatus(callback: (payload: DesktopUpdaterStatus) => void): () => void
  onCoreStatus(callback: (payload: unknown) => void): () => void
  onWinState(callback: (payload: DesktopWindowState) => void): () => void
  checkForShellUpdates(): Promise<{ ok: boolean; message: string }>
  downloadAndInstallShellUpdate(): Promise<{ ok: boolean; message: string }>
  openExternal(url: string): Promise<boolean>
  openPath(targetPath: string): Promise<string>
  selectDirectory(defaultPath?: string): Promise<string>
  winMinimize(): Promise<void>
  winToggleMaximize(): Promise<boolean>
  winClose(): Promise<void>
  winIsMaximized(): Promise<boolean>
}

declare global {
  interface Window {
    desktop?: DesktopApi
  }
}

export {}
