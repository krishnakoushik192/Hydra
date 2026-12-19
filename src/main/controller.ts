import { app } from 'electron'
import { Scheduler } from './scheduler'
import { storage, getSettings, updateSettings } from './storage'
import { addGlass, dayKey, litres, todayMl } from './tracking'
import { isUserBusy } from './fullscreen'
import { closeReminderToast, showReminderToast } from './notifications'
import { buildMenu, type MenuActions } from './menu'
import { createTray, setTrayTooltip } from './tray'
import { initSettings, notifySettingsWindow, openSettings } from './settingsWindow'
import {
  createCharacterWindow,
  enter,
  getView,
  isArrived,
  isOnScreen,
  leave,
  playEffect,
  setView
} from './characterWindow'
import type { HydraAction, Settings } from '../shared/types'

const HOUR = 3_600_000
/** With no reminder waiting and no bubble open, the character walks off after this long. */
const IDLE_LEAVE_MS = 12_000

/**
 * Wires the pieces together: the scheduler says WHEN, this decides HOW
 * (Hydra walks in, or a toast if a fullscreen app is in front), and handles
 * what the user clicks.
 */
const scheduler = new Scheduler()

/** Why Hydra is currently on screen. */
let visitReason: 'reminder' | 'peek' | null = null
/** Bumped on every new visit so delayed "walk away" timers from an older visit do nothing. */
let visitId = 0
let toastShownForThisReminder = false
/** Last time the user did something with the character, or it arrived. */
let lastActivityAt = 0
let startWithWindows = getSettings().startWithWindows

export function startCompanion(): void {
  createCharacterWindow({ onAction, buildContextMenu: menu, onActivity: () => (lastActivityAt = Date.now()) })
  createTray(showHydra, menu)
  initSettings(applySettings)

  /*
   * Safety net: the character is a visitor, never a permanent desktop
   * fixture. If it is on screen with no reminder waiting and no bubble open
   * (e.g. it was dragged up onto the desktop), it walks off on its own.
   */
  setInterval(() => {
    if (!isArrived() || scheduler.isDue || getView().bubble) return
    if (Date.now() - lastActivityAt > IDLE_LEAVE_MS) {
      visitReason = null
      leave()
    }
  }, 3000)

  scheduler.on('remind', () => {
    toastShownForThisReminder = false
    deliverReminder('first')
  })
  scheduler.on('nudge', () => deliverReminder('nudge'))
  // Still due but Hydra isn't out (e.g. a fullscreen game just closed): come out now.
  scheduler.on('still-due', () => {
    if (!isOnScreen() && !isUserBusy()) deliverReminder('first')
  })
  scheduler.on('expire', endReminderVisit)
  scheduler.on('cancel', endReminderVisit)
  scheduler.on('day-changed', () => {
    syncProgress()
    notifySettingsWindow()
  })

  syncProgress()
  scheduler.start()
  // Dev aid: HYDRA_OPEN_SETTINGS=1 opens the settings window at launch.
  if (!app.isPackaged && process.env['HYDRA_OPEN_SETTINGS']) openSettings()
  // Keep the tray tooltip's "next reminder in N min" roughly current.
  setInterval(updateTooltip, 30_000)
}

function progress(): { drankMl: number; goalMl: number; glassMl: number } {
  const s = getSettings()
  return { drankMl: todayMl(), goalMl: s.goalMl, glassMl: s.glassMl }
}

function syncProgress(): void {
  setView(progress())
  updateTooltip()
}

function updateTooltip(): void {
  const p = progress()
  const next = nextInText()
  setTrayTooltip(`Hydra · ${litres(p.drankMl)} of ${litres(p.goalMl)} today${next ? ` · next ${next}` : ''}`)
}

function nextInText(): string | null {
  if (scheduler.isDue) return 'now'
  const ms = scheduler.msUntilNext
  if (ms === null) return null
  const min = Math.max(1, Math.round(ms / 60_000))
  return `in ${min} min`
}

/* ---------------- Settings ---------------- */

/** Runs after any settings change (settings window or tray quick picks). */
function applySettings(s: Settings): void {
  if (s.startWithWindows !== startWithWindows) {
    startWithWindows = s.startWithWindows
    // In dev, Windows must launch electron.exe *with* the app folder; packaged
    // builds just launch Hydra.exe.
    app.setLoginItemSettings(
      app.isPackaged
        ? { openAtLogin: s.startWithWindows }
        : { openAtLogin: s.startWithWindows, path: process.execPath, args: [app.getAppPath()] }
    )
  }
  scheduler.settingsChanged()
  syncProgress()
}

function changeSettings(patch: Partial<Settings>): void {
  applySettings(updateSettings(patch))
  notifySettingsWindow()
}

/* ---------------- Reminders ---------------- */

function deliverReminder(kind: 'first' | 'nudge'): void {
  syncProgress()
  const p = progress()

  // Don't walk over a fullscreen app or game: a quiet toast instead (once).
  if (isUserBusy()) {
    if (!toastShownForThisReminder) {
      toastShownForThisReminder = true
      showReminderToast(p.drankMl, p.goalMl, p.glassMl, () => {
        if (scheduler.isDue) showReminder('first')
      })
    }
    return
  }
  showReminder(kind)
}

function showReminder(kind: 'first' | 'nudge'): void {
  visitReason = 'reminder'
  const id = ++visitId
  const wasHere = isArrived() && getView().bubble === 'reminder'
  enter(() => {
    if (id !== visitId) return
    lastActivityAt = Date.now()
    setView({ mood: 'thirsty', bubble: 'reminder' })
    // A nudge on an already-visible reminder is just a gentle bounce.
    if (kind === 'nudge' || wasHere) playEffect('nudge')
    if (getSettings().sound) playEffect('chime')
  })
}

function endReminderVisit(): void {
  closeReminderToast()
  if (visitReason !== 'reminder') return
  visitReason = null
  setView({ mood: 'idle', bubble: null })
  leave()
}

/* ---------------- Peek (tray click / menu "Show Hydra") ---------------- */

function showHydra(): void {
  if (visitReason === 'reminder' && isOnScreen()) return
  visitReason = 'peek'
  const id = ++visitId
  enter(() => {
    if (id !== visitId) return
    lastActivityAt = Date.now()
    setView({ ...progress(), mood: scheduler.allowed() ? 'idle' : 'sleepy', bubble: 'progress' })
  })
}

/* ---------------- What the user clicked on Hydra ---------------- */

function onAction(action: HydraAction): void {
  lastActivityAt = Date.now()
  switch (action) {
    case 'done':
      drink()
      break
    case 'later': {
      scheduler.snooze()
      closeReminderToast()
      visitReason = null
      setView({ mood: 'idle', bubble: null })
      leaveSoon(700)
      updateTooltip()
      break
    }
    case 'add-glass':
      drink()
      break
    case 'toggle-progress': {
      const bubble = getView().bubble
      if (bubble === 'reminder') return
      if (bubble === 'progress') {
        setView({ bubble: null })
        if (visitReason === 'peek') leaveSoon(1500)
      } else {
        ++visitId // cancel any pending walk-away
        if (!visitReason) visitReason = 'peek'
        setView({ ...progress(), bubble: 'progress' })
      }
      break
    }
    case 'bubble-timeout':
      if (getView().bubble === 'progress') setView({ bubble: null })
      if (visitReason === 'peek') {
        visitReason = null
        leave()
      }
      break
  }
}

/** Log a glass. If a reminder was waiting, that answers it. */
function drink(): void {
  const wasReminder = scheduler.isDue || visitReason === 'reminder'
  addGlass()
  // You just drank, so the next reminder is a full interval from now either way.
  scheduler.done()
  closeReminderToast()
  syncProgress()
  notifySettingsWindow()
  lastActivityAt = Date.now()

  if (!isOnScreen()) return
  const keepProgressOpen = getView().bubble === 'progress'
  setView({ mood: 'happy', bubble: keepProgressOpen ? 'progress' : null })
  playEffect('celebrate')
  const id = ++visitId
  setTimeout(() => {
    if (id !== visitId) return
    setView({ mood: 'idle' })
    if (wasReminder || !keepProgressOpen) {
      visitReason = null
      leave()
    }
  }, 2600)
}

function leaveSoon(ms: number): void {
  const id = ++visitId
  setTimeout(() => {
    if (id === visitId) {
      visitReason = null
      leave()
    }
  }, ms)
}

/* ---------------- Menu (tray + right-click) ---------------- */

const actions: MenuActions = {
  showHydra,
  drinkNow: () => {
    if (!isOnScreen()) {
      // Show the happy reaction too, so the click feels acknowledged.
      visitReason = 'peek'
      const id = ++visitId
      enter(() => {
        if (id === visitId) drink()
      })
    } else drink()
  },
  remindNow: () => scheduler.remindNow(),
  togglePause: () => {
    const paused = storage.get('pausedUntil') > Date.now()
    storage.set('pausedUntil', paused ? 0 : Date.now() + HOUR)
    scheduler.refresh()
    if (!paused && visitReason === 'peek') leave()
    updateTooltip()
  },
  toggleHideToday: () => {
    const hidden = storage.get('hiddenForDate') === dayKey()
    storage.set('hiddenForDate', hidden ? null : dayKey())
    scheduler.refresh()
    if (!hidden) {
      visitReason = null
      leave()
    }
    updateTooltip()
  },
  setIntervalMin: (min) => changeSettings({ intervalMin: min }),
  setGoalMl: (ml) => changeSettings({ goalMl: ml }),
  openSettings,
  quit: () => app.quit()
}

function menu(): Electron.Menu {
  const p = progress()
  return buildMenu(
    {
      ...p,
      intervalMin: getSettings().intervalMin,
      paused: storage.get('pausedUntil') > Date.now(),
      hiddenToday: storage.get('hiddenForDate') === dayKey(),
      nextIn: nextInText()
    },
    actions
  )
}
