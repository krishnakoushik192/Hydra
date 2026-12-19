import { Tray, type Menu } from 'electron'
import { trayIconImage } from './trayIcon'

let tray: Tray | null = null

/**
 * Hydra is off screen most of the time, so the tray icon is how you reach it:
 * left-click shows Hydra with today's progress, right-click opens the menu.
 */
export function createTray(onClick: () => void, buildMenu: () => Menu): Tray {
  tray = new Tray(trayIconImage(16))
  tray.setToolTip('Hydra')
  tray.on('click', onClick)
  // Build the menu on demand so its labels (today's total, next reminder) are fresh.
  tray.on('right-click', () => tray?.popUpContextMenu(buildMenu()))
  return tray
}

export function setTrayTooltip(text: string): void {
  tray?.setToolTip(text)
}
