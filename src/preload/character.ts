import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type DripApi } from '../shared/ipc'

// The renderer gets this tiny, fire-and-forget API and nothing else:
// no Node, no raw ipcRenderer.
const api: DripApi = {
  setInteractive: (interactive) => ipcRenderer.send(IPC.setInteractive, interactive),
  dragStart: () => ipcRenderer.send(IPC.dragStart),
  dragEnd: () => ipcRenderer.send(IPC.dragEnd),
  showContextMenu: () => ipcRenderer.send(IPC.showContextMenu)
}

contextBridge.exposeInMainWorld('drip', api)
