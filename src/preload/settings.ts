import { contextBridge, ipcRenderer } from 'electron'
import { SETTINGS_IPC, type SettingsApi } from '../shared/ipc'
import type { SettingsSnapshot } from '../shared/types'

const api: SettingsApi = {
  get: () => ipcRenderer.invoke(SETTINGS_IPC.get),
  update: (patch) => ipcRenderer.invoke(SETTINGS_IPC.update, patch),
  onChanged: (cb) => {
    ipcRenderer.on(SETTINGS_IPC.changed, (_e, snap: SettingsSnapshot) => cb(snap))
  }
}

contextBridge.exposeInMainWorld('settingsApi', api)
