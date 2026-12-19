import { app, BrowserWindow, ipcMain, screen, type IpcMainInvokeEvent } from 'electron'
import { join } from 'path'
import { SETTINGS_IPC } from '../shared/ipc'
import type { Settings, SettingsSnapshot } from '../shared/types'
import { getSettings, updateSettings } from './storage'
import { lastSevenDays } from './tracking'
import { trayIconImage } from './trayIcon'

let win: BrowserWindow | null = null
let onChange: (s: Settings) => void = () => {}

function snapshot(): SettingsSnapshot {
  return { settings: getSettings(), history: lastSevenDays() }
}

/** Register once at startup; `changed` runs after every saved change. */
export function initSettings(changed: (s: Settings) => void): void {
  onChange = changed
  const fromSettings = (e: IpcMainInvokeEvent): boolean => !!win && e.sender === win.webContents

  ipcMain.handle(SETTINGS_IPC.get, (e) => (fromSettings(e) ? snapshot() : null))
  ipcMain.handle(SETTINGS_IPC.update, (e, patch: Partial<Settings>) => {
    if (!fromSettings(e) || typeof patch !== 'object' || patch === null) return null
    const s = updateSettings(patch) // validated + clamped in main
    onChange(s)
    return snapshot()
  })
}

/** Tell an open settings window to re-read (tray change, glass logged, midnight). */
export function notifySettingsWindow(): void {
  if (win && !win.isDestroyed()) win.webContents.send(SETTINGS_IPC.changed, snapshot())
}

export function openSettings(): void {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
    return
  }
  win = new BrowserWindow({
    width: 420,
    height: 790,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    title: 'Hydra settings',
    icon: trayIconImage(32),
    backgroundColor: '#0B0B0B',
    autoHideMenuBar: true,
    // Dark custom title bar that keeps the native window buttons
    // (Windows: min/close on the right; macOS: traffic lights on the left).
    ...(process.platform === 'darwin'
      ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 14, y: 12 } }
      : { titleBarStyle: 'hidden' as const, titleBarOverlay: { color: '#0B0B0B', symbolColor: '#D4AF37', height: 36 } }),
    webPreferences: {
      preload: join(__dirname, '../preload/settings.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  // Never taller than the screen's work area (small laptops): the page scrolls instead.
  const wa = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
  if (wa.height < 790) win.setSize(420, wa.height - 20)
  win.once('ready-to-show', () => win?.show())
  win.on('closed', () => {
    win = null
  })

  const url = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && url) win.loadURL(`${url}/settings/index.html`)
  else win.loadFile(join(__dirname, '../renderer/settings/index.html'))
}
