import { Menu, type MenuItemConstructorOptions } from 'electron'
import { litres } from './tracking'

export interface MenuModel {
  drankMl: number
  goalMl: number
  glassMl: number
  intervalMin: number
  paused: boolean
  hiddenToday: boolean
  /** e.g. "in 23 min", or null when reminders are off right now. */
  nextIn: string | null
}

export interface MenuActions {
  showHydra(): void
  drinkNow(): void
  remindNow(): void
  togglePause(): void
  toggleHideToday(): void
  setIntervalMin(min: number): void
  setGoalMl(ml: number): void
  openSettings(): void
  quit(): void
}

const INTERVALS = [15, 30, 45, 60, 90, 120]
const GOALS = [1500, 2000, 2500, 3000, 3500, 4000]

/** One menu, used both for right-clicking the character and for the tray icon. */
export function buildMenu(m: MenuModel, a: MenuActions): Menu {
  const status = m.paused
    ? 'Reminders paused'
    : m.hiddenToday
      ? 'Off for today'
      : m.nextIn
        ? `Next reminder ${m.nextIn}`
        : 'Outside active hours'

  // Quick picks; anything else (custom values, hours, sound…) is in Settings.
  const intervalItems: MenuItemConstructorOptions[] = withCurrent(INTERVALS, m.intervalMin).map((min) => ({
    label: min < 60 || min % 60 ? `${min} min` : `${min / 60} hour${min > 60 ? 's' : ''}`,
    type: 'radio',
    checked: min === m.intervalMin,
    click: () => a.setIntervalMin(min)
  }))
  const goalItems: MenuItemConstructorOptions[] = withCurrent(GOALS, m.goalMl).map((ml) => ({
    label: litres(ml),
    type: 'radio',
    checked: ml === m.goalMl,
    click: () => a.setGoalMl(ml)
  }))

  return Menu.buildFromTemplate([
    { label: `Today: ${litres(m.drankMl)} of ${litres(m.goalMl)}`, enabled: false },
    { label: status, enabled: false },
    { type: 'separator' },
    { label: `I drank a glass (+${m.glassMl} ml)`, click: a.drinkNow },
    { label: 'Show Hydra', click: a.showHydra },
    { label: 'Remind me now', click: a.remindNow },
    { type: 'separator' },
    { label: 'Remind every', submenu: intervalItems },
    { label: 'Daily goal', submenu: goalItems },
    { label: 'Settings…', click: a.openSettings },
    { type: 'separator' },
    { label: m.paused ? 'Resume reminders' : 'Pause 1 hour', click: a.togglePause },
    { label: m.hiddenToday ? 'Turn back on for today' : 'Hide for today', click: a.toggleHideToday },
    { type: 'separator' },
    { label: 'Quit Hydra', click: a.quit }
  ])
}

/** Presets plus the current custom value (set in Settings), sorted. */
function withCurrent(presets: number[], current: number): number[] {
  return presets.includes(current) ? presets : [...presets, current].sort((x, y) => x - y)
}
