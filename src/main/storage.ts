import Store from 'electron-store'
import type { Settings, StoreShape } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/defaults'

/**
 * All persistent data lives in one JSON file in %APPDATA%\drip\drip.json.
 * No backend, no login.
 */
export const storage = new Store<StoreShape>({
  name: 'drip',
  defaults: {
    settings: DEFAULT_SETTINGS,
    position: null,
    history: {},
    pausedUntil: 0,
    hiddenForDate: null
  }
})

/**
 * Settings merged over the defaults, so a settings object saved by an older
 * version (missing newer keys) still yields a complete Settings.
 */
export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...storage.get('settings') }
}
