import type { HydraApi, SettingsApi } from '../shared/ipc'

declare global {
  interface Window {
    hydra: HydraApi
    settingsApi: SettingsApi
  }
}

export {}
