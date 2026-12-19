import './devOverrides' // must stay first
import { app } from 'electron'
import { startCompanion } from './controller'

// Toasts on Windows are attributed to (and only shown reliably for) an AppUserModelId.
app.setAppUserModelId('com.drip.desktop')

// Only one Drip at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(startCompanion)

  // Drip's window is hidden most of the time; the app lives in the tray until "Quit".
  app.on('window-all-closed', () => {
    /* keep running */
  })
}
