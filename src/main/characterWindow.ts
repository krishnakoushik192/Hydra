import { app, BrowserWindow, ipcMain, screen, type IpcMainEvent, type Menu, type Point } from 'electron'
import { join } from 'path'
import { IPC } from '../shared/ipc'
import { WIN_W, WIN_H } from '../shared/defaults'
import type { HydraAction, HydraEffect, ViewState } from '../shared/types'
import { displayFor, restore, restingY, settle } from './positioning'
import { storage, getSettings } from './storage'

/** Walking speed along the taskbar, DIP per second. */
const WALK_SPEED = 120
/** How far past the screen edge Hydra starts/ends a walk (its body is ~58 DIP in from the window edge). */
const OFFSTAGE = 40

export interface CharacterHandlers {
  onAction(action: HydraAction): void
  buildContextMenu(): Menu
  /** The user dragged the character (counts as interacting with it). */
  onActivity(): void
}

type Phase = 'hidden' | 'entering' | 'here' | 'leaving'

let win: BrowserWindow | null = null
let handlers: CharacterHandlers
let phase: Phase = 'hidden'
let pageReady = false
let view: ViewState = {
  onScreen: false,
  mood: 'idle',
  bubble: null,
  facing: 'left',
  drankMl: 0,
  goalMl: 3000,
  glassMl: 250
}

let walkTimer: NodeJS.Timeout | null = null
let walkDone: (() => void) | null = null
let dragTimer: NodeJS.Timeout | null = null
let dragOffset: Point = { x: 0, y: 0 }
let leaveAfterDrag = false

export function createCharacterWindow(h: CharacterHandlers): BrowserWindow {
  handlers = h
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
    // Windows: 'toolbar' = WS_EX_TOOLWINDOW: no taskbar button AND hidden from
    // Alt+Tab (skipTaskbar alone would still leave it in the Alt+Tab list).
    ...(process.platform === 'win32' ? { type: 'toolbar' } : {}),
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/character.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // The reminder chime plays without a click on the page first.
      autoplayPolicy: 'no-user-gesture-required'
    }
  })

  /*
   * CLICK-THROUGH — why this dance:
   * The window is a transparent rectangle, but only Hydra (and its bubble)
   * should be clickable. Windows can't hit-test per pixel for us, so by
   * default we tell it to ignore the mouse entirely; clicks fall through to
   * whatever is behind. `forward: true` keeps sending mousemove events to the
   * page anyway, which lets the renderer hit-test the cursor against the SVG
   * shape and ask us (setInteractive) to catch the mouse only while it is over
   * Hydra.
   */
  win.setIgnoreMouseEvents(true, { forward: true })
  // macOS: follow the user across Spaces (desktops) instead of staying on one.
  if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })

  win.webContents.on('did-finish-load', () => {
    pageReady = true
    pushView()
  })
  win.on('closed', () => {
    stopWalk()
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

export function isOnScreen(): boolean {
  return phase !== 'hidden'
}

export function isArrived(): boolean {
  return phase === 'here'
}

/** Merge a partial view state and send it to the page. */
export function setView(patch: Partial<ViewState>): void {
  view = { ...view, ...patch }
  pushView()
}

export function getView(): ViewState {
  return view
}

export function playEffect(effect: HydraEffect): void {
  if (win && pageReady) win.webContents.send(IPC.effect, effect)
}

function pushView(): void {
  if (win && pageReady) win.webContents.send(IPC.view, view)
}

/* ------------------------------------------------------------------ *
 * Visits: Hydra normally isn't on screen. When it is needed it walks in
 * from the right edge along the taskbar, and walks back out afterwards.
 * ------------------------------------------------------------------ */

/** Walk on screen to Hydra's spot; `onArrive` runs once it is standing there. */
export function enter(onArrive: () => void): void {
  if (!win) return
  if (phase === 'here' || phase === 'entering') {
    if (phase === 'here') onArrive()
    else chainWalkDone(onArrive)
    return
  }

  const saved = storage.get('position')
  const target = restore(saved)
  const display = displayFor(target)
  const y = restingY(display)
  const wa = display.workArea
  const fromX = phase === 'leaving' ? win.getPosition()[0] : wa.x + wa.width - OFFSTAGE

  stopWalk()
  phase = 'entering'
  win.setIgnoreMouseEvents(true, { forward: true })
  place(fromX, y)
  setView({ onScreen: true })
  if (!win.isVisible()) win.showInactive() // never steal focus

  const arrive = (): void => {
    phase = 'here'
    setView({ mood: 'idle', facing: 'left' })
    onArrive()
  }
  if (!getSettings().walking) {
    place(target.x, y)
    arrive()
    return
  }
  walkTo(target.x, y, arrive)
}

/** Close any bubble, walk off the right edge and hide. */
export function leave(): void {
  if (!win || phase === 'hidden' || phase === 'leaving') return
  if (dragTimer) {
    leaveAfterDrag = true
    return
  }
  setView({ bubble: null })
  const [x, y] = win.getPosition()
  const display = displayFor({ x, y })
  const onTaskbar = Math.abs(y - restingY(display)) < 2
  phase = 'leaving'

  const hide = (): void => {
    phase = 'hidden'
    win?.setIgnoreMouseEvents(true, { forward: true })
    win?.hide()
    setView({ mood: 'idle', onScreen: false }) // page pauses everything → ~0% CPU
  }
  if (!onTaskbar || !getSettings().walking) {
    // Dragged up onto the desktop: don't walk through the air, just go.
    hide()
    return
  }
  const wa = display.workArea
  walkTo(wa.x + wa.width - OFFSTAGE, y, hide)
}

function walkTo(targetX: number, y: number, done: () => void): void {
  if (!win) return
  stopWalk()
  const startX = win.getPosition()[0]
  const distance = targetX - startX
  setView({ mood: 'walk', facing: distance < 0 ? 'left' : 'right' })
  const duration = Math.max(1, (Math.abs(distance) / WALK_SPEED) * 1000)
  const t0 = Date.now()
  walkDone = done
  // The window itself moves (cheap: no repaint of the page). It only runs for
  // the few seconds of a walk.
  walkTimer = setInterval(() => {
    const t = Math.min(1, (Date.now() - t0) / duration)
    place(startX + distance * t, y)
    if (t >= 1) {
      const cb = walkDone
      stopWalk()
      cb?.()
    }
  }, 16)
}

function chainWalkDone(next: () => void): void {
  const prev = walkDone
  walkDone = () => {
    prev?.()
    next()
  }
}

function stopWalk(): void {
  if (walkTimer) clearInterval(walkTimer)
  walkTimer = null
  walkDone = null
}

/**
 * setBounds (not setPosition) with a fixed size: crossing onto a monitor with
 * a different scale factor would otherwise let Windows resize the window.
 */
function place(x: number, y: number): void {
  win?.setBounds({ x: Math.round(x), y: Math.round(y), width: WIN_W, height: WIN_H })
}

/* ------------------------------------------------------------------ *
 * IPC from the page
 * ------------------------------------------------------------------ */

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
    if (fromCharacter(e)) startDrag()
  })
  ipcMain.on(IPC.dragEnd, (e) => {
    if (fromCharacter(e)) endDrag()
  })
  ipcMain.on(IPC.showContextMenu, (e) => {
    if (fromCharacter(e)) handlers.buildContextMenu().popup({ window: win! })
  })
  ipcMain.on(IPC.action, (e, action: HydraAction) => {
    if (fromCharacter(e)) handlers.onAction(action)
  })
}

/*
 * DRAGGING — why not `-webkit-app-region: drag`:
 * An app-region swallows every mouse event (no click, double-click or
 * right-click on Hydra) and fights with setIgnoreMouseEvents. Instead the
 * renderer only says "drag started/ended" and the main process moves the
 * window to follow the real cursor. screen.getCursorScreenPoint() is in DIPs
 * across all monitors, so this stays correct on mixed-DPI setups.
 */
function startDrag(): void {
  if (!win || dragTimer) return
  // Picked up mid-walk: stop walking. If it was walking in, it has now "arrived".
  if (phase === 'entering') {
    const cb = walkDone
    stopWalk()
    phase = 'here'
    cb?.()
  } else if (phase === 'leaving') {
    stopWalk()
    phase = 'here'
    leaveAfterDrag = true
  }
  setView({ mood: view.mood === 'walk' ? 'idle' : view.mood })

  const cursor = screen.getCursorScreenPoint()
  const [wx, wy] = win.getPosition()
  dragOffset = { x: cursor.x - wx, y: cursor.y - wy }
  win.setIgnoreMouseEvents(false)
  dragTimer = setInterval(() => {
    if (!win) return stopDrag()
    const c = screen.getCursorScreenPoint()
    place(c.x - dragOffset.x, c.y - dragOffset.y)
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
  place(point.x, point.y)
  storage.set('position', saved)
  handlers.onActivity()
  if (leaveAfterDrag) {
    leaveAfterDrag = false
    leave()
  }
}

/*
 * Monitors get plugged/unplugged, DPI changes, the taskbar gets resized or
 * moved. If Hydra is on screen, re-derive its spot from the saved relative
 * position so it stays on the taskbar (or comes back to the primary display).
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
      if (!win || dragTimer || phase !== 'here') return
      const p = restore(storage.get('position'))
      place(p.x, p.y)
    }, 300)
  }
  screen.on('display-added', reposition)
  screen.on('display-removed', reposition)
  screen.on('display-metrics-changed', reposition)
}
