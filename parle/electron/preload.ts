import { contextBridge, ipcRenderer } from 'electron'
import type { ParleApi, UpdateState } from '../shared/types'

const api: ParleApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveApiKey: (key) => ipcRenderer.invoke('settings:saveKey', key),
  clearApiKey: () => ipcRenderer.invoke('settings:clearKey'),
  setModel: (model) => ipcRenderer.invoke('settings:setModel', model),
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  converse: (req) => ipcRenderer.invoke('ai:converse', req),
  sessionFeedback: (scenario, history) => ipcRenderer.invoke('ai:feedback', scenario, history),
  gradeWriting: (req) => ipcRenderer.invoke('ai:writing', req),
  openExternal: (url) => ipcRenderer.invoke('shell:open', url),
  getUpdateState: () => ipcRenderer.invoke('update:getState'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateState: (cb) => {
    const handler = (_event: Electron.IpcRendererEvent, next: UpdateState) => cb(next)
    ipcRenderer.on('update:state', handler)
    return () => {
      ipcRenderer.removeListener('update:state', handler)
    }
  }
}

contextBridge.exposeInMainWorld('parle', api)
