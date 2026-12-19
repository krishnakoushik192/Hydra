import './devOverrides' // must stay first
import { app } from 'electron'
import { startCompanion } from './controller'

// Windows: toasts are attributed to (and only shown reliably for) an AppUserModelId.
// Must match `appId` in electron-builder.yml.
if (process.platform === 'win32') app.setAppUserModelId('com.hydra.desktop')

// Only one Hydra at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(() => {
    // macOS: a menu-bar app, no Dock icon (also set via LSUIElement in the build).
    app.dock?.hide()
    startCompanion()
  })

  // The character window is hidden most of the time; the app lives in the tray until "Quit".
  app.on('window-all-closed', () => {
    /* keep running */
  })
}
