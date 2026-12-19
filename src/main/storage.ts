import Store from 'electron-store'
import type { StoreShape } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/defaults'

/**
 * All persistent data lives in one JSON file in %APPDATA%\Drip\drip.json.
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
