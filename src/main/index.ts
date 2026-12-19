import { app } from 'electron'
import { createCharacterWindow, getCharacterWindow } from './characterWindow'

// Toasts on Windows are attributed to (and only shown reliably for) an AppUserModelId.
app.setAppUserModelId('com.drip.desktop')

// Only one Drip at a time: a second launch just brings the existing one back.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = getCharacterWindow()
    if (win && !win.isVisible()) win.showInactive()
  })

  app.whenReady().then(() => {
    createCharacterWindow()
  })

  app.on('window-all-closed', () => app.quit())
}
