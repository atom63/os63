import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

contextBridge.exposeInMainWorld('os63Desktop', {
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('os63:get-app-version') as Promise<string>,
  checkForUpdates: () => ipcRenderer.invoke('os63:check-for-updates') as Promise<string | null>,
  quitAndInstall: () => ipcRenderer.invoke('os63:quit-and-install') as Promise<void>,
  onUpdateStatus: (callback: (status: unknown) => void) => {
    const listener = (_event: IpcRendererEvent, status: unknown) => {
      callback(status)
    }
    ipcRenderer.on('os63:update-status', listener)
    return () => {
      ipcRenderer.removeListener('os63:update-status', listener)
    }
  },
})
