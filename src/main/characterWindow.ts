import { app, BrowserWindow, ipcMain, Menu, screen, type IpcMainEvent, type Point } from 'electron'
import { join } from 'path'
import { IPC } from '../shared/ipc'
import { WIN_W, WIN_H } from '../shared/defaults'
import { restore, settle } from './positioning'
import { storage } from './storage'

let win: BrowserWindow | null = null
let dragTimer: NodeJS.Timeout | null = null
let dragOffset: Point = { x: 0, y: 0 }

export function getCharacterWindow(): BrowserWindow | null {
  return win
}

export function createCharacterWindow(): BrowserWindow {
  const start = restore(storage.get('position'))

  win = new BrowserWindow({
    x: start.x,
    y: start.y,
    width: WIN_W,
    height: WIN_H,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    // 'toolbar' = WS_EX_TOOLWINDOW: no taskbar button AND hidden from Alt+Tab.
    // skipTaskbar alone would still leave Drip in the Alt+Tab list.
    type: 'toolbar',
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/character.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  /*
   * CLICK-THROUGH — why this dance:
   * The window is a transparent rectangle, but only Drip's body should be
   * clickable. Windows can't hit-test per pixel for us, so by default we tell
   * it to ignore the mouse entirely; clicks fall through to whatever is
   * behind. `forward: true` keeps sending mousemove events to the page anyway,
   * which lets the renderer hit-test the cursor against the SVG shape and ask
   * us (setInteractive) to start catching the mouse only while it is over Drip.
   */
  win.setIgnoreMouseEvents(true, { forward: true })

  win.once('ready-to-show', () => {
    if (!win) return
    // Re-apply bounds once the window exists: on mixed-DPI setups Windows can
    // scale a window created on a secondary monitor using the primary's DPI.
    win.setBounds({ ...start, width: WIN_W, height: WIN_H })
    // showInactive: appear without stealing focus from what the user is doing.
    win.showInactive()
  })

  win.on('closed', () => {
    stopDrag()
    win = null
  })

  const url = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && url) win.loadURL(`${url}/character/index.html`)
  else win.loadFile(join(__dirname, '../renderer/character/index.html'))

  registerIpc()
  watchDisplays()
  return win
}

/** Only accept messages from our own character page. */
function fromCharacter(e: IpcMainEvent): boolean {
  return !!win && e.sender === win.webContents
}

let ipcRegistered = false
function registerIpc(): void {
  if (ipcRegistered) return
  ipcRegistered = true

  ipcMain.on(IPC.setInteractive, (e, interactive: boolean) => {
    if (!fromCharacter(e) || dragTimer) return
    win!.setIgnoreMouseEvents(!interactive, { forward: true })
  })

  ipcMain.on(IPC.dragStart, (e) => {
    if (!fromCharacter(e)) return
    startDrag()
  })

  ipcMain.on(IPC.dragEnd, (e) => {
    if (!fromCharacter(e)) return
    endDrag()
  })

  ipcMain.on(IPC.showContextMenu, (e) => {
    if (!fromCharacter(e)) return
    // Temporary menu for step 2; the full menu (Settings, Pause, Hide…) comes later.
    Menu.buildFromTemplate([{ label: 'Quit Drip', click: () => app.quit() }]).popup({ window: win! })
  })
}

/*
 * DRAGGING — why not `-webkit-app-region: drag`:
 * An app-region swallows every mouse event (no click, double-click or
 * right-click on Drip) and fights with setIgnoreMouseEvents. Instead the
 * renderer only says "drag started/ended" and the main process moves the
 * window to follow the real cursor. screen.getCursorScreenPoint() is in DIPs
 * across all monitors, so this stays correct across mixed-DPI displays.
 */
function startDrag(): void {
  if (!win || dragTimer) return
  const cursor = screen.getCursorScreenPoint()
  const [wx, wy] = win.getPosition()
  dragOffset = { x: cursor.x - wx, y: cursor.y - wy }
  win.setIgnoreMouseEvents(false)
  dragTimer = setInterval(() => {
    if (!win) return stopDrag()
    const c = screen.getCursorScreenPoint()
    // setBounds (not setPosition) with a fixed size: crossing onto a monitor
    // with a different scale factor would otherwise let Windows resize us.
    win.setBounds({ x: c.x - dragOffset.x, y: c.y - dragOffset.y, width: WIN_W, height: WIN_H })
  }, 16)
}

function stopDrag(): void {
  if (dragTimer) clearInterval(dragTimer)
  dragTimer = null
}

function endDrag(): void {
  if (!win || !dragTimer) return
  stopDrag()
  const [x, y] = win.getPosition()
  const { point, saved } = settle({ x, y })
  win.setBounds({ ...point, width: WIN_W, height: WIN_H })
  storage.set('position', saved)
}

/*
 * Monitors get plugged/unplugged, DPI changes, the taskbar gets resized or
 * moved. Re-derive our spot from the saved relative position each time so
 * Drip stays on the taskbar (or comes back to the primary display).
 */
let displaysWatched = false
function watchDisplays(): void {
  if (displaysWatched) return
  displaysWatched = true
  let t: NodeJS.Timeout | null = null
  const reposition = (): void => {
    if (t) clearTimeout(t)
    // Windows fires several events in a burst while displays settle.
    t = setTimeout(() => {
      if (!win || dragTimer) return
      const p = restore(storage.get('position'))
      win.setBounds({ ...p, width: WIN_W, height: WIN_H })
    }, 300)
  }
  screen.on('display-added', reposition)
  screen.on('display-removed', reposition)
  screen.on('display-metrics-changed', reposition)
}
