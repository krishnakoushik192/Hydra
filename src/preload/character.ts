import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type DripApi } from '../shared/ipc'
import type { DripEffect, ViewState } from '../shared/types'

// The renderer gets this tiny API and nothing else: no Node, no raw ipcRenderer.
const api: DripApi = {
  setInteractive: (interactive) => ipcRenderer.send(IPC.setInteractive, interactive),
  dragStart: () => ipcRenderer.send(IPC.dragStart),
  dragEnd: () => ipcRenderer.send(IPC.dragEnd),
  showContextMenu: () => ipcRenderer.send(IPC.showContextMenu),
  act: (action) => ipcRenderer.send(IPC.action, action),
  onView: (cb) => {
    ipcRenderer.on(IPC.view, (_e, view: ViewState) => cb(view))
  },
  onEffect: (cb) => {
    ipcRenderer.on(IPC.effect, (_e, effect: DripEffect) => cb(effect))
  }
}

contextBridge.exposeInMainWorld('drip', api)
