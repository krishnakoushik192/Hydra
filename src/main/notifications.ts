import { Notification } from 'electron'
import { litres } from './tracking'
import { trayIconImage } from './trayIcon'

let current: Notification | null = null

/**
 * Windows toast, used when Hydra can't walk on screen (fullscreen app, game,
 * presentation). Needs app.setAppUserModelId() (see index.ts) to show up.
 */
export function showReminderToast(drankMl: number, goalMl: number, glassMl: number, onClick: () => void): void {
  if (!Notification.isSupported()) return
  current?.close()
  current = new Notification({
    title: 'Water time! 💧',
    body: `Have a glass (${glassMl} ml). Today: ${litres(drankMl)} of ${litres(goalMl)}.`,
    icon: trayIconImage(64),
    silent: true
  })
  current.on('click', onClick)
  current.show()
}

export function closeReminderToast(): void {
  current?.close()
  current = null
}
