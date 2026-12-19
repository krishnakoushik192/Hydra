import { Menu } from 'electron'
import { litres } from './tracking'

export interface MenuModel {
  drankMl: number
  goalMl: number
  glassMl: number
  paused: boolean
  hiddenToday: boolean
  /** e.g. "in 23 min", or null when reminders are off right now. */
  nextIn: string | null
}

export interface MenuActions {
  showDrip(): void
  drinkNow(): void
  remindNow(): void
  togglePause(): void
  toggleHideToday(): void
  quit(): void
}

/** One menu, used both for right-clicking Drip and for the tray icon. */
export function buildMenu(m: MenuModel, a: MenuActions): Menu {
  const status = m.paused
    ? 'Reminders paused'
    : m.hiddenToday
      ? 'Off for today'
      : m.nextIn
        ? `Next reminder ${m.nextIn}`
        : 'Outside active hours'

  return Menu.buildFromTemplate([
    { label: `Today: ${litres(m.drankMl)} of ${litres(m.goalMl)}`, enabled: false },
    { label: status, enabled: false },
    { type: 'separator' },
    { label: `I drank a glass (+${m.glassMl} ml)`, click: a.drinkNow },
    { label: 'Show Drip', click: a.showDrip },
    { label: 'Remind me now', click: a.remindNow },
    { type: 'separator' },
    { label: m.paused ? 'Resume reminders' : 'Pause 1 hour', click: a.togglePause },
    { label: m.hiddenToday ? 'Turn back on for today' : 'Hide for today', click: a.toggleHideToday },
    { type: 'separator' },
    { label: 'Quit Drip', click: a.quit }
  ])
}
