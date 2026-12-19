import type { DripApi, SettingsApi } from '../shared/ipc'

declare global {
  interface Window {
    drip: DripApi
    settingsApi: SettingsApi
  }
}

export {}
